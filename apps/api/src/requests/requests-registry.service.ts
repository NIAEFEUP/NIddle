import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Type,
} from "@nestjs/common";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { EntityManager } from "typeorm";
import { lockActive } from "@/common/utils/soft-delete.utils";
import { CreateEventDto } from "@/events/dto/create-event.dto";
import { UpdateEventDto } from "@/events/dto/update-event.dto";
import { Event } from "@/events/entities/event.entity";
import { EventsService } from "@/events/events.service";
import { CreateProductDto } from "@/products/dto/create-product.dto";
import { UpdateProductDto } from "@/products/dto/update-product.dto";
import { Product } from "@/products/entities/product.entity";
import { ProductsService } from "@/products/products.service";
import { CreateServiceDto } from "@/services/dto/create-service.dto";
import { UpdateServiceDto } from "@/services/dto/update-service.dto";
import { Service } from "@/services/entity/service.entity";
import { ServicesService } from "@/services/services.service";
import { Request, RequestType } from "./entities/request.entity";
import { Requestable } from "./interfaces/requestable.interface";

export interface RequestRegistration<
  TEntity = unknown,
  TCreateDto extends object = object,
  TUpdateDto extends object = object,
> {
  handler: Requestable;
  entity: Type<Event | Service | Product>;
  findTarget: (id: string) => Promise<TEntity>;
  targetKey: keyof Request;
  createDto: Type<TCreateDto>;
  updateDto: Type<TUpdateDto>;
}

@Injectable()
export class RequestRegistry {
  private readonly registry = new Map<RequestType, RequestRegistration>();

  constructor(
    eventsService: EventsService,
    servicesService: ServicesService,
    productsService: ProductsService,
  ) {
    this.register(RequestType.EVENT, {
      handler: eventsService,
      entity: Event,
      findTarget: (id) => eventsService.findOne(id),
      targetKey: "targetEvent",
      createDto: CreateEventDto,
      updateDto: UpdateEventDto,
    });

    this.register(RequestType.SERVICE, {
      handler: servicesService,
      entity: Service,
      findTarget: (id) => servicesService.findOne(id),
      targetKey: "targetService",
      createDto: CreateServiceDto,
      updateDto: UpdateServiceDto,
    });

    this.register(RequestType.PRODUCT, {
      handler: productsService,
      entity: Product,
      findTarget: (id) => productsService.findOne(id),
      targetKey: "targetProduct",
      createDto: CreateProductDto,
      updateDto: UpdateProductDto,
    });
  }

  private register<TEntity, TCreate extends object, TUpdate extends object>(
    type: RequestType,
    config: RequestRegistration<TEntity, TCreate, TUpdate>,
  ): void {
    this.registry.set(type, config as RequestRegistration);
  }

  private getEntry(type: RequestType): RequestRegistration {
    const entry = this.registry.get(type);

    if (!entry) {
      throw new InternalServerErrorException(
        `No handler registered for request type: ${type}`,
      );
    }

    return entry;
  }

  get(type: RequestType): Requestable {
    return this.getEntry(type).handler;
  }

  async findTarget<T = any>(type: RequestType, id: string): Promise<T> {
    return this.getEntry(type).findTarget(id) as Promise<T>;
  }

  /** Fails if the target was deleted and blocks its deletion until the transaction ends. */
  async lockTarget(
    manager: EntityManager,
    type: RequestType,
    id: string,
    mode: "pessimistic_read" | "pessimistic_write",
  ): Promise<void> {
    await lockActive<Event | Service | Product>(
      manager,
      this.getEntry(type).entity,
      id,
      mode,
    );
  }

  attachTarget(request: Request, type: RequestType, target: any): void {
    const entry = this.registry.get(type);

    if (entry) {
      (request as any)[entry.targetKey] = target;
    }
  }

  getTargetId(request: Request, type: RequestType): string | undefined {
    const entry = this.registry.get(type);

    if (!entry) {
      return undefined;
    }

    const target = (request as any)[entry.targetKey];
    return target?.id;
  }

  detachTarget(request: Request): void {
    for (const entry of this.registry.values()) {
      (request as any)[entry.targetKey] = null;
    }
  }

  async validateCreatePayload<T = any>(
    type: RequestType,
    payload: unknown,
  ): Promise<T> {
    const entry = this.getEntry(type);
    return this.runValidation(entry.createDto, payload) as Promise<T>;
  }

  async validateUpdatePayload<T = any>(
    type: RequestType,
    payload: unknown,
  ): Promise<T> {
    const entry = this.getEntry(type);
    return this.runValidation(entry.updateDto, payload) as Promise<T>;
  }

  private async runValidation<T extends object>(
    payloadType: Type<T>,
    payload: unknown,
  ): Promise<T> {
    const instance = plainToInstance(payloadType, payload);
    const errors = await validate(instance);

    if (errors.length > 0) {
      throw new BadRequestException(errors);
    }

    return instance;
  }
}
