import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { FindOptionsWhere, IsNull, Not, Repository } from "typeorm";
import { PaginatedResponseDto, paginate } from "@/common/pagination";
import { buildOrderClause } from "@/common/sorting";
import { validateAndGetRelations } from "@/common/utils/entity-relation.utils";
import { Event } from "@/events/entities/event.entity";
import { Faculty } from "@/faculties/entities/faculty.entity";
import { Service } from "@/services/entity/service.entity";
import { CourseFilterDto } from "./dto/course-filter.dto";
import { CreateCourseDto } from "./dto/create-course.dto";
import { UpdateCourseDto } from "./dto/update-course.dto";
import { Course } from "./entities/course.entity";

@Injectable()
export class CoursesService {
  constructor(
    @InjectRepository(Course)
    private courseRepository: Repository<Course>,
    @InjectRepository(Faculty)
    private facultyRepository: Repository<Faculty>,
  ) {}

  async create(createCourseDto: CreateCourseDto): Promise<Course> {
    const { facultyIds, ...courseData } = createCourseDto;
    const course = this.courseRepository.create(courseData);

    if (facultyIds !== undefined) {
      course.faculties = await validateAndGetRelations(
        this.facultyRepository,
        facultyIds,
        "faculties",
      );
    }

    return this.courseRepository.save(course);
  }

  async findAll(
    filters: CourseFilterDto,
  ): Promise<PaginatedResponseDto<Course>> {
    const { facultyId } = filters;

    const where: FindOptionsWhere<Course> = {};
    if (facultyId) {
      where.faculties = { id: facultyId };
    }

    return paginate(this.courseRepository, filters, {
      where,
      relations: ["faculties"],
      order: buildOrderClause(filters),
    });
  }

  findOne(id: string): Promise<Course> {
    return this.courseRepository.findOneOrFail({
      where: { id },
      relations: ["faculties"],
    });
  }

  async update(id: string, updateCourseDto: UpdateCourseDto): Promise<Course> {
    const { facultyIds, ...courseData } = updateCourseDto;

    const course = await this.courseRepository.findOneByOrFail({ id });

    this.courseRepository.merge(course, courseData);

    if (facultyIds !== undefined) {
      course.faculties = await validateAndGetRelations(
        this.facultyRepository,
        facultyIds,
        "faculties",
      );
    }

    return this.courseRepository.save(course);
  }

  async remove(id: string): Promise<Course> {
    const course = await this.courseRepository.findOneByOrFail({ id });
    await this.courseRepository.manager.transaction(async (manager) => {
      // detach soft-deleted rows only: the FKs must keep blocking live references
      const deletedEvents = await manager.find(Event, {
        where: { courses: { id }, deletedAt: Not(IsNull()) },
        withDeleted: true,
      });
      await manager
        .createQueryBuilder()
        .relation(Course, "events")
        .of(id)
        .remove(deletedEvents);
      await manager.update(
        Service,
        { course: { id }, deletedAt: Not(IsNull()) },
        { course: null },
      );
      await manager.delete(Course, id);
    });
    return course;
  }
}
