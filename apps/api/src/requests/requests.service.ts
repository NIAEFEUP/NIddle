import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Association } from "@/associations/entities/association.entity";
import { PaginatedResponseDto, paginate } from "@/common/pagination";
import { buildOrderClause } from "@/common/sorting";
import { Event } from "@/events/entities/event.entity";
import {
  Request,
  RequestAction,
  RequestStatus,
} from "@/requests/entities/request.entity";
import { Service } from "@/services/entity/service.entity";
import { User } from "@/users/entities/user.entity";
import { CreateRequestDto } from "./dto/create-request.dto";
import { RejectRequestDto } from "./dto/reject-request.dto";
import { RequestFilterDto } from "./dto/request-filter.dto";
import { UpdateRequestDto } from "./dto/update-request.dto";
import { RequestRegistry } from "./requests-registry.service";

@Injectable()
export class RequestsService {
  constructor(
    @InjectRepository(Request)
    private requestRepository: Repository<Request>,
    private requestRegistry: RequestRegistry,
  ) {}

  async create(
    createRequestDto: CreateRequestDto,
    requestedBy: User,
    activeAssociationId: string,
  ): Promise<Request> {
    const { targetId, type, action, payload: rawPayload } = createRequestDto;

    let payload: any = null;
    if (action === RequestAction.CREATE) {
      payload = await this.requestRegistry.validateCreatePayload(
        type,
        rawPayload,
      );
    } else if (action === RequestAction.UPDATE_EXISTING) {
      payload = await this.requestRegistry.validateUpdatePayload(
        type,
        rawPayload,
      );
    }

    const request = this.requestRepository.create({
      type,
      action,
      payload,
      requestedBy,
    });

    if (action !== RequestAction.CREATE) {
      if (!targetId) {
        throw new BadRequestException("Target ID is required for this action.");
      }
      const target = await this.requestRegistry.findTarget(type, targetId);
      if (
        (target as any)?.createdBy?.id &&
        (target as any).createdBy.id !== activeAssociationId
      ) {
        throw new ForbiddenException(
          "Cannot request modifications to resources of another association.",
        );
      }
      this.requestRegistry.attachTarget(request, type, target);
    }

    return this.requestRepository.manager.transaction(async (manager) => {
      // lock so a concurrent delete can't miss this request when cleaning up
      request.targetAssociation = await manager.findOneOrFail(Association, {
        where: { id: activeAssociationId },
        lock: { mode: "pessimistic_read" },
      });
      if (action !== RequestAction.CREATE && targetId) {
        await this.requestRegistry.lockTarget(manager, type, targetId);
      }
      return manager.save(request);
    });
  }

  async update(
    id: string,
    updateRequestDto: UpdateRequestDto,
    activeAssociationId: string,
  ): Promise<Request> {
    const { payload: rawPayload } = updateRequestDto;

    const request = await this.requestRepository.findOneOrFail({
      where: { id },
      relations: { requestedBy: true, targetAssociation: true },
    });

    if (request.targetAssociation?.id !== activeAssociationId) {
      throw new ForbiddenException(
        "You are not authorized to update this request.",
      );
    }

    if (request.status !== RequestStatus.PENDING) {
      throw new BadRequestException("Only pending requests can be updated.");
    }

    if (request.action === RequestAction.DELETE_EXISTING) {
      throw new BadRequestException(
        "Delete requests have no payload to update.",
      );
    }

    const payload = await this.requestRegistry.validateUpdatePayload(
      request.type,
      rawPayload,
    );

    this.requestRepository.merge(request, {
      payload: { ...request.payload, ...payload },
    });

    return this.requestRepository.save(request);
  }

  async remove(
    id: string,
    user: User,
    activeAssociationId?: string,
  ): Promise<Request> {
    const request = await this.requestRepository.findOneOrFail({
      where: { id },
      relations: { targetAssociation: true },
    });

    // nobody can act on a deleted association, so admins retire its requests
    const isOrphan = !request.targetAssociation;
    if (
      !(user.isAdmin && isOrphan) &&
      request.targetAssociation?.id !== activeAssociationId
    ) {
      throw new ForbiddenException(
        "You are not authorized to delete this request.",
      );
    }

    await this.requestRepository.delete(id);
    return request;
  }

