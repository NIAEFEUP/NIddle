import { Test, TestingModule } from "@nestjs/testing";
import { getRepositoryToken } from "@nestjs/typeorm";
import { IsNull } from "typeorm";
import { SortOrder } from "@/common/sorting";
import { Event } from "@/events/entities/event.entity";
import { Product } from "@/products/entities/product.entity";
import { Request, RequestStatus } from "@/requests/entities/request.entity";
import { Service } from "@/services/entity/service.entity";
import { User } from "@/users/entities/user.entity";
import { AssociationsService } from "./associations.service";
import { CreateAssociationDto } from "./dto/create-association.dto";
import { UpdateAssociationDto } from "./dto/update-association.dto";
import { Association } from "./entities/association.entity";

describe("AssociationsService", () => {
  let service: AssociationsService;

  const mockUser: User = {
    id: "1",
    name: "Chess Club Admin",
    email: "chess@example.com",
    password: "hashedpassword",
    isAdmin: false,
    associations: [],
    requests: [],
  };

  const mockAssociation: Association = {
    id: "1",
    name: "Chess Club",
    acronym: "CC",
    users: [mockUser],
    events: [],
    services: [],
    requests: [],
    products: [],
  };

  const mockAssociationRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findAndCount: jest.fn(),
    findOneOrFail: jest.fn(),
    manager: { transaction: jest.fn() },
  };
  const mockManager = {
    findOneOrFail: jest.fn(),
    merge: jest.fn(),
    save: jest.fn(),
    softDelete: jest.fn(),
    delete: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AssociationsService,
        {
          provide: getRepositoryToken(Association),
          useValue: mockAssociationRepository,
        },
      ],
    }).compile();

    service = module.get<AssociationsService>(AssociationsService);
    mockAssociationRepository.manager.transaction.mockImplementation((cb) =>
      cb(mockManager),
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  describe("create", () => {
    it("should create an association", async () => {
      const createDto: CreateAssociationDto = {
        name: "Chess Club",
        acronym: "CC",
      };
      mockAssociationRepository.create.mockReturnValue({ ...mockAssociation });
      mockAssociationRepository.save.mockResolvedValue(mockAssociation);

      const result = await service.create(createDto);

      expect(result).toEqual(mockAssociation);
      expect(mockAssociationRepository.create).toHaveBeenCalledWith({
        name: "Chess Club",
        acronym: "CC",
      });
      expect(mockAssociationRepository.save).toHaveBeenCalled();
    });
  });

  describe("findAll", () => {
    it("should return a paginated response of associations with default sort", async () => {
      mockAssociationRepository.findAndCount.mockResolvedValue([
        [mockAssociation],
        1,
      ]);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.data).toEqual([mockAssociation]);
      expect(result.meta.totalItems).toBe(1);
      expect(result.meta.totalPages).toBe(1);
      expect(mockAssociationRepository.findAndCount).toHaveBeenCalledWith({
        where: {},
        relations: ["users"],
        skip: 0,
        take: 10,
        order: { id: "ASC" },
      });
    });

    it("should filter by userId and apply sortBy with id tiebreaker", async () => {
      mockAssociationRepository.findAndCount.mockResolvedValue([
        [mockAssociation],
        1,
      ]);

      await service.findAll({
        page: 1,
        limit: 10,
        userId: "user-123",
        sortBy: "name",
        sortOrder: SortOrder.DESC,
      });

      expect(mockAssociationRepository.findAndCount).toHaveBeenCalledWith({
        where: { users: { id: "user-123" } },
        relations: ["users"],
        skip: 0,
        take: 10,
        order: { name: "DESC", id: "ASC" },
      });
    });
  });

  describe("findOne", () => {
    it("should return a single association", async () => {
      mockAssociationRepository.findOneOrFail.mockResolvedValue(
        mockAssociation,
      );

      const result = await service.findOne("1");

      expect(result).toEqual(mockAssociation);
      expect(mockAssociationRepository.findOneOrFail).toHaveBeenCalledWith({
        where: { id: "1" },
        relations: ["users"],
      });
    });

    it("should throw if association not found", async () => {
      mockAssociationRepository.findOneOrFail.mockRejectedValue(
        new Error("Not found"),
      );

      await expect(service.findOne("999")).rejects.toThrow("Not found");
    });
  });

  describe("update", () => {
    it("should update and return the association", async () => {
      const updateDto: UpdateAssociationDto = {
        name: "New Name",
      };
      mockManager.findOneOrFail.mockResolvedValue({ ...mockAssociation });
      mockManager.merge.mockImplementation((_entity, a, d) =>
        Object.assign(a, d),
      );
      mockManager.save.mockImplementation(async (a) => a);

      const result = await service.update("1", updateDto);

      expect(result.name).toEqual("New Name");
      expect(mockManager.findOneOrFail).toHaveBeenNthCalledWith(
        1,
        Association,
        { where: { id: "1" }, lock: { mode: "pessimistic_write" } },
      );
      expect(mockManager.findOneOrFail).toHaveBeenNthCalledWith(
        2,
        Association,
        { where: { id: "1" }, relations: ["users"] },
      );
      expect(mockManager.save).toHaveBeenCalled();
    });

    it("should not save when the association was deleted meanwhile", async () => {
      mockManager.findOneOrFail.mockRejectedValue(new Error("Not found"));

      await expect(service.update("1", { name: "New" })).rejects.toThrow(
        "Not found",
      );
      expect(mockManager.save).not.toHaveBeenCalled();
    });
  });

  describe("remove", () => {
    it("should soft delete the association and its events, services and products", async () => {
      mockManager.findOneOrFail.mockResolvedValue(mockAssociation);

      const result = await service.remove("1");

      expect(result).toEqual(mockAssociation);
      expect(mockManager.findOneOrFail).toHaveBeenCalledWith(Association, {
        where: { id: "1" },
        lock: { mode: "pessimistic_write" },
      });
      expect(mockManager.softDelete).toHaveBeenCalledWith(Event, {
        createdBy: { id: "1" },
        deletedAt: IsNull(),
      });
      expect(mockManager.softDelete).toHaveBeenCalledWith(Service, {
        createdBy: { id: "1" },
        deletedAt: IsNull(),
      });
      expect(mockManager.softDelete).toHaveBeenCalledWith(Product, {
        createdBy: { id: "1" },
        deletedAt: IsNull(),
      });
      expect(mockManager.delete).toHaveBeenCalledWith(Request, {
        targetAssociation: { id: "1" },
        status: RequestStatus.PENDING,
      });
      expect(mockManager.softDelete).toHaveBeenCalledWith(Association, "1");
    });
  });
});
