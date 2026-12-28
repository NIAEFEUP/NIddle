import { ApiExtraModels, ApiProperty, getSchemaPath } from "@nestjs/swagger";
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
}

export enum RequestAction {
  CREATE = "Create",
  UPDATE_EXISTING = "Update Existing",
  DELETE_EXISTING = "Delete Existing",
}

@Entity()
@ApiExtraModels(CreateServiceDto, CreateEventDto)
export class Request {
  @ApiProperty({ type: String, format: "uuid" })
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

  @ApiProperty({
    nullable: true,
    oneOf: [
      { $ref: getSchemaPath(CreateServiceDto) },
      { $ref: getSchemaPath(CreateEventDto) },
    ],
  })

  @Column({
    type: "simple-json",
    nullable: true,
  })
  payload: CreateServiceDto | CreateEventDto | null;

  @ManyToOne(() => Event, { nullable: true, onDelete: "CASCADE" })
  targetEvent: Event | null;

  @ManyToOne(() => Service, { nullable: true, onDelete: "CASCADE" })
  targetService: Service | null;

  @ManyToOne(
    () => Association,
    (association) => association.requests,
    { nullable: false, onDelete: "CASCADE" },
  )
  targetAssociation: Association;
}
