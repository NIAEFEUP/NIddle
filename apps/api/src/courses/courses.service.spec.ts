import { NotFoundException } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import { getRepositoryToken } from "@nestjs/typeorm";
import { IsNull, Not } from "typeorm";
import { SortOrder } from "@/common/sorting";
import { Event } from "@/events/entities/event.entity";
import { Faculty } from "@/faculties/entities/faculty.entity";
import { Service } from "@/services/entity/service.entity";
import { CoursesService } from "./courses.service";
import { CreateCourseDto } from "./dto/create-course.dto";
import { UpdateCourseDto } from "./dto/update-course.dto";
import { Course } from "./entities/course.entity";

describe("CoursesService", () => {
  let service: CoursesService;

  const mockCourse: Course = {
    id: "1",
    name: "Computer Science",
    acronym: "CS",
    faculties: [],
    events: [],
  };

  const mockFaculty: Faculty = {
    id: "1",
    name: "Engineering Faculty",
    acronym: "FEUP",
    courses: [],
    events: [],
  };

  const mockCourseRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findAndCount: jest.fn(),
    findOneOrFail: jest.fn(),
    findOneBy: jest.fn(),
    merge: jest.fn(),
    findOneByOrFail: jest.fn(),
    manager: { transaction: jest.fn() },
  };

  const mockRelation = { of: jest.fn().mockReturnThis(), remove: jest.fn() };
  const mockManager = {
    find: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    createQueryBuilder: () => ({ relation: () => mockRelation }),
  };

  const mockFacultyRepository = {
    findBy: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CoursesService,
        {
          provide: getRepositoryToken(Course),
          useValue: mockCourseRepository,
        },
        {
          provide: getRepositoryToken(Faculty),
          useValue: mockFacultyRepository,
        },
      ],
    }).compile();

    service = module.get<CoursesService>(CoursesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  describe("findAll", () => {
    it("should return a paginated response of courses", async () => {
      const courses = [mockCourse];
      mockCourseRepository.findAndCount.mockResolvedValue([
        courses,
        courses.length,
      ]);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.data).toEqual(courses);
      expect(result.meta.totalItems).toBe(courses.length);
      expect(result.meta.totalPages).toBe(1);
      expect(mockCourseRepository.findAndCount).toHaveBeenCalledWith({
        where: {},
        relations: ["faculties"],
        skip: 0,
        take: 10,
        order: { id: "ASC" },
      });
    });

    it("should filter by facultyId and apply sortBy with id tiebreaker", async () => {
      const courses = [mockCourse];
      mockCourseRepository.findAndCount.mockResolvedValue([
        courses,
        courses.length,
      ]);

      await service.findAll({
        page: 1,
        limit: 10,
        facultyId: "fac-123",
        sortBy: "acronym",
        sortOrder: SortOrder.DESC,
      });

      expect(mockCourseRepository.findAndCount).toHaveBeenCalledWith({
        where: { faculties: { id: "fac-123" } },
        relations: ["faculties"],
        skip: 0,
        take: 10,
        order: { acronym: "DESC", id: "ASC" },
      });
    });
  });

  describe("findOne", () => {
    it("should return a course by ID", async () => {
      mockCourseRepository.findOneOrFail.mockResolvedValue(mockCourse);

      const result = await service.findOne("1");

      expect(result).toEqual(mockCourse);
      expect(mockCourseRepository.findOneOrFail).toHaveBeenCalledWith({
        where: { id: "1" },
        relations: ["faculties"],
      });
    });

    it("should throw if course not found", async () => {
      mockCourseRepository.findOneOrFail.mockRejectedValue(
        new Error("Not found"),
      );

      await expect(service.findOne("1")).rejects.toThrow("Not found");
    });
  });

  describe("create", () => {
    it("should create a course without faculties", async () => {
      const createCourseDto: CreateCourseDto = {
        name: "Computer Science",
        acronym: "CS",
      };
      mockCourseRepository.create.mockReturnValue(mockCourse);
      mockCourseRepository.save.mockResolvedValue(mockCourse);

      const result = await service.create(createCourseDto);

      expect(result).toEqual(mockCourse);
      expect(mockCourseRepository.create).toHaveBeenCalledWith(createCourseDto);
      expect(mockCourseRepository.save).toHaveBeenCalledWith(mockCourse);
    });

    it("should create a course with valid faculties", async () => {
      const createCourseDto: CreateCourseDto = {
        name: "Computer Science",
        acronym: "CS",
        facultyIds: ["1"],
      };
      mockCourseRepository.create.mockReturnValue({ ...mockCourse });
      mockFacultyRepository.findBy.mockResolvedValue([mockFaculty]);
      mockCourseRepository.save.mockResolvedValue({
        ...mockCourse,
        faculties: [mockFaculty],
      });

      const result = await service.create(createCourseDto);

      expect(result.faculties).toEqual([mockFaculty]);
      expect(mockFacultyRepository.findBy).toHaveBeenCalled();
    });

    it("should throw NotFoundException if any faculty is not found", async () => {
      const createCourseDto: CreateCourseDto = {
        name: "Computer Science",
        acronym: "CS",
        facultyIds: ["1", "2"],
      };
      mockCourseRepository.create.mockReturnValue(mockCourse);
      mockFacultyRepository.findBy.mockResolvedValue([mockFaculty]);

      await expect(service.create(createCourseDto)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe("update", () => {
    it("should update a course successfully", async () => {
      const updateCourseDto: UpdateCourseDto = { name: "New Name" };
      mockCourseRepository.findOneByOrFail.mockResolvedValue({ ...mockCourse });
      mockCourseRepository.save.mockResolvedValue({
        ...mockCourse,
        name: "New Name",
      });

      const result = await service.update("1", updateCourseDto);

      expect(result.name).toEqual("New Name");
      expect(mockCourseRepository.merge).toHaveBeenCalled();
      expect(mockCourseRepository.save).toHaveBeenCalled();
    });

    it("should throw NotFoundException if course not found", async () => {
      mockCourseRepository.findOneByOrFail.mockRejectedValue(
        new Error("Not found"),
      );

      await expect(service.update("1", {})).rejects.toThrow("Not found");
    });

    it("should update faculties if provided", async () => {
      const updateCourseDto: UpdateCourseDto = { facultyIds: ["1"] };
      mockCourseRepository.findOneByOrFail.mockResolvedValue({ ...mockCourse });
      mockFacultyRepository.findBy.mockResolvedValue([mockFaculty]);
      mockCourseRepository.save.mockResolvedValue({
        ...mockCourse,
        faculties: [mockFaculty],
      });

      const result = await service.update("1", updateCourseDto);

      expect(result.faculties).toEqual([mockFaculty]);
    });

    it("should throw NotFoundException if updating with invalid faculty IDs", async () => {
      const updateCourseDto: UpdateCourseDto = { facultyIds: ["1", "2"] };
      mockCourseRepository.findOneByOrFail.mockResolvedValue({ ...mockCourse });
      mockFacultyRepository.findBy.mockResolvedValue([mockFaculty]);

      await expect(service.update("1", updateCourseDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it("should clear faculties if empty array provided", async () => {
      const updateCourseDto: UpdateCourseDto = { facultyIds: [] };
      mockCourseRepository.findOneByOrFail.mockResolvedValue({
        ...mockCourse,
        faculties: [mockFaculty],
      });
      mockCourseRepository.save.mockResolvedValue({
        ...mockCourse,
        faculties: [],
      });

      const result = await service.update("1", updateCourseDto);

      expect(result.faculties).toEqual([]);
    });
  });

  describe("remove", () => {
    it("should detach soft-deleted events and services and remove the course", async () => {
      const deletedEvents = [{ id: "e1" }];
      mockManager.find.mockResolvedValue(deletedEvents);
      mockCourseRepository.manager.transaction.mockImplementation((cb) =>
        cb(mockManager),
      );
      mockCourseRepository.findOneByOrFail.mockResolvedValue(mockCourse);

      const result = await service.remove("1");

      expect(result).toEqual(mockCourse);
      expect(mockManager.find).toHaveBeenCalledWith(Event, {
        where: { courses: { id: "1" }, deletedAt: Not(IsNull()) },
        withDeleted: true,
      });
      expect(mockRelation.of).toHaveBeenCalledWith("1");
      expect(mockRelation.remove).toHaveBeenCalledWith(deletedEvents);
      expect(mockManager.update).toHaveBeenCalledWith(
        Service,
        { course: { id: "1" }, deletedAt: Not(IsNull()) },
        { course: null },
      );
      expect(mockManager.delete).toHaveBeenCalledWith(Course, "1");
    });

    it("should throw if course not found (findOneByOrFail throws)", async () => {
      mockCourseRepository.findOneByOrFail.mockRejectedValue(
        new Error("Not found"),
      );

      await expect(service.remove("1")).rejects.toThrow("Not found");
    });
  });
});
