import { BadRequestException, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Association } from "@/associations/entities/association.entity";
import { PaginatedResponseDto, paginate } from "@/common/pagination";
import { buildOrderClause } from "@/common/sorting";
import { Course } from "@/courses/entities/course.entity";
import { Faculty } from "@/faculties/entities/faculty.entity";
import { Request, RequestStatus } from "@/requests/entities/request.entity";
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
  ): Promise<Service> {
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
      service.faculty = await this.facultyRepository.findOneByOrFail({
        id: facultyId,
      });
    }

    if (courseId) {
      service.course = await this.courseRepository.findOneByOrFail({
        id: courseId,
      });
    }

    return this.serviceRepository.manager.transaction(async (manager) => {
      // lock the association so a concurrent delete can't leave a live service behind
      service.createdBy = await manager.findOneOrFail(Association, {
        where: { id: activeAssociationId },
        lock: { mode: "pessimistic_read" },
      });
      return manager.save(service);
    });
  }

  async update(
    id: string,
    updateServiceDto: UpdateServiceDto,
  ): Promise<Service> {
    const { facultyId, courseId, ...serviceData } = updateServiceDto;

    const service = await this.serviceRepository.findOneOrFail({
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
        service.faculty = await this.facultyRepository.findOneByOrFail({
          id: facultyId,
        });
        service.course = null;
      }
    }

    if (courseId !== undefined) {
      if (courseId === null) {
        service.course = null;
      } else {
        service.course = await this.courseRepository.findOneByOrFail({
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
    return this.serviceRepository.manager.transaction(async (manager) => {
      // saving a stale entity would undo a concurrent soft delete, so check it is still active
      await manager.findOneOrFail(Service, {
        where: { id },
        lock: { mode: "pessimistic_write" },
      });
      return manager.save(service);
    });
  }

  createFromRequest(
    payload: CreateServiceDto,
    associationId: string,
  ): Promise<Service> {
    return this.create(payload, associationId);
  }

  updateFromRequest(id: string, payload: UpdateServiceDto): Promise<Service> {
    return this.update(id, payload);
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

  async remove(id: string): Promise<Service> {
    const service = await this.serviceRepository.findOneOrFail({
      where: { id },
      relations: ["createdBy"],
    });

    await this.serviceRepository.manager.transaction(async (manager) => {
      await manager.softDelete(Service, id);
      // soft delete doesn't trigger FK ON DELETE CASCADE
      await manager.delete(Request, {
        targetService: { id },
        status: RequestStatus.PENDING,
      });
    });
    return service;
  }

  removeFromRequest(id: string): Promise<Service> {
    return this.remove(id);
  }
}
