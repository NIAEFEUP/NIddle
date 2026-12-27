import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { PaginatedResponseDto, paginate } from "@/common/pagination";
import { buildOrderClause } from "@/common/sorting";
import { Event } from "@/events/entities/event.entity";
import { Request, RequestStatus } from "@/requests/entities/request.entity";
import { Service } from "@/services/entity/service.entity";
import { AssociationFilterDto } from "./dto/association-filter.dto";
import { CreateAssociationDto } from "./dto/create-association.dto";
import { UpdateAssociationDto } from "./dto/update-association.dto";
import { Association } from "./entities/association.entity";

@Injectable()
export class AssociationsService {
  constructor(
    @InjectRepository(Association)
    private associationRepository: Repository<Association>,
  ) {}

  async create(
    createAssociationDto: CreateAssociationDto,
  ): Promise<Association> {
    const association = this.associationRepository.create(createAssociationDto);

    return this.associationRepository.save(association);
  }

  async findAll(
    filters: AssociationFilterDto,
  ): Promise<PaginatedResponseDto<Association>> {
    const { userId } = filters;

    return paginate(this.associationRepository, filters, {
      where: {
        ...(userId && { users: { id: userId } }),
      },
      relations: ["users"],
      order: buildOrderClause(filters),
    });
  }

  findOne(id: string): Promise<Association> {
    return this.associationRepository.findOneOrFail({
      where: { id },
      relations: ["users"],
    });
  }

  async update(
    id: string,
    updateAssociationDto: UpdateAssociationDto,
  ): Promise<Association> {
    const association = await this.associationRepository.findOneOrFail({
      where: { id },
      relations: ["users"],
    });

    this.associationRepository.merge(association, updateAssociationDto);

    return this.associationRepository.save(association);
  }

  async remove(id: string): Promise<Association> {
    return this.associationRepository.manager.transaction(async (manager) => {
      // lock before touching children so none can be created concurrently
      const association = await manager.findOneOrFail(Association, {
        where: { id },
        lock: { mode: "pessimistic_write" },
      });
      // soft delete doesn't trigger FK ON DELETE CASCADE, so handle children explicitly
      await manager.softDelete(Event, { createdBy: { id } });
      await manager.softDelete(Service, { createdBy: { id } });
      await manager.delete(Request, {
        targetAssociation: { id },
        status: RequestStatus.PENDING,
      });
      await manager.softDelete(Association, id);
      return association;
    });
  }
}