  async findOne(
    id: string,
    user: User,
    activeAssociationId?: string,
  ): Promise<Request> {
    const request = await this.requestRepository.findOneOrFail({
      where: { id },
      relations: {
        requestedBy: true,
        targetAssociation: true,
        targetEvent: {
          faculty: true,
          courses: true,
        },
        targetService: {
          schedule: true,
          faculty: true,
          course: true,
        },
      },
    });

    if (user.isAdmin) {
      return request;
    }

    if (request.targetAssociation?.id !== activeAssociationId) {
      throw new ForbiddenException(
        "You are not authorized to view this request.",
      );
    }

    return request;
  }

  async findAll(
    filters: RequestFilterDto,
    activeAssociationId?: string,
  ): Promise<PaginatedResponseDto<Request>> {
    const relations = {
      requestedBy: true,
      targetAssociation: true,
      targetEvent: true,
      targetService: true,
    };

    const { type, action, status, requestedBy, targetAssociationId } = filters;

    const assocId = activeAssociationId ?? targetAssociationId;

    const whereFilter = {
      ...(type !== undefined && { type }),
      ...(action !== undefined && { action }),
      ...(status !== undefined && { status }),
      ...(requestedBy !== undefined && { requestedBy: { id: requestedBy } }),
      ...(assocId !== undefined && { targetAssociation: { id: assocId } }),
    };

    return paginate(this.requestRepository, filters, {
      where: whereFilter,
      relations,
      order: buildOrderClause(filters),
    });
  }

  async approve(id: string): Promise<Event | Service> {
    const request = await this.requestRepository.findOneOrFail({
      where: { id },
      relations: {
        targetAssociation: true,
        targetEvent: true,
        targetService: true,
      },
    });

    if (request.status !== RequestStatus.PENDING) {
      throw new BadRequestException("Only pending requests can be approved.");
    }

    const handler = this.requestRegistry.get(request.type);
    const targetId = this.requestRegistry.getTargetId(request, request.type);

    let result: Event | Service;

    switch (request.action) {
      case RequestAction.CREATE:
        if (!request.targetAssociation) {
          throw new ConflictException(
            "The association of this request no longer exists.",
          );
        }
        result = await handler.createFromRequest(
          request.payload,
          request.targetAssociation.id,
        );
        break;
      case RequestAction.UPDATE_EXISTING:
        if (targetId === undefined) {
          throw new ConflictException(
            "The target of this request no longer exists.",
          );
        }
        if (request.payload === null) {
          throw new InternalServerErrorException(
            "Update request is missing its payload.",
          );
        }
        result = await handler.updateFromRequest(targetId, request.payload);
        break;
      case RequestAction.DELETE_EXISTING:
        if (targetId === undefined) {
          throw new ConflictException(
            "The target of this request no longer exists.",
          );
        }
        this.requestRegistry.detachTarget(request);
        await this.requestRepository.save(request);
        result = await handler.removeFromRequest(targetId);
        break;
      default:
        throw new InternalServerErrorException(
          `Unrecognized request action: ${request.action}`,
        );
    }

    request.status = RequestStatus.APPROVED;
    request.reviewedAt = new Date();

    await this.requestRepository.save(request);

    return result;
  }

  async reject(
    id: string,
    rejectRequestDto: RejectRequestDto,
  ): Promise<Request> {
    if (!rejectRequestDto || rejectRequestDto.rejectionReason.trim() === "") {
      throw new BadRequestException("Rejection reason must be provided.");
    }

    const request = await this.requestRepository.findOneOrFail({
      where: { id },
    });

    if (request.status !== RequestStatus.PENDING) {
      throw new BadRequestException("Only pending requests can be rejected.");
    }

    request.status = RequestStatus.REJECTED;
    request.rejectionReason = rejectRequestDto.rejectionReason;
    request.reviewedAt = new Date();

    return this.requestRepository.save(request);
  }
}
