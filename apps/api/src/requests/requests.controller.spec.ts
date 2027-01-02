import { GUARDS_METADATA } from "@nestjs/common/constants";
import { Test, TestingModule } from "@nestjs/testing";
import { JwtAuthGuard } from "@/auth/guards/jwt-auth.guard";
import { ActiveAssociationGuard } from "@/common/guards/active-association.guard";
import { AdminOnlyGuard } from "@/common/guards/admin-only.guard";
import { RequestStatus, RequestType } from "@/requests/entities/request.entity";
import { User } from "@/users/entities/user.entity";
import { RequestsController } from "./requests.controller";
import { RequestsService } from "./requests.service";

describe("RequestsController", () => {
  let controller: RequestsController;

  const mockUser: User = {
    id: "9",
    name: "John Doe",
    email: "john.doe@example.com",
    password: "hashed",
    isAdmin: false,
    associations: [],
    requests: [],
  };

  const mockRequest = {
    id: "req-1",
    type: RequestType.SERVICE,
    status: RequestStatus.PENDING,
    requestedBy: mockUser,
    createdAt: new Date(),
    updatedAt: new Date(),
    reviewedAt: null,
    rejectionReason: null,
    payload: { name: "Papelaria D. Beatriz" } as any,
    targetEvent: null,
    targetService: null,
    targetAssociation: { id: "3", name: "Chess Club" } as any,
  };

  const mockRequestsService = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    approve: jest.fn(),
    reject: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RequestsController],
      providers: [
        {
          provide: RequestsService,
          useValue: mockRequestsService,
        },
      ],
    }).compile();

    controller = module.get<RequestsController>(RequestsController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("should be defined", () => {
    expect(controller).toBeDefined();
  });

  describe("guards", () => {
    it("findAll, findOne and remove require JwtAuthGuard + ActiveAssociationGuard, marked optional for admins", () => {
      for (const method of ["findAll", "findOne", "remove"] as const) {
        const guards = Reflect.getMetadata(
          GUARDS_METADATA,
          RequestsController.prototype[method],
        );
        expect(guards).toEqual([JwtAuthGuard, ActiveAssociationGuard]);

        const optionalForAdmin = Reflect.getMetadata(
          "activeAssociationOptionalForAdmin",
          RequestsController.prototype[method],
        );
        expect(optionalForAdmin).toBe(true);
      }
    });

    it("create and update require JwtAuthGuard + ActiveAssociationGuard", () => {
      for (const method of ["create", "update"] as const) {
        const guards = Reflect.getMetadata(
          GUARDS_METADATA,
          RequestsController.prototype[method],
        );
        expect(guards).toContain(JwtAuthGuard);
        expect(guards).toContain(ActiveAssociationGuard);
        expect(guards).not.toContain(AdminOnlyGuard);
      }
    });

    it("approve and reject require JwtAuthGuard + AdminOnlyGuard, not membership", () => {
      for (const method of ["approve", "reject"] as const) {
        const guards = Reflect.getMetadata(
          GUARDS_METADATA,
          RequestsController.prototype[method],
        );
        expect(guards).toContain(JwtAuthGuard);
        expect(guards).toContain(AdminOnlyGuard);
        expect(guards).not.toContain(ActiveAssociationGuard);
      }
    });
  });

  describe("findAll", () => {
    it("forwards the filters and activeAssociationId set by the guard", async () => {
      const response = {
        data: [mockRequest],
        meta: {
          page: 1,
          limit: 10,
          itemCount: 1,
          totalItems: 1,
          totalPages: 1,
          hasPreviousPage: false,
          hasNextPage: false,
        },
      };
      mockRequestsService.findAll.mockResolvedValue(response);

      const result = await controller.findAll(
        { activeAssociationId: "3" },
        { status: RequestStatus.PENDING, page: 1, limit: 10 },
      );

      expect(result).toEqual(response);
      expect(mockRequestsService.findAll).toHaveBeenCalledWith(
        { status: RequestStatus.PENDING, page: 1, limit: 10 },
        "3",
      );
    });

    it("forwards undefined when the guard left no activeAssociationId (admin, no header)", async () => {
      const response = {
        data: [],
        meta: {
          page: 1,
          limit: 10,
          itemCount: 0,
          totalItems: 0,
          totalPages: 1,
          hasPreviousPage: false,
          hasNextPage: false,
        },
      };
      mockRequestsService.findAll.mockResolvedValue(response);

      const result = await controller.findAll({}, { page: 1, limit: 10 });

      expect(result).toEqual(response);
      expect(mockRequestsService.findAll).toHaveBeenCalledWith(
        { page: 1, limit: 10 },
        undefined,
      );
    });
  });

  describe("findOne", () => {
    it("returns the request found by the service", async () => {
      mockRequestsService.findOne.mockResolvedValue(mockRequest);

      const result = await controller.findOne("req-1", {
        user: mockUser,
        activeAssociationId: "3",
      });

      expect(result).toEqual(mockRequest);
      expect(mockRequestsService.findOne).toHaveBeenCalledWith(
        "req-1",
        mockUser,
        "3",
      );
    });
  });

  describe("create", () => {
    it("forwards the dto, requester and active association to the service", async () => {
      const dto = {
        type: RequestType.SERVICE,
        payload: { name: "Papelaria Nova" } as any,
      };
      mockRequestsService.create.mockResolvedValue(mockRequest);

      const result = await controller.create(dto as any, {
        user: mockUser,
        activeAssociationId: "3",
      });

      expect(result).toEqual(mockRequest);
      expect(mockRequestsService.create).toHaveBeenCalledWith(
        dto,
        mockUser,
        "3",
      );
    });
  });

  describe("update", () => {
    it("forwards the id, dto and active association to the service", async () => {
      const dto = { payload: { name: "Papelaria Editada" } as any };
      mockRequestsService.update.mockResolvedValue(mockRequest);

      const result = await controller.update("req-1", dto as any, {
        activeAssociationId: "3",
      });

      expect(result).toEqual(mockRequest);
      expect(mockRequestsService.update).toHaveBeenCalledWith(
        "req-1",
        dto,
        "3",
      );
    });
  });

  describe("approve", () => {
    it("forwards the id to the service and returns its result", async () => {
      const approvedService = { id: "1", name: "Papelaria D. Beatriz" };
      mockRequestsService.approve.mockResolvedValue(approvedService);

      const result = await controller.approve("req-1");

      expect(result).toEqual(approvedService);
      expect(mockRequestsService.approve).toHaveBeenCalledWith("req-1");
    });
  });

  describe("reject", () => {
    it("forwards the id and dto to the service", async () => {
      const dto = { rejectionReason: "Missing required documents." };
      const rejected = { ...mockRequest, status: RequestStatus.REJECTED };
      mockRequestsService.reject.mockResolvedValue(rejected);

      const result = await controller.reject("req-1", dto);

      expect(result).toEqual(rejected);
      expect(mockRequestsService.reject).toHaveBeenCalledWith("req-1", dto);
    });
  });

  describe("remove", () => {
    it("forwards the id, user and active association to the service", async () => {
      mockRequestsService.remove.mockResolvedValue(mockRequest);

      const result = await controller.remove("req-1", {
        user: mockUser,
        activeAssociationId: "3",
      });

      expect(result).toEqual(mockRequest);
      expect(mockRequestsService.remove).toHaveBeenCalledWith(
        "req-1",
        mockUser,
        "3",
      );
    });
  });
});
