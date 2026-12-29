import { Test, TestingModule } from "@nestjs/testing";
import { getRepositoryToken } from "@nestjs/typeorm";
import {
  Between,
  EntityManager,
  LessThanOrEqual,
  MoreThanOrEqual,
} from "typeorm";
import { Association } from "@/associations/entities/association.entity";
import { Course } from "@/courses/entities/course.entity";
import { Faculty } from "@/faculties/entities/faculty.entity";
import { Request, RequestStatus } from "@/requests/entities/request.entity";
import { CreateEventDto } from "./dto/create-event.dto";
import { EventFilterDto } from "./dto/event-filter.dto";
import { UpdateEventDto } from "./dto/update-event.dto";
import { Event } from "./entities/event.entity";
import { EventsService } from "./events.service";

describe("EventsService", () => {
  let service: EventsService;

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

  const mockEvent: Event = {
    id: "1",
    name: "FEUP Week",
    description: "Annual FEUP event",
    year: 2025,
    startDate: new Date("2025-12-26T09:00:00Z"),
    endDate: new Date("2025-12-27T18:00:00Z"),
    faculty: mockFaculty,
    courses: [mockCourse],
    createdBy: mockAssociation,
  };

  const mockEventRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findAndCount: jest.fn(),
    findOneOrFail: jest.fn(),
    findOneByOrFail: jest.fn(),
    merge: jest.fn(),
    manager: { transaction: jest.fn() },
  };

  const mockFacultyRepository = {
    findOneByOrFail: jest.fn(),
  };

  const mockCourseRepository = {
    findOneByOrFail: jest.fn(),
    findBy: jest.fn(),
  };

  const mockManager = {
    withRepository: jest.fn((repository) => repository),
    findOneOrFail: jest.fn(),
    save: jest.fn((entity) => mockEventRepository.save(entity)),
    softDelete: jest.fn(),
    delete: jest.fn(),
  };

  const manager = mockManager as unknown as EntityManager;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EventsService,
        {
          provide: getRepositoryToken(Event),
          useValue: mockEventRepository,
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

    service = module.get<EventsService>(EventsService);
    mockEventRepository.manager.transaction.mockImplementation((cb) =>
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
    it("should return a paginated response of events without filters", async () => {
      const events = [mockEvent];
      const filters: EventFilterDto = { page: 1, limit: 10 };
      mockEventRepository.findAndCount.mockResolvedValue([
        events,
        events.length,
      ]);

      const result = await service.findAll(filters);

      expect(result.data).toEqual(events);
      expect(result.meta.totalItems).toBe(events.length);
      expect(result.meta.totalPages).toBe(1);
      expect(mockEventRepository.findAndCount).toHaveBeenCalledWith({
        where: {},
        relations: ["faculty", "courses", "createdBy"],
        skip: 0,
        take: 10,
        order: { id: "ASC" },
      });
    });

    it("should return events filtered by year", async () => {
      const events = [mockEvent];
      const filters: EventFilterDto = { year: 2025, page: 1, limit: 10 };
      mockEventRepository.findAndCount.mockResolvedValue([
        events,
        events.length,
      ]);

      const result = await service.findAll(filters);

      expect(result.data).toEqual(events);
      expect(mockEventRepository.findAndCount).toHaveBeenCalledWith({
        where: { year: 2025 },
        relations: ["faculty", "courses", "createdBy"],
        skip: 0,
        take: 10,
        order: { id: "ASC" },
      });
    });

    it("should return events filtered by facultyId", async () => {
      const events = [mockEvent];
      const filters: EventFilterDto = { facultyId: "1", page: 1, limit: 10 };
      mockEventRepository.findAndCount.mockResolvedValue([
        events,
        events.length,
      ]);

      const result = await service.findAll(filters);

      expect(result.data).toEqual(events);
      expect(mockEventRepository.findAndCount).toHaveBeenCalledWith({
        where: { faculty: { id: "1" } },
        relations: ["faculty", "courses", "createdBy"],
        skip: 0,
        take: 10,
        order: { id: "ASC" },
      });
    });

    it("should return events filtered by courseId", async () => {
      const events = [mockEvent];
      const filters: EventFilterDto = { courseId: "1", page: 1, limit: 10 };
      mockEventRepository.findAndCount.mockResolvedValue([
        events,
        events.length,
      ]);

      const result = await service.findAll(filters);

      expect(result.data).toEqual(events);
      expect(mockEventRepository.findAndCount).toHaveBeenCalledWith({
        where: { courses: { id: "1" } },
        relations: ["faculty", "courses", "createdBy"],
        skip: 0,
        take: 10,
        order: { id: "ASC" },
      });
    });

    it("should return events filtered by createdById and date range", async () => {
      const events = [mockEvent];
      const fromDate = new Date("2025-01-01");
      const toDate = new Date("2025-12-31");
      const filters: EventFilterDto = {
        createdById: "assoc-1",
        startDateFrom: fromDate,
        startDateTo: toDate,
        page: 1,
        limit: 10,
      };
      mockEventRepository.findAndCount.mockResolvedValue([
        events,
        events.length,
      ]);

      const result = await service.findAll(filters);

      expect(result.data).toEqual(events);
      expect(mockEventRepository.findAndCount).toHaveBeenCalledWith({
        where: {
          createdBy: { id: "assoc-1" },
          startDate: Between(fromDate, toDate),
        },
        relations: ["faculty", "courses", "createdBy"],
        skip: 0,
        take: 10,
        order: { id: "ASC" },
      });
    });

    it("should return events filtered by startDateFrom only", async () => {
      const events = [mockEvent];
      const fromDate = new Date("2025-01-01");
      const filters: EventFilterDto = {
        startDateFrom: fromDate,
        page: 1,
        limit: 10,
      };
      mockEventRepository.findAndCount.mockResolvedValue([
        events,
        events.length,
      ]);

      const result = await service.findAll(filters);

      expect(result.data).toEqual(events);
      expect(mockEventRepository.findAndCount).toHaveBeenCalledWith({
        where: {
          startDate: MoreThanOrEqual(fromDate),
        },
        relations: ["faculty", "courses", "createdBy"],
        skip: 0,
        take: 10,
        order: { id: "ASC" },
      });
    });

    it("should return events filtered by startDateTo only", async () => {
      const events = [mockEvent];
      const toDate = new Date("2025-12-31");
      const filters: EventFilterDto = {
        startDateTo: toDate,
        page: 1,
        limit: 10,
      };
      mockEventRepository.findAndCount.mockResolvedValue([
        events,
        events.length,
      ]);

      const result = await service.findAll(filters);

      expect(result.data).toEqual(events);
      expect(mockEventRepository.findAndCount).toHaveBeenCalledWith({
        where: {
          startDate: LessThanOrEqual(toDate),
        },
        relations: ["faculty", "courses", "createdBy"],
        skip: 0,
        take: 10,
        order: { id: "ASC" },
      });
    });

    it("orders by the requested sortBy field before the id tiebreaker", async () => {
      const events = [mockEvent];
      const filters: EventFilterDto = {
        sortBy: "year",
        sortOrder: "DESC",
        page: 1,
        limit: 10,
      };
      mockEventRepository.findAndCount.mockResolvedValue([
        events,
        events.length,
      ]);

      await service.findAll(filters);

      const { order } = mockEventRepository.findAndCount.mock.calls[0][0];
      expect(order).toEqual({ year: "DESC", id: "ASC" });
      // Key order matters: TypeORM builds ORDER BY in object-key insertion
      // order, so the requested field must come before the id tiebreaker.
      expect(Object.keys(order)).toEqual(["year", "id"]);
    });

    it("defaults sortOrder to ASC when only sortBy is provided", async () => {
      const events = [mockEvent];
      const filters: EventFilterDto = {
        sortBy: "name",
        page: 1,
        limit: 10,
      };
      mockEventRepository.findAndCount.mockResolvedValue([
        events,
        events.length,
      ]);

      await service.findAll(filters);

      expect(mockEventRepository.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({ order: { name: "ASC", id: "ASC" } }),
      );
    });
  });

  describe("findOne", () => {
    it("should return an event by ID", async () => {
      mockEventRepository.findOneOrFail.mockResolvedValue(mockEvent);

      const result = await service.findOne("1");

      expect(result).toEqual(mockEvent);
      expect(mockEventRepository.findOneOrFail).toHaveBeenCalledWith({
        where: { id: "1" },
        relations: ["faculty", "courses", "createdBy"],
      });
    });
  });

  describe("create", () => {
    it("should create an event with faculty", async () => {
      const createEventDto: CreateEventDto = {
        name: "FEUP Week",
        description: "Annual FEUP event",
        year: 2025,
        startDate: "2025-12-26T09:00:00Z",
        endDate: "2025-12-27T18:00:00Z",
        facultyId: "1",
      };
      const createdMock = { ...mockEvent, faculty: mockFaculty, courses: [] };
      mockEventRepository.create.mockReturnValue(createdMock);
      mockFacultyRepository.findOneByOrFail.mockResolvedValue(mockFaculty);
      mockEventRepository.save.mockResolvedValue(createdMock);

      const result = await service.create(createEventDto, "1");

      expect(result.faculty).toEqual(mockFaculty);
      expect(mockEventRepository.save).toHaveBeenCalled();
      expect(mockManager.findOneOrFail).toHaveBeenCalledWith(Association, {
        where: { id: "1" },
        lock: { mode: "pessimistic_read" },
      });
    });

    it("should create an event with courses", async () => {
      const createEventDto: CreateEventDto = {
        name: "FEUP Week",
        description: "Annual FEUP event",
        year: 2025,
        startDate: "2025-12-26T09:00:00Z",
        endDate: "2025-12-27T18:00:00Z",
        courseIds: ["1"],
      };
      const createdMock = {
        ...mockEvent,
        courses: [mockCourse],
        faculty: undefined,
      };
      mockEventRepository.create.mockReturnValue(createdMock);
      mockCourseRepository.findBy.mockResolvedValue([mockCourse]);
      mockEventRepository.save.mockResolvedValue(createdMock);

      const result = await service.create(createEventDto, "1");

      expect(result.courses).toEqual([mockCourse]);
      expect(mockEventRepository.save).toHaveBeenCalled();
    });
    it("should create an event with location", async () => {
      const createEventDto: CreateEventDto = {
        name: "SINF - Semana de Informática",
        year: 2025,
        location: "FEUP",
      };
      mockEventRepository.create.mockImplementation((data) => ({ ...data }));
      mockEventRepository.save.mockImplementation(async (e) => e);

      const result = await service.create(createEventDto, "1");

      expect(mockEventRepository.create).toHaveBeenCalledWith({
        name: "SINF - Semana de Informática",
        year: 2025,
        location: "FEUP",
      });
      expect(result.location).toBe("FEUP");
    });

    it("should create an event without location", async () => {
      const createEventDto: CreateEventDto = { name: "FEUP Week", year: 2025 };
      mockEventRepository.create.mockImplementation((data) => ({ ...data }));
      mockEventRepository.save.mockImplementation(async (e) => e);

      const result = await service.create(createEventDto, "1");

      expect(mockEventRepository.create).toHaveBeenCalledWith({
        name: "FEUP Week",
        year: 2025,
      });
      expect(result.location).toBeUndefined();
    });
  });

  describe("update", () => {
    it("should not save when the event was deleted meanwhile", async () => {
      mockEventRepository.findOneOrFail.mockResolvedValue({ ...mockEvent });
      mockManager.findOneOrFail.mockRejectedValue(new Error("Not found"));

      await expect(service.update("1", { name: "New" })).rejects.toThrow(
        "Not found",
      );
      expect(mockManager.findOneOrFail).toHaveBeenCalledWith(Event, {
        where: { id: "1" },
        lock: { mode: "pessimistic_write" },
      });
      expect(mockEventRepository.save).not.toHaveBeenCalled();
    });

    it("should update an event successfully", async () => {
      const updateEventDto: UpdateEventDto = { name: "New Event Name" };
      mockEventRepository.findOneOrFail.mockResolvedValue({ ...mockEvent });
      mockEventRepository.save.mockResolvedValue({
        ...mockEvent,
        name: "New Event Name",
      });

      const result = await service.update("1", updateEventDto);

      expect(result.name).toEqual("New Event Name");
      expect(mockEventRepository.save).toHaveBeenCalled();
    });

    it("should update only the location", async () => {
      const updateEventDto: UpdateEventDto = { location: "Auditório B001" };
      const existing = {
        ...mockEvent,
        location: "FEUP",
      };
      mockEventRepository.findOneOrFail.mockResolvedValue(existing);
      mockEventRepository.merge.mockImplementation((target, data) =>
        Object.assign(target, data),
      );
      mockEventRepository.save.mockImplementation(async (e) => e);

      const result = await service.update("1", updateEventDto);

      expect(mockEventRepository.merge).toHaveBeenCalledWith(existing, {
        location: "Auditório B001",
      });
      expect(result.location).toBe("Auditório B001");
      expect(result.name).toBe(mockEvent.name);
    });

    it("should clear the location when null is sent", async () => {
      const updateEventDto: UpdateEventDto = { location: null };
      const existing = {
        ...mockEvent,
        location: "FEUP",
      };
      mockEventRepository.findOneOrFail.mockResolvedValue(existing);
      mockEventRepository.merge.mockImplementation((target, data) =>
        Object.assign(target, data),
      );
      mockEventRepository.save.mockImplementation(async (e) => e);

      const result = await service.update("1", updateEventDto);

      expect(mockEventRepository.merge).toHaveBeenCalledWith(existing, {
        location: null,
      });
      expect(result.location).toBeNull();
      expect(result.name).toBe(mockEvent.name);
      expect(mockEventRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ location: null }),
      );
    });

    it("should update faculty if provided", async () => {
      const updateEventDto: UpdateEventDto = { facultyId: "1" };
      mockEventRepository.findOneOrFail.mockResolvedValue({ ...mockEvent });
      mockFacultyRepository.findOneByOrFail.mockResolvedValue(mockFaculty);
      mockEventRepository.save.mockResolvedValue({
        ...mockEvent,
        faculty: mockFaculty,
        courses: [],
      });

      const result = await service.update("1", updateEventDto);

      expect(result.faculty).toEqual(mockFaculty);
    });

    it("should clear faculty when facultyId is null", async () => {
      const updateEventDto: UpdateEventDto = { facultyId: null as any };
      mockEventRepository.findOneOrFail.mockResolvedValue({
        ...mockEvent,
        faculty: mockFaculty,
      });
      mockEventRepository.save.mockImplementation(async (e) => e);

      const result = await service.update("1", updateEventDto);

      expect(result.faculty).toBeNull();
    });

    it("should update courses if courseIds is provided", async () => {
      const updateEventDto: UpdateEventDto = { courseIds: ["1"] };
      mockEventRepository.findOneOrFail.mockResolvedValue({ ...mockEvent });
      mockCourseRepository.findBy.mockResolvedValue([mockCourse]);
      mockEventRepository.save.mockImplementation(async (e) => e);

      const result = await service.update("1", updateEventDto);

      expect(mockCourseRepository.findBy).toHaveBeenCalled();
      expect(result.courses).toEqual([mockCourse]);
    });
  });

  describe("remove", () => {
    it("should remove an event", async () => {
      mockEventRepository.findOneOrFail.mockResolvedValue(mockEvent);

      const result = await service.remove("1");

      expect(result).toEqual(mockEvent);
      expect(mockManager.softDelete).toHaveBeenCalledWith(Event, "1");
      expect(mockManager.delete).toHaveBeenCalledWith(Request, {
        targetEvent: { id: "1" },
        status: RequestStatus.PENDING,
      });
    });
  });

  it("should not delete a event that was already deleted", async () => {
    mockManager.findOneOrFail.mockRejectedValue(new Error("Not found"));

    await expect(service.remove("1")).rejects.toThrow("Not found");
    expect(mockManager.findOneOrFail).toHaveBeenCalledWith(Event, {
      where: { id: "1" },
      lock: { mode: "pessimistic_write" },
    });
    expect(mockManager.softDelete).not.toHaveBeenCalled();
  });

  describe("createFromRequest", () => {
    it("delegates to create", async () => {
      const createEventDto: CreateEventDto = { name: "FEUP Week", year: 2025 };
      jest.spyOn(service, "create").mockResolvedValue(mockEvent);

      const result = await service.createFromRequest(
        createEventDto,
        "1",
        manager,
      );

      expect(service.create).toHaveBeenCalledWith(createEventDto, "1", manager);
      expect(result).toEqual(mockEvent);
    });
  });

  describe("updateFromRequest", () => {
    it("delegates to update", async () => {
      const updateEventDto: UpdateEventDto = { name: "FEUP Week Updated" };
      jest.spyOn(service, "update").mockResolvedValue(mockEvent);

      const result = await service.updateFromRequest(
        "1",
        updateEventDto,
        manager,
      );

      expect(service.update).toHaveBeenCalledWith("1", updateEventDto, manager);
      expect(result).toEqual(mockEvent);
    });
  });

  describe("removeFromRequest", () => {
    it("delegates to remove", async () => {
      jest.spyOn(service, "remove").mockResolvedValue(mockEvent);

      const result = await service.removeFromRequest("1", manager);

      expect(service.remove).toHaveBeenCalledWith("1", manager);
      expect(result).toEqual(mockEvent);
    });
  });
});
