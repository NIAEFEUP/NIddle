import { BadRequestException } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import { getRepositoryToken } from "@nestjs/typeorm";
import { EntityManager } from "typeorm";
import { Association } from "@/associations/entities/association.entity";
import { Course } from "@/courses/entities/course.entity";
import { Faculty } from "@/faculties/entities/faculty.entity";
import { Request, RequestStatus } from "@/requests/entities/request.entity";
import { CreateServiceDto } from "./dto/create-service.dto";
import { UpdateServiceDto } from "./dto/update-service.dto";
import { EnumDays, Schedule } from "./entity/schedule.entity";
import { Service } from "./entity/service.entity";
import { ServicesService } from "./services.service";

describe("ServicesService", () => {
  let service: ServicesService;

  const mockAssociation: Association = {
    id: "1",
    name: "Chess Club",
    users: [],
    events: [],
    services: [],
    requests: [],
    products: [],
  };

  const mockFaculty: Faculty = {
    id: "1",
    name: "Engineering Faculty",
    acronym: "FEUP",
    events: [],
    courses: [],
  };

  const mockCourse: Course = {
    id: "1",
    name: "Computer Science",
    acronym: "CS",
    faculties: [],
    events: [],
  };

  const mockSchedule: Schedule[] = [];

  const mockService: Service = {
    id: "1",
    name: "Papelaria D. Beatriz",
    email: "PdB@gmail.com",
    location: "B-142",
    phoneNumber: "+315 999999999",
    schedule: mockSchedule,
    faculty: mockFaculty,
    course: null,
    createdBy: mockAssociation,
    validateFacultyAndCourses() {},
  };

  const mockTimeInterval: Schedule = {
    id: "1",
    startTime: "09:00",
    endTime: "17:00",
    dayOfWeek: EnumDays.MONDAY,
    service: mockService,
  };

  mockSchedule.push(mockTimeInterval);

  const mockServiceRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findAndCount: jest.fn(),
    findOne: jest.fn(),
    findOneOrFail: jest.fn(),
    findOneByOrFail: jest.fn(),
    merge: jest.fn(),
    update: jest.fn(),
    manager: {
      transaction: jest.fn(),
    },
  };

  const mockFacultyRepository = {
    findBy: jest.fn(),
    findOneByOrFail: jest.fn(),
  };

  const mockCourseRepository = {
    findBy: jest.fn(),
    findOneByOrFail: jest.fn(),
  };

  const mockManager = {
    withRepository: jest.fn((repository) => repository),
    findOneOrFail: jest.fn(),
    save: jest.fn((entity) => mockServiceRepository.save(entity)),
    softDelete: jest.fn(),
    delete: jest.fn(),
  };

  const manager = mockManager as unknown as EntityManager;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ServicesService,
        {
          provide: getRepositoryToken(Service),
          useValue: mockServiceRepository,
        },
        {
          provide: getRepositoryToken(Faculty),
          useValue: mockFacultyRepository,
        },
        {
          provide: getRepositoryToken(Course),
          useValue: mockCourseRepository,
        },
      ],
    }).compile();

    service = module.get<ServicesService>(ServicesService);
    mockServiceRepository.manager.transaction.mockImplementation((cb) =>
      cb(mockManager),
    );
    mockManager.findOneOrFail.mockResolvedValue(mockAssociation);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  describe("findAll", () => {
    it("should return a paginated response of services", async () => {
      const services = [mockService];
      mockServiceRepository.findAndCount.mockResolvedValue([
        services,
        services.length,
      ]);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.data).toEqual(services);
      expect(result.meta.totalItems).toBe(services.length);
      expect(result.meta.totalPages).toBe(1);
      expect(mockServiceRepository.findAndCount).toHaveBeenCalledWith({
        where: {},
        relations: ["schedule", "faculty", "course", "createdBy"],
        skip: 0,
        take: 10,
        order: { id: "ASC" },
      });
    });

    it("should filter by facultyId", async () => {
      const services = [mockService];
      mockServiceRepository.findAndCount.mockResolvedValue([
        services,
        services.length,
      ]);

      const result = await service.findAll({
        facultyId: "1",
        page: 1,
        limit: 10,
      });

      expect(result.data).toEqual(services);
      expect(mockServiceRepository.findAndCount).toHaveBeenCalledWith({
        where: {
          faculty: { id: "1" },
        },
        relations: ["schedule", "faculty", "course", "createdBy"],
        skip: 0,
        take: 10,
        order: { id: "ASC" },
      });
    });

    it("should filter by courseId", async () => {
      const services = [mockService];
      mockServiceRepository.findAndCount.mockResolvedValue([
        services,
        services.length,
      ]);

      const result = await service.findAll({
        courseId: "2",
        page: 1,
        limit: 10,
      });

      expect(result.data).toEqual(services);
      expect(mockServiceRepository.findAndCount).toHaveBeenCalledWith({
        where: {
          course: { id: "2" },
        },
        relations: ["schedule", "faculty", "course", "createdBy"],
        skip: 0,
        take: 10,
        order: { id: "ASC" },
      });
    });

    it("should filter by both facultyId and courseId", async () => {
      const services = [mockService];
      mockServiceRepository.findAndCount.mockResolvedValue([
        services,
        services.length,
      ]);

      const result = await service.findAll({
        facultyId: "1",
        courseId: "2",
        page: 1,
        limit: 10,
      });

      expect(result.data).toEqual(services);
      expect(mockServiceRepository.findAndCount).toHaveBeenCalledWith({
        where: {
          faculty: { id: "1" },
          course: { id: "2" },
        },
        relations: ["schedule", "faculty", "course", "createdBy"],
        skip: 0,
        take: 10,
        order: { id: "ASC" },
      });
    });

    it("should filter by createdById", async () => {
      const services = [mockService];
      mockServiceRepository.findAndCount.mockResolvedValue([
        services,
        services.length,
      ]);

      await service.findAll({
        createdById: "assoc-1",
        page: 1,
        limit: 10,
      });

      expect(mockServiceRepository.findAndCount).toHaveBeenCalledWith({
        where: {
          createdBy: { id: "assoc-1" },
        },
        relations: ["schedule", "faculty", "course", "createdBy"],
        skip: 0,
        take: 10,
        order: { id: "ASC" },
      });
    });

    it("orders by the requested sortBy field before the id tiebreaker", async () => {
      const services = [mockService];
      mockServiceRepository.findAndCount.mockResolvedValue([
        services,
        services.length,
      ]);

      await service.findAll({
        sortBy: "name",
        sortOrder: "DESC",
        page: 1,
        limit: 10,
      });

      const { order } = mockServiceRepository.findAndCount.mock.calls[0][0];
      expect(order).toEqual({ name: "DESC", id: "ASC" });
      // Key order matters: TypeORM builds ORDER BY in object-key insertion
      // order, so the requested field must come before the id tiebreaker.
      expect(Object.keys(order)).toEqual(["name", "id"]);
    });

    it("defaults sortOrder to ASC when only sortBy is provided", async () => {
      const services = [mockService];
      mockServiceRepository.findAndCount.mockResolvedValue([
        services,
        services.length,
      ]);

      await service.findAll({ sortBy: "name", page: 1, limit: 10 });

      expect(mockServiceRepository.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({ order: { name: "ASC", id: "ASC" } }),
      );
    });
  });

  describe("findOne", () => {
    it("should return a service by ID", async () => {
      mockServiceRepository.findOneOrFail.mockResolvedValue(mockService);

      const result = await service.findOne("1");

      expect(result).toEqual(mockService);
      expect(mockServiceRepository.findOneOrFail).toHaveBeenCalledWith({
        where: { id: "1" },
        relations: ["schedule", "faculty", "course", "createdBy"],
      });
    });

    it("should throw if service not found", async () => {
      mockServiceRepository.findOneOrFail.mockRejectedValue(
        new Error("Service with id 1 not found"),
      );

      await expect(service.findOne("1")).rejects.toThrow(
        "Service with id 1 not found",
      );
    });
  });

  describe("create", () => {
    it("should create and return a service", async () => {
      const createServiceDto: CreateServiceDto = {
        name: "Papelaria D. Beatriz",
        location: "B-142",
        email: "PdB@gmail.com",
        phoneNumber: "+315 999999999",
        schedule: mockSchedule,
        courseId: "1",
      };

      const newService = {
        ...createServiceDto,
        faculty: null,
        course: null,
      } as any;
      mockServiceRepository.create.mockReturnValue(newService);
      mockCourseRepository.findOneByOrFail.mockResolvedValue(mockCourse);
      mockServiceRepository.save.mockImplementation(async (s) => {
        if (!s.faculty && !s.course)
          throw new Error(
            "Exactly one of [faculty, course] must be provided, not neither.",
          );
        return { ...s, id: "1" };
      });

      const result = await service.create(createServiceDto, "1");

      expect(result.id).toEqual("1");
      expect(mockServiceRepository.save).toHaveBeenCalled();
      expect(mockManager.findOneOrFail).toHaveBeenCalledWith(Association, {
        where: { id: "1" },
        lock: { mode: "pessimistic_read" },
      });
    });

    it("should create service with course ID", async () => {
      const createServiceDto: CreateServiceDto = {
        name: "Papelaria D. Beatriz",
        location: "B-142",
        email: "PdB@gmail.com",
        phoneNumber: "+315 999999999",
        schedule: mockSchedule,
        courseId: "1",
      };

      const newService = {
        ...createServiceDto,
        faculty: null,
        course: null,
      } as any;
      mockServiceRepository.create.mockReturnValue(newService);
      mockCourseRepository.findOneByOrFail.mockResolvedValue(mockCourse);
      mockServiceRepository.save.mockImplementation(async (s) => ({
        ...s,
        id: "1",
      }));

      const result = await service.create(createServiceDto, "1");

      expect(mockCourseRepository.findOneByOrFail).toHaveBeenCalledWith({
        id: "1",
      });
      expect(result.course).toEqual(mockCourse);
    });

    it("should create service with faculty ID", async () => {
      const createServiceDto: CreateServiceDto = {
        name: "Papelaria D. Beatriz",
        location: "B-142",
        email: "PdB@gmail.com",
        phoneNumber: "+315 999999999",
        schedule: mockSchedule,
        facultyId: "1",
      };

      const newService = {
        ...createServiceDto,
        faculty: null,
        course: null,
      } as any;
      mockServiceRepository.create.mockReturnValue(newService);
      mockFacultyRepository.findOneByOrFail.mockResolvedValue(mockFaculty);
      mockServiceRepository.save.mockImplementation(async (s) => ({
        ...s,
        id: "1",
      }));

      const result = await service.create(createServiceDto, "1");

      expect(mockFacultyRepository.findOneByOrFail).toHaveBeenCalledWith({
        id: "1",
      });
      expect(result.faculty).toEqual(mockFaculty);
    });

    it("should throw when both facultyId and courseId are provided", async () => {
      const createServiceDto: CreateServiceDto = {
        name: "Papelaria D. Beatriz",
        location: "B-142",
        email: "PdB@gmail.com",
        phoneNumber: "+315 999999999",
        schedule: mockSchedule,
        facultyId: "1",
        courseId: "1",
      };

      await expect(service.create(createServiceDto, "1")).rejects.toThrow(
        BadRequestException,
      );
    });

    it("should throw when neither facultyId nor courseId is provided", async () => {
      const createServiceDto: CreateServiceDto = {
        name: "Papelaria D. Beatriz",
        location: "B-142",
        email: "PdB@gmail.com",
        phoneNumber: "+315 999999999",
        schedule: mockSchedule,
      };

      const newService = {
        ...createServiceDto,
        faculty: null,
        course: null,
      } as any;
      mockServiceRepository.create.mockReturnValue(newService);
      mockServiceRepository.save.mockRejectedValue(
        new BadRequestException(
          "Exactly one of [faculty, course] must be provided, not neither.",
        ),
      );

      await expect(service.create(createServiceDto, "1")).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe("update", () => {
    it("should not save when the service was deleted meanwhile", async () => {
      mockServiceRepository.findOneOrFail.mockResolvedValue({ ...mockService });
      mockManager.findOneOrFail.mockRejectedValue(new Error("Not found"));

      await expect(service.update("1", { name: "New" })).rejects.toThrow(
        "Not found",
      );
      expect(mockManager.findOneOrFail).toHaveBeenCalledWith(Service, {
        where: { id: "1" },
        lock: { mode: "pessimistic_write" },
      });
      expect(mockServiceRepository.save).not.toHaveBeenCalled();
    });

    it("should update and return the updated service", async () => {
      const updateDto: UpdateServiceDto = {
        name: "New name",
      };

      mockServiceRepository.findOneOrFail.mockResolvedValue(mockService);
      mockServiceRepository.merge.mockImplementation((s, d) =>
        Object.assign(s, d),
      );
      mockServiceRepository.save.mockResolvedValue({
        ...mockService,
        ...updateDto,
      });

      const result = await service.update("1", updateDto);

      expect(mockServiceRepository.findOneOrFail).toHaveBeenCalled();
      expect(mockServiceRepository.save).toHaveBeenCalled();
      expect(result.name).toEqual("New name");
    });

    it("should throw when both facultyId and courseId are provided", async () => {
      const updateDto: UpdateServiceDto = {
        name: "Updated name",
        facultyId: "1",
        courseId: "1",
      };

      mockServiceRepository.findOneOrFail.mockResolvedValue(mockService);

      await expect(service.update("1", updateDto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it("should update service with facultyId", async () => {
      const updateDto: UpdateServiceDto = {
        name: "Updated name",
        facultyId: "1",
      };

      mockServiceRepository.findOneOrFail.mockResolvedValue({ ...mockService });
      mockServiceRepository.merge.mockImplementation((s, d) =>
        Object.assign(s, d),
      );
      mockFacultyRepository.findOneByOrFail.mockResolvedValue(mockFaculty);
      mockServiceRepository.save.mockImplementation(async (s) => s);

      const result = await service.update("1", updateDto);

      expect(mockFacultyRepository.findOneByOrFail).toHaveBeenCalledWith({
        id: "1",
      });
      expect(result.faculty).toEqual(mockFaculty);
      expect(result.course).toBeNull();
    });

    it("should update service with courseId", async () => {
      const updateDto: UpdateServiceDto = {
        name: "Updated name",
        courseId: "2",
      };

      mockServiceRepository.findOneOrFail.mockResolvedValue({ ...mockService });
      mockServiceRepository.merge.mockImplementation((s, d) =>
        Object.assign(s, d),
      );
      mockCourseRepository.findOneByOrFail.mockResolvedValue(mockCourse);
      mockServiceRepository.save.mockImplementation(async (s) => s);

      const result = await service.update("1", updateDto);

      expect(mockCourseRepository.findOneByOrFail).toHaveBeenCalledWith({
        id: "2",
      });
      expect(result.course).toEqual(mockCourse);
      expect(result.faculty).toBeNull();
    });

    it("should clear course when switching to facultyId", async () => {
      const serviceWithCourse = {
        ...mockService,
        faculty: null,
        course: mockCourse,
      };
      const updateDto: UpdateServiceDto = {
        facultyId: "1",
      };

      mockServiceRepository.findOneOrFail.mockResolvedValue(serviceWithCourse);
      mockServiceRepository.merge.mockImplementation((s, d) =>
        Object.assign(s, d),
      );
      mockFacultyRepository.findOneByOrFail.mockResolvedValue(mockFaculty);
      mockServiceRepository.save.mockImplementation(async (s) => s);

      const result = await service.update("1", updateDto);

      expect(result.faculty).toEqual(mockFaculty);
      expect(result.course).toBeNull();
    });

    it("should clear faculty when switching to courseId", async () => {
      const serviceWithFaculty = {
        ...mockService,
        faculty: mockFaculty,
        course: null,
      };
      const updateDto: UpdateServiceDto = {
        courseId: "1",
      };

      mockServiceRepository.findOneOrFail.mockResolvedValue(serviceWithFaculty);
      mockServiceRepository.merge.mockImplementation((s, d) =>
        Object.assign(s, d),
      );
      mockCourseRepository.findOneByOrFail.mockResolvedValue(mockCourse);
      mockServiceRepository.save.mockImplementation(async (s) => s);

      const result = await service.update("1", updateDto);

      expect(result.course).toEqual(mockCourse);
      expect(result.faculty).toBeNull();
    });

    it("should throw error if save fails in update", async () => {
      const updateDto: UpdateServiceDto = {
        name: "Error Update",
      };

      mockServiceRepository.findOneOrFail.mockResolvedValue({ ...mockService });
      mockServiceRepository.merge.mockImplementation((s, d) =>
        Object.assign(s, d),
      );
      mockServiceRepository.save.mockRejectedValue(new Error("Save failed"));

      await expect(service.update("1", updateDto)).rejects.toThrow(
        "Save failed",
      );
    });

    it("should allow setting facultyId to null if course is present", async () => {
      const updateDto: UpdateServiceDto = {
        facultyId: null as any,
      };

      const serviceWithBoth = {
        ...mockService,
        faculty: mockFaculty,
        course: mockCourse,
      };

      mockServiceRepository.findOneOrFail.mockResolvedValue(serviceWithBoth);
      mockServiceRepository.merge.mockImplementation((s, d) =>
        Object.assign(s, d),
      );
      mockServiceRepository.save.mockImplementation(async (s) => s);

      const result = await service.update("1", updateDto);

      expect(result.faculty).toBeNull();
      expect(result.course).toEqual(mockCourse);
    });

    it("should allow setting courseId to null", async () => {
      const updateDto: UpdateServiceDto = {
        courseId: null as any,
      };

      mockServiceRepository.findOneOrFail.mockResolvedValue({ ...mockService });
      mockServiceRepository.merge.mockImplementation((s, d) =>
        Object.assign(s, d),
      );
      mockServiceRepository.save.mockImplementation(async (s) => s);

      const result = await service.update("1", updateDto);

      expect(result.course).toBeNull();
    });

    it("should throw when neither faculty nor course is provided after update", async () => {
      const updateDto: UpdateServiceDto = {
        facultyId: null as any,
      };

      const serviceWithoutCourse = {
        ...mockService,
        faculty: mockFaculty,
        course: null,
      };

      mockServiceRepository.findOneOrFail.mockResolvedValue(
        serviceWithoutCourse,
      );
      mockServiceRepository.merge.mockImplementation((s, d) =>
        Object.assign(s, d),
      );

      await expect(service.update("1", updateDto)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe("remove", () => {
    it("should remove and return the deleted service", async () => {
      mockServiceRepository.findOneOrFail.mockResolvedValue(mockService);

      const result = await service.remove("1");

      expect(mockServiceRepository.findOneOrFail).toHaveBeenCalledWith({
        where: { id: "1" },
        relations: ["createdBy"],
      });
      expect(mockManager.softDelete).toHaveBeenCalledWith(Service, "1");
      expect(mockManager.delete).toHaveBeenCalledWith(Request, {
        targetService: { id: "1" },
        status: RequestStatus.PENDING,
      });
      expect(result).toEqual(mockService);
    });
  });

  it("should not delete a service that was already deleted", async () => {
    mockManager.findOneOrFail.mockRejectedValue(new Error("Not found"));

    await expect(service.remove("1")).rejects.toThrow("Not found");
    expect(mockManager.findOneOrFail).toHaveBeenCalledWith(Service, {
      where: { id: "1" },
      lock: { mode: "pessimistic_write" },
    });
    expect(mockManager.softDelete).not.toHaveBeenCalled();
  });

  describe("createFromRequest", () => {
    it("delegates to create", async () => {
      const createServiceDto: CreateServiceDto = {
        name: "Papelaria D. Beatriz",
        location: "B-142",
        schedule: [],
        facultyId: "1",
      };
      jest.spyOn(service, "create").mockResolvedValue(mockService);

      const result = await service.createFromRequest(
        createServiceDto,
        "1",
        manager,
      );

      expect(service.create).toHaveBeenCalledWith(
        createServiceDto,
        "1",
        manager,
      );
      expect(result).toEqual(mockService);
    });
  });

  describe("updateFromRequest", () => {
    it("delegates to update", async () => {
      const updateServiceDto: UpdateServiceDto = {
        name: "Papelaria Editada",
      };
      jest.spyOn(service, "update").mockResolvedValue(mockService);

      const result = await service.updateFromRequest(
        "1",
        updateServiceDto,
        manager,
      );

      expect(service.update).toHaveBeenCalledWith(
        "1",
        updateServiceDto,
        manager,
      );
      expect(result).toEqual(mockService);
    });
  });

  describe("removeFromRequest", () => {
    it("delegates to remove", async () => {
      jest.spyOn(service, "remove").mockResolvedValue(mockService);

      const result = await service.removeFromRequest("1", manager);

      expect(service.remove).toHaveBeenCalledWith("1", manager);
      expect(result).toEqual(mockService);
    });
  });
});
