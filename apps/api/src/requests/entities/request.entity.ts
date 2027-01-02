import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { Association } from "@/associations/entities/association.entity";
import { CreateEventDto } from "@/events/dto/create-event.dto";
import { Event } from "@/events/entities/event.entity";
import { CreateProductDto } from "@/products/dto/create-product.dto";
import { Product } from "@/products/entities/product.entity";
import { CreateServiceDto } from "@/services/dto/create-service.dto";
import { Service } from "@/services/entity/service.entity";
import { User } from "@/users/entities/user.entity";

export enum RequestStatus {
  PENDING = "Pending",
  APPROVED = "Approved",
  REJECTED = "Rejected",
}

export enum RequestType {
  SERVICE = "Service",
  EVENT = "Event",
  PRODUCT = "Product",
}

export enum RequestAction {
  CREATE = "Create",
  UPDATE_EXISTING = "Update Existing",
  DELETE_EXISTING = "Delete Existing",
}

@Entity()
export class Request {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({
    type: "simple-enum",
    enum: RequestAction,
  })
  action: RequestAction;

  @Column({
    type: "simple-enum",
    enum: RequestType,
  })
  type: RequestType;

  @Column({
    type: "simple-enum",
    enum: RequestStatus,
    default: RequestStatus.PENDING,
  })
  status: RequestStatus;

  @ManyToOne(
    () => User,
    (user) => user.requests,
    { nullable: true, onDelete: "SET NULL" },
  )
  requestedBy: User | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({
    type: Date,
    nullable: true,
  })
  reviewedAt: Date | null;

  @Column({
    type: "varchar",
    nullable: true,
  })
  rejectionReason: string | null;

  @Column({
    type: "simple-json",
    nullable: true,
  })
  payload: CreateServiceDto | CreateEventDto | CreateProductDto | null;

  @ManyToOne(() => Event, { nullable: true, onDelete: "CASCADE" })
  targetEvent: Event | null;

  @ManyToOne(() => Service, { nullable: true, onDelete: "CASCADE" })
  targetService: Service | null;

  @ManyToOne(() => Product, { nullable: true, onDelete: "CASCADE" })
  targetProduct: Product | null;

  @ManyToOne(
    () => Association,
    (association) => association.requests,
    { nullable: false, onDelete: "CASCADE" },
  )
  /** Loads as null when the association was soft-deleted. */
  targetAssociation: Association | null;
}
