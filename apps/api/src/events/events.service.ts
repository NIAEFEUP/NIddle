import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import {
  Between,
  EntityManager,
  LessThanOrEqual,
  MoreThanOrEqual,
  Repository,
} from "typeorm";
import { Association } from "@/associations/entities/association.entity";
import { PaginatedResponseDto, paginate } from "@/common/pagination";
import { buildOrderClause } from "@/common/sorting";
import { validateAndGetRelations } from "@/common/utils/entity-relation.utils";
import {
  lockActive,
  softDeleteWithRequests,
} from "@/common/utils/soft-delete.utils";
import { Course } from "@/courses/entities/course.entity";
import { Faculty } from "@/faculties/entities/faculty.entity";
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
    manager: EntityManager = this.eventRepository.manager,
  ): Promise<Event> {
    return manager.transaction(async (tx) => {
      const { facultyId, courseIds, ...eventData } = createEventDto;
      const event = this.eventRepository.create(eventData);

      if (facultyId) {
        event.faculty = await tx
          .withRepository(this.facultyRepository)
          .findOneByOrFail({
            id: facultyId,
          });
      }

      if (courseIds !== undefined) {
        event.courses = await validateAndGetRelations(
          tx.withRepository(this.courseRepository),
          courseIds,
          "courses",
        );
      }

      // lock the association so a concurrent delete can't leave a live event behind
      event.createdBy = await lockActive(
        tx,
        Association,
        activeAssociationId,
        "pessimistic_read",
      );
      return tx.save(event);
    });
  }

  async update(
    id: string,
    updateEventDto: UpdateEventDto,
    manager: EntityManager = this.eventRepository.manager,
  ): Promise<Event> {
    return manager.transaction(async (tx) => {
      const { facultyId, courseIds, ...eventData } = updateEventDto;

      // saving a stale entity would undo concurrent changes, including a soft delete
      await lockActive(tx, Event, id);
      const event = await tx
        .withRepository(this.eventRepository)
        .findOneOrFail({
          where: { id },
          relations: ["faculty", "courses", "createdBy"],
        });

      this.eventRepository.merge(event, eventData);

      if (facultyId !== undefined) {
        if (facultyId === null) {
          event.faculty = null;
        } else {
          event.faculty = await tx
            .withRepository(this.facultyRepository)
            .findOneByOrFail({
              id: facultyId,
            });
        }
      }

      if (courseIds !== undefined) {
        event.courses = await validateAndGetRelations(
          tx.withRepository(this.courseRepository),
          courseIds,
          "courses",
        );
      }

      return tx.save(event);
    });
  }

  createFromRequest(
    payload: CreateEventDto,
    associationId: string,
    manager?: EntityManager,
  ): Promise<Event> {
    return this.create(payload, associationId, manager);
  }

  updateFromRequest(
    id: string,
    payload: UpdateEventDto,
    manager?: EntityManager,
  ): Promise<Event> {
    return this.update(id, payload, manager);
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

  async remove(
    id: string,
    manager: EntityManager = this.eventRepository.manager,
  ): Promise<Event> {
    return manager.transaction(async (tx) => {
      await lockActive(tx, Event, id);
      const event = await tx
        .withRepository(this.eventRepository)
        .findOneOrFail({
          where: { id },
          relations: ["createdBy"],
        });
      await softDeleteWithRequests(tx, Event, "targetEvent", id);
      return event;
    });
  }

  removeFromRequest(id: string, manager?: EntityManager): Promise<Event> {
    return this.remove(id, manager);
  }
}
