import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  InternalServerErrorException,
} from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import { getRepositoryToken } from "@nestjs/typeorm";
import { Association } from "@/associations/entities/association.entity";
import {
  Request,
  RequestAction,
  RequestStatus,
  RequestType,
} from "@/requests/entities/request.entity";
import { User } from "@/users/entities/user.entity";
import { RequestsService } from "./requests.service";
import { RequestRegistry } from "./requests-registry.service";

describe("RequestsService", () => {
  let service: RequestsService;

  const relations = {
    requestedBy: true,
    targetAssociation: true,
    targetEvent: true,
    targetService: true,
    targetProduct: true,
  };

  const mockAssociation: Association = {
    id: "3",
    name: "Chess Club",
    users: [],
    events: [],
    services: [],
    requests: [],
    products: [],
  };

  const mockOtherAssociation: Association = {
    id: "4",
    name: "Rowing Club",
    users: [],
    events: [],
    services: [],
    requests: [],
    products: [],
  };

  const mockUser: User = {
    id: "9",
    name: "John Doe",
    email: "john.doe@example.com",
    password: "hashed",
    isAdmin: false,
    associations: [mockAssociation],
    requests: [],
  };

  const mockRequest: Request = {
    id: "req-1",
    type: RequestType.SERVICE,
    action: RequestAction.CREATE,
    status: RequestStatus.PENDING,
    requestedBy: mockUser,
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
    reviewedAt: null,
    rejectionReason: null,
    payload: {
      name: "Papelaria D. Beatriz",
      email: "PdB@gmail.com",
      location: "B-142",
      schedule: [],
      phoneNumber: "+315 999999999",
      facultyId: "1",
    } as any,
    targetEvent: null,
    targetService: null,
    targetProduct: null,
    targetAssociation: mockAssociation,
  };

  const mockRequestRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findAndCount: jest.fn(),
    findOneOrFail: jest.fn(),
    findOneByOrFail: jest.fn(),
    merge: jest.fn(),
    delete: jest.fn(),
    manager: { transaction: jest.fn() },
  };

  const mockManager = {
    withRepository: jest.fn((repository) => repository),
    findOneOrFail: jest.fn(),
    save: jest.fn((request) => mockRequestRepository.save(request)),
  };
  const mockServiceHandler = {
    createFromRequest: jest.fn(),
    updateFromRequest: jest.fn(),
    removeFromRequest: jest.fn(),
  };
  const mockEventHandler = {
    createFromRequest: jest.fn(),
    updateFromRequest: jest.fn(),
    removeFromRequest: jest.fn(),
  };
  const mockRequestRegistry = {
    get: jest.fn((type: RequestType) => {
      if (type === RequestType.SERVICE) return mockServiceHandler;
      if (type === RequestType.EVENT) return mockEventHandler;
      throw new InternalServerErrorException(
        `No handler registered for request type: ${type}`,
      );
    }),
    findTarget: jest.fn(),
    lockTarget: jest.fn(),
    attachTarget: jest.fn((request: any, type: RequestType, target: any) => {
      if (type === RequestType.SERVICE) request.targetService = target;
      if (type === RequestType.EVENT) request.targetEvent = target;
    }),
    getTargetId: jest.fn((request: any, type: RequestType) => {
      if (type === RequestType.SERVICE) return request.targetService?.id;
      if (type === RequestType.EVENT) return request.targetEvent?.id;
      return undefined;
    }),
    detachTarget: jest.fn((request: any) => {
      request.targetEvent = null;
      request.targetService = null;
    }),
    validateCreatePayload: jest.fn((_type: RequestType, payload: unknown) =>
      Promise.resolve(payload),
    ),
    validateUpdatePayload: jest.fn((_type: RequestType, payload: unknown) =>
      Promise.resolve(payload),
    ),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RequestsService,
        {
          provide: getRepositoryToken(Request),
          useValue: mockRequestRepository,
        },
        { provide: RequestRegistry, useValue: mockRequestRegistry },
      ],
    }).compile();

    service = module.get<RequestsService>(RequestsService);
    mockRequestRepository.manager.transaction.mockImplementation((cb) =>
      cb(mockManager),
    );
    mockManager.findOneOrFail.mockImplementation(async (entity, options) =>
      entity === Request
        ? mockRequestRepository.findOneOrFail(options)
        : mockAssociation,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  describe("create", () => {
    it("creates a Create-action request without a target", async () => {
      const dto = {
        type: RequestType.SERVICE,
        action: RequestAction.CREATE,
        payload: { name: "Papelaria Nova" } as any,
      };
      const created = {
        type: dto.type,
        action: dto.action,
        payload: dto.payload,
        requestedBy: mockUser,
      };
      mockRequestRepository.create.mockReturnValue(created);
      mockRequestRepository.save.mockImplementation(async (r) => r);

      const result = await service.create(dto as any, mockUser, "3");

      expect(mockRequestRegistry.validateCreatePayload).toHaveBeenCalledWith(
        dto.type,
        dto.payload,
      );
      expect(mockRequestRepository.create).toHaveBeenCalledWith({
        type: dto.type,
        action: dto.action,
        payload: dto.payload,
        requestedBy: mockUser,
      });
      expect(mockRequestRegistry.findTarget).not.toHaveBeenCalled();
      expect(mockRequestRegistry.lockTarget).not.toHaveBeenCalled();
      expect(mockManager.findOneOrFail).toHaveBeenCalledWith(Association, {
        where: { id: "3" },
        lock: { mode: "pessimistic_read" },
      });
      expect(result.targetAssociation).toEqual(mockAssociation);
      expect(mockRequestRepository.save).toHaveBeenCalledWith(result);
    });

    it("ignores a targetId sent alongside a Create action", async () => {
      const dto = {
        type: RequestType.SERVICE,
        action: RequestAction.CREATE,
        targetId: "5",
        payload: { name: "Papelaria Nova" } as any,
      };
      mockRequestRepository.create.mockReturnValue({});
      mockRequestRepository.save.mockImplementation(async (r) => r);

      const result = await service.create(dto as any, mockUser, "3");

      expect(mockRequestRegistry.findTarget).not.toHaveBeenCalled();
      expect(result.targetService).toBeUndefined();
      expect(result.targetEvent).toBeUndefined();
    });

    it("validates the target exists via the registry for an Update Existing Service request", async () => {
      const dto = {
        type: RequestType.SERVICE,
        action: RequestAction.UPDATE_EXISTING,
        targetId: "5",
        payload: { name: "Papelaria Editada" } as any,
      };
      const mockTargetService = {
        id: "5",
        name: "Papelaria Antiga",
        createdBy: mockAssociation,
      };
      mockRequestRepository.create.mockReturnValue({});
      mockRequestRegistry.findTarget.mockResolvedValue(mockTargetService);
      mockRequestRepository.save.mockImplementation(async (r) => r);

      const result = await service.create(dto as any, mockUser, "3");

      expect(mockRequestRegistry.validateUpdatePayload).toHaveBeenCalledWith(
        RequestType.SERVICE,
        dto.payload,
      );
      expect(mockRequestRegistry.validateCreatePayload).not.toHaveBeenCalled();
      expect(mockRequestRegistry.findTarget).toHaveBeenCalledWith(
        RequestType.SERVICE,
        "5",
      );
      expect(result.targetService).toEqual(mockTargetService);
    });

    it("validates the target exists via the registry for an Update Existing Event request", async () => {
      const dto = {
        type: RequestType.EVENT,
        action: RequestAction.UPDATE_EXISTING,
        targetId: "7",
        payload: { name: "FEUP Week" } as any,
      };
      const mockTargetEvent = {
        id: "7",
        name: "FEUP Week Antigo",
        createdBy: mockAssociation,
      };
      mockRequestRepository.create.mockReturnValue({});
      mockRequestRegistry.findTarget.mockResolvedValue(mockTargetEvent);
      mockRequestRepository.save.mockImplementation(async (r) => r);

      const result = await service.create(dto as any, mockUser, "3");

      expect(mockRequestRegistry.validateUpdatePayload).toHaveBeenCalledWith(
        RequestType.EVENT,
        dto.payload,
      );
      expect(mockRequestRegistry.validateCreatePayload).not.toHaveBeenCalled();
      expect(mockRequestRegistry.findTarget).toHaveBeenCalledWith(
        RequestType.EVENT,
        "7",
      );
      expect(result.targetEvent).toEqual(mockTargetEvent);
      expect(mockRequestRegistry.lockTarget).toHaveBeenCalledWith(
        mockManager,
        RequestType.EVENT,
        "7",
        "pessimistic_read",
      );
    });

    it("validates the target exists via the registry for a Delete Existing request", async () => {
      const dto = {
        type: RequestType.SERVICE,
        action: RequestAction.DELETE_EXISTING,
        targetId: "5",
      };
      const mockTargetService = {
        id: "5",
        name: "Papelaria Antiga",
        createdBy: mockAssociation,
      };
      mockRequestRepository.create.mockReturnValue({});
      mockRequestRegistry.findTarget.mockResolvedValue(mockTargetService);
      mockRequestRepository.save.mockImplementation(async (r) => r);

      const result = await service.create(dto as any, mockUser, "3");

      expect(mockRequestRegistry.findTarget).toHaveBeenCalledWith(
        RequestType.SERVICE,
        "5",
      );
      expect(result.targetService).toEqual(mockTargetService);
    });

    it("throws ForbiddenException when target belongs to another association", async () => {
      const dto = {
        type: RequestType.SERVICE,
        action: RequestAction.UPDATE_EXISTING,
        targetId: "5",
        payload: { name: "Papelaria Editada" } as any,
      };
      const foreignTarget = {
        id: "5",
        name: "Papelaria Outra",
        createdBy: { id: "999" },
      };
      mockRequestRepository.create.mockReturnValue({});
      mockRequestRegistry.findTarget.mockResolvedValue(foreignTarget);

      await expect(service.create(dto as any, mockUser, "3")).rejects.toThrow(
        ForbiddenException,
      );
    });

    it("throws BadRequestException when targetId is missing for update or delete requests", async () => {
      const dto = {
        type: RequestType.SERVICE,
        action: RequestAction.UPDATE_EXISTING,
        payload: { name: "Papelaria Editada" } as any,
      };

      await expect(service.create(dto as any, mockUser, "3")).rejects.toThrow(
        BadRequestException,
      );
    });

    it("skips payload validation and stores a null payload for a Delete Existing request", async () => {
      const dto = {
        type: RequestType.SERVICE,
        action: RequestAction.DELETE_EXISTING,
        targetId: "5",
      };
      mockRequestRepository.create.mockReturnValue({});
      mockRequestRegistry.findTarget.mockResolvedValue({
        id: "5",
        createdBy: mockAssociation,
      });
      mockRequestRepository.save.mockImplementation(async (r) => r);

      await service.create(dto as any, mockUser, "3");

      expect(mockRequestRegistry.validateCreatePayload).not.toHaveBeenCalled();
      expect(mockRequestRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ payload: null }),
      );
    });

    it("throws when the payload fails registry validation", async () => {
      const dto = {
        type: RequestType.SERVICE,
        action: RequestAction.CREATE,
        payload: { name: "" } as any,
      };
      mockRequestRegistry.validateCreatePayload.mockRejectedValueOnce(
        new BadRequestException("Invalid payload."),
      );

      await expect(service.create(dto as any, mockUser, "3")).rejects.toThrow(
        BadRequestException,
      );
      expect(mockRequestRepository.save).not.toHaveBeenCalled();
    });
  });

  describe("update", () => {
    it("merges the payload into a pending Service request", async () => {
      mockRequestRepository.findOneOrFail.mockResolvedValue({
        ...mockRequest,
      });
      mockRequestRepository.merge.mockImplementation((r, patch) =>
        Object.assign(r, patch),
      );
      mockRequestRepository.save.mockImplementation(async (r) => r);

      const dto = { payload: { name: "Papelaria Nova" } as any };
      const result = await service.update("req-1", dto, mockAssociation.id);

      expect(mockRequestRegistry.validateUpdatePayload).toHaveBeenCalledWith(
        mockRequest.type,
        dto.payload,
      );
      expect(mockRequestRepository.merge).toHaveBeenCalledWith(
        expect.objectContaining({ id: "req-1" }),
        { payload: { ...mockRequest.payload, ...dto.payload } },
      );
      expect(result.payload).toEqual({
        ...mockRequest.payload,
        ...dto.payload,
      });
    });

    it("merges the payload into a pending Event request", async () => {
      const eventRequest: Request = { ...mockRequest, type: RequestType.EVENT };
      mockRequestRepository.findOneOrFail.mockResolvedValue(eventRequest);
      mockRequestRepository.merge.mockImplementation((r, patch) =>
        Object.assign(r, patch),
      );
      mockRequestRepository.save.mockImplementation(async (r) => r);

      const dto = { payload: { name: "FEUP Week" } as any };
      const result = await service.update("req-1", dto, mockAssociation.id);

      expect(mockRequestRegistry.validateUpdatePayload).toHaveBeenCalledWith(
        eventRequest.type,
        dto.payload,
      );
      expect(result.payload).toEqual({
        ...eventRequest.payload,
        ...dto.payload,
      });
    });

    it("throws ForbiddenException when the request belongs to another association", async () => {
      mockRequestRepository.findOneOrFail.mockResolvedValue({
        ...mockRequest,
      });

      await expect(
        service.update("req-1", { payload: {} }, mockOtherAssociation.id),
      ).rejects.toThrow(ForbiddenException);
      expect(mockRequestRepository.save).not.toHaveBeenCalled();
    });

    it("throws BadRequestException when the request is not pending", async () => {
      mockRequestRepository.findOneOrFail.mockResolvedValue({
        ...mockRequest,
        status: RequestStatus.APPROVED,
      });

      await expect(
        service.update("req-1", { payload: {} }, mockAssociation.id),
      ).rejects.toThrow(BadRequestException);
    });

    it("throws BadRequestException when the request is a Delete Existing action", async () => {
      mockRequestRepository.findOneOrFail.mockResolvedValue({
        ...mockRequest,
        action: RequestAction.DELETE_EXISTING,
        payload: null,
      });

      await expect(
        service.update("req-1", { payload: {} }, mockAssociation.id),
      ).rejects.toThrow(BadRequestException);
      expect(mockRequestRegistry.validateUpdatePayload).not.toHaveBeenCalled();
      expect(mockRequestRepository.save).not.toHaveBeenCalled();
    });

    it("throws when the payload fails registry validation", async () => {
      mockRequestRepository.findOneOrFail.mockResolvedValue({
        ...mockRequest,
      });
      mockRequestRegistry.validateUpdatePayload.mockRejectedValueOnce(
        new BadRequestException("Invalid payload."),
      );

      await expect(
        service.update("req-1", { payload: {} }, mockAssociation.id),
      ).rejects.toThrow(BadRequestException);
      expect(mockRequestRepository.save).not.toHaveBeenCalled();
    });
  });

  describe("remove", () => {
    it("deletes the request when it belongs to the active association", async () => {
      mockRequestRepository.findOneOrFail.mockResolvedValue({
        ...mockRequest,
      });
      mockRequestRepository.delete.mockResolvedValue({ affected: 1 });

      const result = await service.remove(
        "req-1",
        mockUser,
        mockAssociation.id,
      );

      expect(mockRequestRepository.findOneOrFail).toHaveBeenCalledWith({
        where: { id: "req-1" },
        relations: { targetAssociation: true },
      });
      expect(mockRequestRepository.delete).toHaveBeenCalledWith({
        id: "req-1",
        status: RequestStatus.PENDING,
      });
      expect(result.id).toEqual(mockRequest.id);
    });

    it("throws BadRequestException when the request stops being pending before the delete", async () => {
      mockRequestRepository.findOneOrFail.mockResolvedValue({
        ...mockRequest,
      });
      mockRequestRepository.delete.mockResolvedValue({ affected: 0 });

      await expect(
        service.remove("req-1", mockUser, mockAssociation.id),
      ).rejects.toThrow(BadRequestException);
      expect(mockRequestRepository.delete).toHaveBeenCalledWith({
        id: "req-1",
        status: RequestStatus.PENDING,
      });
    });

    it("lets admins without an association delete only requests whose association was deleted", async () => {
      const admin = { ...mockUser, isAdmin: true };
      mockRequestRepository.findOneOrFail.mockResolvedValueOnce({
        ...mockRequest,
      });
      await expect(service.remove("req-1", admin)).rejects.toThrow(
        ForbiddenException,
      );
      expect(mockRequestRepository.delete).not.toHaveBeenCalled();

      mockRequestRepository.findOneOrFail.mockResolvedValueOnce({
        ...mockRequest,
        targetAssociation: null,
      });
      await service.remove("req-1", admin);
      expect(mockRequestRepository.delete).toHaveBeenCalledWith("req-1");
    });

    it("throws ForbiddenException when the request belongs to another association", async () => {
      mockRequestRepository.findOneOrFail.mockResolvedValue({
        ...mockRequest,
      });

      await expect(
        service.remove("req-1", mockUser, mockOtherAssociation.id),
      ).rejects.toThrow(ForbiddenException);
      expect(mockRequestRepository.delete).not.toHaveBeenCalled();
    });

    it("throws BadRequestException when a non-admin deletes a reviewed request", async () => {
      mockRequestRepository.findOneOrFail.mockResolvedValue({
        ...mockRequest,
        status: RequestStatus.APPROVED,
      });

      await expect(
        service.remove("req-1", mockUser, mockAssociation.id),
      ).rejects.toThrow(BadRequestException);
      expect(mockRequestRepository.delete).not.toHaveBeenCalled();
    });

    it("allows an admin to delete a reviewed request", async () => {
      mockRequestRepository.findOneOrFail.mockResolvedValue({
        ...mockRequest,
        status: RequestStatus.APPROVED,
      });
      mockRequestRepository.delete.mockResolvedValue(undefined);

      const result = await service.remove(
        "req-1",
        { ...mockUser, isAdmin: true },
        mockAssociation.id,
      );

      expect(mockRequestRepository.delete).toHaveBeenCalledWith("req-1");
      expect(result.id).toEqual(mockRequest.id);
    });
  });

  describe("findOne", () => {
    it("returns the request when it belongs to the active association", async () => {
      mockRequestRepository.findOneOrFail.mockResolvedValue({
        ...mockRequest,
      });

      const result = await service.findOne(
        "req-1",
        mockUser,
        mockAssociation.id,
      );

      expect(mockRequestRepository.findOneOrFail).toHaveBeenCalledWith({
        where: { id: "req-1" },
        relations: {
          requestedBy: true,
          targetAssociation: true,
          targetEvent: {
            faculty: true,
            courses: true,
          },
          targetService: {
            schedule: true,
            faculty: true,
            course: true,
          },
          targetProduct: true,
        },
      });
      expect(result.id).toEqual(mockRequest.id);
    });

    it("returns the request for admin users even when activeAssociationId is not provided", async () => {
      mockRequestRepository.findOneOrFail.mockResolvedValue({
        ...mockRequest,
      });

      const adminUser: User = { ...mockUser, isAdmin: true };
      const result = await service.findOne("req-1", adminUser, undefined);

      expect(result.id).toEqual(mockRequest.id);
    });

    it("throws ForbiddenException when the request belongs to another association for non-admins", async () => {
      mockRequestRepository.findOneOrFail.mockResolvedValue({
        ...mockRequest,
      });

      await expect(
        service.findOne("req-1", mockUser, mockOtherAssociation.id),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  it("forbids access to requests whose association was deleted", async () => {
    mockRequestRepository.findOneOrFail.mockResolvedValue({
      ...mockRequest,
      targetAssociation: null,
    });

    await expect(service.findOne("req-1", mockUser, "1")).rejects.toThrow(
      ForbiddenException,
    );
    await expect(service.update("req-1", {} as any, "1")).rejects.toThrow(
      ForbiddenException,
    );
    await expect(service.remove("req-1", mockUser, "1")).rejects.toThrow(
      ForbiddenException,
    );
  });

  describe("approve", () => {
    it("approves a Create action for a Service", async () => {
      mockRequestRepository.findOneOrFail.mockResolvedValue({
        ...mockRequest,
      });

      const createdService = { id: "1", name: " Papelaria D. Beatriz" };
      mockServiceHandler.createFromRequest.mockResolvedValue(createdService);

      mockRequestRepository.save.mockResolvedValue({
        ...mockRequest,
        status: RequestStatus.APPROVED,
        reviewedAt: new Date(),
      });

      const result = await service.approve("req-1");

      expect(mockRequestRepository.findOneOrFail).toHaveBeenCalledWith({
        where: { id: "req-1" },
        relations: {
          targetAssociation: true,
          targetEvent: true,
          targetService: true,
          targetProduct: true,
        },
      });

      expect(mockServiceHandler.createFromRequest).toHaveBeenCalledWith(
        mockRequest.payload,
        mockAssociation.id,
        mockManager,
      );

      expect(mockServiceHandler.updateFromRequest).not.toHaveBeenCalled();
      expect(mockServiceHandler.removeFromRequest).not.toHaveBeenCalled();
      expect(mockEventHandler.createFromRequest).not.toHaveBeenCalled();

      expect(mockRequestRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ status: RequestStatus.APPROVED }),
      );

      expect(result).toEqual(createdService);
    });

    it("approves a Create action for an Event", async () => {
      const eventRequest: Request = {
        ...mockRequest,
        type: RequestType.EVENT,
        payload: { name: "FEUP Week", year: 2025, facultyId: "1" } as any,
      };
      mockRequestRepository.findOneOrFail.mockResolvedValue(eventRequest);

      const createdEvent = { id: "1", name: "FEUP Week" };
      mockEventHandler.createFromRequest.mockResolvedValue(createdEvent);
      mockRequestRepository.save.mockResolvedValue({
        ...eventRequest,
        status: RequestStatus.APPROVED,
      });

      const result = await service.approve("req-1");

      expect(mockEventHandler.createFromRequest).toHaveBeenCalledWith(
        eventRequest.payload,
        mockAssociation.id,
        mockManager,
      );
      expect(mockServiceHandler.createFromRequest).not.toHaveBeenCalled();
      expect(result).toEqual(createdEvent);
    });

    it("approves an Update Existing action for a Service", async () => {
      const mockTargetService = { id: "5", name: "Papelaria Antiga" };
      const editRequest: Request = {
        ...mockRequest,
        action: RequestAction.UPDATE_EXISTING,
        targetService: mockTargetService as any,
      };
      mockRequestRepository.findOneOrFail.mockResolvedValue(editRequest);

      const updatedService = { id: "5", name: "Papelaria D. Beatriz" };
      mockServiceHandler.updateFromRequest.mockResolvedValue(updatedService);
      mockRequestRepository.save.mockResolvedValue({
        ...editRequest,
        status: RequestStatus.APPROVED,
      });

      const result = await service.approve("req-1");

      expect(mockServiceHandler.updateFromRequest).toHaveBeenCalledWith(
        "5",
        editRequest.payload,
        mockManager,
      );
      expect(mockServiceHandler.createFromRequest).not.toHaveBeenCalled();
      expect(mockServiceHandler.removeFromRequest).not.toHaveBeenCalled();
      expect(result).toEqual(updatedService);
    });

    it("approves an Update Existing action for an Event", async () => {
      const mockTargetEvent = { id: "7", name: "FEUP Week Antigo" };
      const editRequest: Request = {
        ...mockRequest,
        type: RequestType.EVENT,
        action: RequestAction.UPDATE_EXISTING,
        targetEvent: mockTargetEvent as any,
      };
      mockRequestRepository.findOneOrFail.mockResolvedValue(editRequest);

      const updatedEvent = { id: "7", name: "FEUP Week Novo" };
      mockEventHandler.updateFromRequest.mockResolvedValue(updatedEvent);
      mockRequestRepository.save.mockResolvedValue({
        ...editRequest,
        status: RequestStatus.APPROVED,
      });

      const result = await service.approve("req-1");

      expect(mockEventHandler.updateFromRequest).toHaveBeenCalledWith(
        "7",
        editRequest.payload,
        mockManager,
      );
      expect(mockEventHandler.createFromRequest).not.toHaveBeenCalled();
      expect(result).toEqual(updatedEvent);
    });

    it("approves a Delete Existing action for a Service", async () => {
      const mockTargetService = { id: "5", name: "Papelaria Antiga" };
      const deleteRequest: Request = {
        ...mockRequest,
        action: RequestAction.DELETE_EXISTING,
        payload: null,
        targetService: mockTargetService as any,
      };
      mockRequestRepository.findOneOrFail.mockResolvedValue(deleteRequest);

      const removedService = { id: "5", name: "Papelaria D. Beatriz" };
      mockServiceHandler.removeFromRequest.mockResolvedValue(removedService);
      mockRequestRepository.save.mockResolvedValue({
        ...deleteRequest,
        status: RequestStatus.APPROVED,
      });

      const result = await service.approve("req-1");

      expect(mockServiceHandler.removeFromRequest).toHaveBeenCalledWith(
        "5",
        mockManager,
      );
      expect(mockServiceHandler.createFromRequest).not.toHaveBeenCalled();
      expect(mockServiceHandler.updateFromRequest).not.toHaveBeenCalled();
      expect(result).toEqual(removedService);
    });

    it("approves a Delete Existing action for an Event", async () => {
      const mockTargetEvent = { id: "7", name: "FEUP Week Antigo" };
      const deleteRequest: Request = {
        ...mockRequest,
        type: RequestType.EVENT,
        action: RequestAction.DELETE_EXISTING,
        payload: null,
        targetEvent: mockTargetEvent as any,
      };
      mockRequestRepository.findOneOrFail.mockResolvedValue(deleteRequest);

      const removedEvent = { id: "7", name: "FEUP Week Antigo" };
      mockEventHandler.removeFromRequest.mockResolvedValue(removedEvent);
      mockRequestRepository.save.mockResolvedValue({
        ...deleteRequest,
        status: RequestStatus.APPROVED,
      });

      const result = await service.approve("req-1");

      expect(mockEventHandler.removeFromRequest).toHaveBeenCalledWith(
        "7",
        mockManager,
      );
      expect(result).toEqual(removedEvent);
    });

    it.each([
      ["approve", () => service.approve("req-1")],
      ["update", () => service.update("req-1", { payload: {} }, "3")],
      ["reject", () => service.reject("req-1", { rejectionReason: "No." })],
    ])("does not recreate a request deleted during %s", async (_name, act) => {
      mockRequestRepository.findOneOrFail.mockResolvedValue({ ...mockRequest });
      mockManager.findOneOrFail.mockImplementation(async (entity) => {
        if (entity === Request) throw new Error("Not found");
        return mockAssociation;
      });

      await expect(act()).rejects.toThrow("Not found");
      expect(mockServiceHandler.createFromRequest).not.toHaveBeenCalled();
      expect(mockRequestRepository.save).not.toHaveBeenCalled();
    });

    it("throws ConflictException when a Create request's association was deleted", async () => {
      mockRequestRepository.findOneOrFail.mockResolvedValue({
        ...mockRequest,
        targetAssociation: null,
      });

      await expect(service.approve("req-1")).rejects.toThrow(ConflictException);
      expect(mockServiceHandler.createFromRequest).not.toHaveBeenCalled();
      expect(mockRequestRepository.save).not.toHaveBeenCalled();
    });

    it("throws ConflictException when an Update Existing request is missing its target", async () => {
      mockRequestRepository.findOneOrFail.mockResolvedValue({
        ...mockRequest,
        action: RequestAction.UPDATE_EXISTING,
        targetService: null,
        targetEvent: null,
      });

      await expect(service.approve("req-1")).rejects.toThrow(ConflictException);
      expect(mockServiceHandler.updateFromRequest).not.toHaveBeenCalled();
      expect(mockRequestRepository.save).not.toHaveBeenCalled();
    });

    it("throws ConflictException when a Delete Existing request is missing its target", async () => {
      mockRequestRepository.findOneOrFail.mockResolvedValue({
        ...mockRequest,
        action: RequestAction.DELETE_EXISTING,
        payload: null,
        targetService: null,
        targetEvent: null,
      });

      await expect(service.approve("req-1")).rejects.toThrow(ConflictException);
      expect(mockServiceHandler.removeFromRequest).not.toHaveBeenCalled();
      expect(mockRequestRepository.save).not.toHaveBeenCalled();
    });

    it("throws InternalServerErrorException when an Update Existing request has a null payload", async () => {
      mockRequestRepository.findOneOrFail.mockResolvedValue({
        ...mockRequest,
        action: RequestAction.UPDATE_EXISTING,
        payload: null,
        targetService: { id: "5" } as any,
      });

      await expect(service.approve("req-1")).rejects.toThrow(
        InternalServerErrorException,
      );
      expect(mockServiceHandler.updateFromRequest).not.toHaveBeenCalled();
      expect(mockRequestRepository.save).not.toHaveBeenCalled();
    });

    it("should throw BadRequestException when the request is not pending", async () => {
      mockRequestRepository.findOneOrFail.mockResolvedValue({
        ...mockRequest,
        status: RequestStatus.APPROVED,
      });

      await expect(service.approve("req-1")).rejects.toThrow(
        BadRequestException,
      );
      expect(mockServiceHandler.createFromRequest).not.toHaveBeenCalled();
      expect(mockRequestRepository.save).not.toHaveBeenCalled();
    });

    it("throws InternalServerErrorException for an unrecognized request type", async () => {
      mockRequestRepository.findOneOrFail.mockResolvedValue({
        ...mockRequest,
        type: "Unknown" as any,
      });

      await expect(service.approve("req-1")).rejects.toThrow(
        InternalServerErrorException,
      );
    });

    it("throws InternalServerErrorException for an unrecognized request action", async () => {
      mockRequestRepository.findOneOrFail.mockResolvedValue({
        ...mockRequest,
        action: "Unknown" as any,
      });

      await expect(service.approve("req-1")).rejects.toThrow(
        InternalServerErrorException,
      );
      expect(mockServiceHandler.createFromRequest).not.toHaveBeenCalled();
      expect(mockRequestRepository.save).not.toHaveBeenCalled();
    });
  });

  describe("reject", () => {
    it("rejects a pending request with the given reason", async () => {
      mockRequestRepository.findOneOrFail.mockResolvedValue({
        ...mockRequest,
      });
      mockRequestRepository.save.mockImplementation(async (r) => r);

      const dto = { rejectionReason: "Missing required documents." };
      const result = await service.reject("req-1", dto);

      expect(mockRequestRepository.findOneOrFail).toHaveBeenCalledWith({
        where: { id: "req-1" },
        lock: { mode: "pessimistic_write" },
      });
      expect(result.status).toEqual(RequestStatus.REJECTED);
      expect(result.rejectionReason).toEqual(dto.rejectionReason);
      expect(mockRequestRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          status: RequestStatus.REJECTED,
          rejectionReason: dto.rejectionReason,
        }),
      );
    });

    it("throws BadRequestException when the reason is only whitespace", async () => {
      await expect(
        service.reject("req-1", { rejectionReason: "   " }),
      ).rejects.toThrow(BadRequestException);
      expect(mockRequestRepository.findOneOrFail).not.toHaveBeenCalled();
    });

    it("throws BadRequestException when the request is not pending", async () => {
      mockRequestRepository.findOneOrFail.mockResolvedValue({
        ...mockRequest,
        status: RequestStatus.APPROVED,
      });

      await expect(
        service.reject("req-1", { rejectionReason: "Not valid." }),
      ).rejects.toThrow(BadRequestException);
      expect(mockRequestRepository.save).not.toHaveBeenCalled();
    });
  });

  describe("findAll", () => {
    // Header parsing and association-membership checks now live entirely in
    // ActiveAssociationGuard (see active-association.guard.spec.ts) — by the
    // time this method runs, activeAssociationId is already a valid string
    // or undefined. This describe block only covers query construction.

    it("without an activeAssociationId or filters returns everything", async () => {
      mockRequestRepository.findAndCount.mockResolvedValue([[mockRequest], 1]);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.data).toEqual([mockRequest]);
      expect(result.meta.totalItems).toBe(1);
      expect(result.meta.totalPages).toBe(1);
      expect(mockRequestRepository.findAndCount).toHaveBeenCalledWith({
        relations,
        where: {},
        skip: 0,
        take: 10,
        order: { id: "ASC" },
      });
    });

    it("a status filter narrows the where clause", async () => {
      mockRequestRepository.findAndCount.mockResolvedValue([[mockRequest], 1]);

      await service.findAll({
        status: RequestStatus.PENDING,
        page: 1,
        limit: 10,
      });

      expect(mockRequestRepository.findAndCount).toHaveBeenCalledWith({
        relations,
        where: { status: RequestStatus.PENDING },
        skip: 0,
        take: 10,
        order: { id: "ASC" },
      });
    });

    it("scopes results to the given activeAssociationId", async () => {
      mockRequestRepository.findAndCount.mockResolvedValue([[mockRequest], 1]);

      await service.findAll(
        { type: RequestType.EVENT, page: 1, limit: 10 },
        "3",
      );

      expect(mockRequestRepository.findAndCount).toHaveBeenCalledWith({
        where: {
          targetAssociation: { id: "3" },
          type: RequestType.EVENT,
        },
        relations,
        skip: 0,
        take: 10,
        order: { id: "ASC" },
      });
    });

    it("combines an activeAssociationId with the other filters", async () => {
      mockRequestRepository.findAndCount.mockResolvedValue([[mockRequest], 1]);

      const result = await service.findAll(
        {
          status: RequestStatus.PENDING,
          requestedBy: mockUser.id,
          page: 1,
          limit: 10,
        },
        mockAssociation.id,
      );

      expect(result.data).toEqual([mockRequest]);
      expect(result.meta.totalItems).toBe(1);
      expect(result.meta.totalPages).toBe(1);
      expect(mockRequestRepository.findAndCount).toHaveBeenCalledWith({
        where: {
          targetAssociation: { id: mockAssociation.id },
          status: RequestStatus.PENDING,
          requestedBy: { id: mockUser.id },
        },
        relations,
        skip: 0,
        take: 10,
        order: { id: "ASC" },
      });
    });

    it("should filter by targetAssociationId and action when activeAssociationId is not provided", async () => {
      mockRequestRepository.findAndCount.mockResolvedValue([[mockRequest], 1]);

      const result = await service.findAll({
        targetAssociationId: "target-assoc-id",
        action: RequestAction.CREATE,
        page: 1,
        limit: 10,
      });

      expect(result.data).toEqual([mockRequest]);
      expect(mockRequestRepository.findAndCount).toHaveBeenCalledWith({
        where: {
          targetAssociation: { id: "target-assoc-id" },
          action: RequestAction.CREATE,
        },
        relations,
        skip: 0,
        take: 10,
        order: { id: "ASC" },
      });
    });

    it("orders by the requested sortBy field before the id tiebreaker", async () => {
      mockRequestRepository.findAndCount.mockResolvedValue([[mockRequest], 1]);

      await service.findAll({
        sortBy: "createdAt",
        sortOrder: "DESC",
        page: 1,
        limit: 10,
      });

      const { order } = mockRequestRepository.findAndCount.mock.calls[0][0];
      expect(order).toEqual({ createdAt: "DESC", id: "ASC" });
      // Key order matters: TypeORM builds ORDER BY in object-key insertion
      // order, so the requested field must come before the id tiebreaker.
      expect(Object.keys(order)).toEqual(["createdAt", "id"]);
    });

    it("defaults sortOrder to ASC when only sortBy is provided", async () => {
      mockRequestRepository.findAndCount.mockResolvedValue([[mockRequest], 1]);

      await service.findAll({ sortBy: "createdAt", page: 1, limit: 10 });

      expect(mockRequestRepository.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({ order: { createdAt: "ASC", id: "ASC" } }),
      );
    });
  });
});
