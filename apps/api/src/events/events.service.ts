import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Between, LessThanOrEqual, MoreThanOrEqual, Repository } from "typeorm";
import { Association } from "@/associations/entities/association.entity";
import { PaginatedResponseDto, paginate } from "@/common/pagination";
import { buildOrderClause } from "@/common/sorting";
import { validateAndGetRelations } from "@/common/utils/entity-relation.utils";
import { Course } from "@/courses/entities/course.entity";
import { Faculty } from "@/faculties/entities/faculty.entity";
import { Request, RequestStatus } from "@/requests/entities/request.entity";
import { Requestable } from "@/requests/interfaces/requestable.interface";
import { CreateEventDto } from "./dto/create-event.dto";
import { EventFilterDto } from "./dto/event-filter.dto";
import { UpdateEventDto } from "./dto/update-event.dto";
import { Event } from "./entities/event.entity";

@Injectable()
export class EventsService
  implements Requestable<CreateEventDto, Event, UpdateEventDto>
{
  constructor(
    @InjectRepository(Event)
    private eventRepository: Repository<Event>,
    @InjectRepository(Faculty)
    private facultyRepository: Repository<Faculty>,
    @InjectRepository(Course)
    private courseRepository: Repository<Course>,
  ) {}

  async create(
    createEventDto: CreateEventDto,
    activeAssociationId: string,
  ): Promise<Event> {
    const { facultyId, courseIds, ...eventData } = createEventDto;
    const event = this.eventRepository.create(eventData);

    if (facultyId) {
      event.faculty = await this.facultyRepository.findOneByOrFail({
        id: facultyId,
      });
    }

    if (courseIds !== undefined) {
      event.courses = await validateAndGetRelations(
        this.courseRepository,
        courseIds,
        "courses",
      );
    }

    return this.eventRepository.manager.transaction(async (manager) => {
      // lock the association so a concurrent delete can't leave a live event behind
      event.createdBy = await manager.findOneOrFail(Association, {
        where: { id: activeAssociationId },
        lock: { mode: "pessimistic_read" },
      });
      return manager.save(event);
    });
  }

  async update(id: string, updateEventDto: UpdateEventDto): Promise<Event> {
    const { facultyId, courseIds, ...eventData } = updateEventDto;

    const event = await this.eventRepository.findOneOrFail({
      where: { id },
      relations: ["faculty", "courses", "createdBy"],
    });

    this.eventRepository.merge(event, eventData);

    if (facultyId !== undefined) {
      if (facultyId === null) {
        event.faculty = null;
      } else {
        event.faculty = await this.facultyRepository.findOneByOrFail({
          id: facultyId,
        });
      }
    }

    if (courseIds !== undefined) {
      event.courses = await validateAndGetRelations(
        this.courseRepository,
        courseIds,
        "courses",
      );
    }

    return this.eventRepository.manager.transaction(async (manager) => {
      // saving a stale entity would undo a concurrent soft delete, so check it is still active
      await manager.findOneOrFail(Event, {
        where: { id },
        lock: { mode: "pessimistic_write" },
      });
      return manager.save(event);
    });
  }

  createFromRequest(
    payload: CreateEventDto,
    associationId: string,
  ): Promise<Event> {
    return this.create(payload, associationId);
  }

  updateFromRequest(id: string, payload: UpdateEventDto): Promise<Event> {
    return this.update(id, payload);
  }

  async findAll(filters: EventFilterDto): Promise<PaginatedResponseDto<Event>> {
    const {
      year,
      facultyId,
      courseId,
      createdById,
      startDateFrom,
      startDateTo,
    } = filters;

    let startDateWhere: any;
    if (startDateFrom && startDateTo) {
      startDateWhere = Between(startDateFrom, startDateTo);
    } else if (startDateFrom) {
      startDateWhere = MoreThanOrEqual(startDateFrom);
    } else if (startDateTo) {
      startDateWhere = LessThanOrEqual(startDateTo);
    }

    return paginate(this.eventRepository, filters, {
      where: {
        ...(year !== undefined && { year }),
        ...(facultyId && { faculty: { id: facultyId } }),
        ...(courseId && { courses: { id: courseId } }),
        ...(createdById && { createdBy: { id: createdById } }),
        ...(startDateWhere && { startDate: startDateWhere }),
      },
      relations: ["faculty", "courses", "createdBy"],
      order: buildOrderClause(filters),
    });
  }

  findOne(id: string): Promise<Event> {
    return this.eventRepository.findOneOrFail({
      where: { id },
      relations: ["faculty", "courses", "createdBy"],
    });
  }

  async remove(id: string): Promise<Event> {
    const event = await this.eventRepository.findOneOrFail({
      where: { id },
      relations: ["createdBy"],
    });

    await this.eventRepository.manager.transaction(async (manager) => {
      await manager.softDelete(Event, id);
      // soft delete doesn't trigger FK ON DELETE CASCADE
      await manager.delete(Request, {
        targetEvent: { id },
        status: RequestStatus.PENDING,
      });
    });
    return event;
  }

  removeFromRequest(id: string): Promise<Event> {
    return this.remove(id);
  }
}
