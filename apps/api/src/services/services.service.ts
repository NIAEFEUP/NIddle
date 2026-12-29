import { BadRequestException, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { EntityManager, Repository } from "typeorm";
import { Association } from "@/associations/entities/association.entity";
import { PaginatedResponseDto, paginate } from "@/common/pagination";
import { buildOrderClause } from "@/common/sorting";
import {
  lockActive,
  softDeleteWithRequests,
} from "@/common/utils/soft-delete.utils";
import { Course } from "@/courses/entities/course.entity";
import { Faculty } from "@/faculties/entities/faculty.entity";
import { Requestable } from "@/requests/interfaces/requestable.interface";
import { CreateServiceDto } from "./dto/create-service.dto";
import { ServiceFilterDto } from "./dto/service-filter.dto";
import { UpdateServiceDto } from "./dto/update-service.dto";
import { Service } from "./entity/service.entity";

@Injectable()
export class ServicesService
  implements Requestable<CreateServiceDto, Service, UpdateServiceDto>
{
  constructor(
    @InjectRepository(Service)
    private serviceRepository: Repository<Service>,
    @InjectRepository(Faculty)
    private facultyRepository: Repository<Faculty>,
    @InjectRepository(Course)
    private courseRepository: Repository<Course>,
  ) {}

  async create(
    createServiceDto: CreateServiceDto,
    activeAssociationId: string,
    manager: EntityManager = this.serviceRepository.manager,
  ): Promise<Service> {
    return manager.transaction(async (tx) => {
      const { facultyId, courseId, ...serviceData } = createServiceDto;

      const service = this.serviceRepository.create(serviceData);

      if (facultyId && courseId) {
        throw new BadRequestException(
          "A service cannot be associated with both a faculty and a course.",
        );
      }

      if (!facultyId && !courseId) {
        throw new BadRequestException(
          "A service must be associated with either a faculty or a course.",
        );
      }

      if (facultyId) {
        service.faculty = await tx
          .withRepository(this.facultyRepository)
          .findOneByOrFail({
            id: facultyId,
          });
      }

      if (courseId) {
        service.course = await tx
          .withRepository(this.courseRepository)
          .findOneByOrFail({
            id: courseId,
          });
      }

      // lock the association so a concurrent delete can't leave a live service behind
      service.createdBy = await lockActive(
        tx,
        Association,
        activeAssociationId,
        "pessimistic_read",
      );
      return tx.save(service);
    });
  }

  async update(
    id: string,
    updateServiceDto: UpdateServiceDto,
    manager: EntityManager = this.serviceRepository.manager,
  ): Promise<Service> {
    return manager.transaction(async (tx) => {
      const { facultyId, courseId, ...serviceData } = updateServiceDto;

      // saving a stale entity would undo concurrent changes, including a soft delete
      await lockActive(tx, Service, id);
      const service = await tx
        .withRepository(this.serviceRepository)
        .findOneOrFail({
          where: { id },
          relations: ["faculty", "course", "createdBy"],
        });

      this.serviceRepository.merge(service, serviceData);

      if (facultyId && courseId) {
        throw new BadRequestException(
          "A service cannot be associated with both a faculty and a course.",
        );
      }

      if (facultyId !== undefined) {
        if (facultyId === null) {
          service.faculty = null;
        } else {
          service.faculty = await tx
            .withRepository(this.facultyRepository)
            .findOneByOrFail({
              id: facultyId,
            });
          service.course = null;
        }
      }

      if (courseId !== undefined) {
        if (courseId === null) {
          service.course = null;
        } else {
          service.course = await tx
            .withRepository(this.courseRepository)
            .findOneByOrFail({
              id: courseId,
            });
          service.faculty = null;
        }
      }

      if (!service.faculty && !service.course) {
        throw new BadRequestException(
          "A service must be associated with either a faculty or a course.",
        );
      }
      return tx.save(service);
    });
  }

  createFromRequest(
    payload: CreateServiceDto,
    associationId: string,
    manager?: EntityManager,
  ): Promise<Service> {
    return this.create(payload, associationId, manager);
  }

  updateFromRequest(
    id: string,
    payload: UpdateServiceDto,
    manager?: EntityManager,
  ): Promise<Service> {
    return this.update(id, payload, manager);
  }

  async findAll(
    filters: ServiceFilterDto,
  ): Promise<PaginatedResponseDto<Service>> {
    const { facultyId, courseId, createdById } = filters;

    return paginate(this.serviceRepository, filters, {
      where: {
        ...(facultyId && { faculty: { id: facultyId } }),
        ...(courseId && { course: { id: courseId } }),
        ...(createdById && { createdBy: { id: createdById } }),
      },
      relations: ["schedule", "faculty", "course", "createdBy"],
      order: buildOrderClause(filters),
    });
  }

  async findOne(id: string): Promise<Service> {
    return await this.serviceRepository.findOneOrFail({
      where: { id },
      relations: ["schedule", "faculty", "course", "createdBy"],
    });
  }

  async remove(
    id: string,
    manager: EntityManager = this.serviceRepository.manager,
  ): Promise<Service> {
    return manager.transaction(async (tx) => {
      await lockActive(tx, Service, id);
      const service = await tx
        .withRepository(this.serviceRepository)
        .findOneOrFail({
          where: { id },
          relations: ["createdBy"],
        });
      await softDeleteWithRequests(tx, Service, "targetService", id);
      return service;
    });
  }

  removeFromRequest(id: string, manager?: EntityManager): Promise<Service> {
    return this.remove(id, manager);
  }
}
