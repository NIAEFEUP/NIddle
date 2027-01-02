import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { IsNull, Repository } from "typeorm";
import { PaginatedResponseDto, paginate } from "@/common/pagination";
import { buildOrderClause } from "@/common/sorting";
import {
  lockActive,
  softDeleteWithRequests,
} from "@/common/utils/soft-delete.utils";
import { Event } from "@/events/entities/event.entity";
import { Product } from "@/products/entities/product.entity";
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
    return this.associationRepository.manager.transaction(async (manager) => {
      // saving a stale entity would undo a concurrent soft delete
      await lockActive(manager, Association, id);
      const association = await manager.findOneOrFail(Association, {
        where: { id },
        relations: ["users"],
      });
      manager.merge(Association, association, updateAssociationDto);
      return manager.save(association);
    });
  }

  async remove(id: string): Promise<Association> {
    return this.associationRepository.manager.transaction(async (manager) => {
      // lock before touching children so none can be created concurrently
      const association = await lockActive(manager, Association, id);
      // skip children deleted earlier to keep their original deletedAt
      const activeChildren = { createdBy: { id }, deletedAt: IsNull() };
      await manager.softDelete(Event, activeChildren);
      await manager.softDelete(Service, activeChildren);
      await manager.softDelete(Product, activeChildren);
      await softDeleteWithRequests(
        manager,
        Association,
        "targetAssociation",
        id,
      );
      return association;
    });
  }
}
