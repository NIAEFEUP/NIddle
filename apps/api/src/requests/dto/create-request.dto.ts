import { ApiExtraModels, ApiProperty, getSchemaPath } from "@nestjs/swagger";
import {
  IsDefined,
  IsEnum,
  IsNotEmpty,
  IsUUID,
  ValidateIf,
} from "class-validator";
import { CreateEventDto } from "@/events/dto/create-event.dto";
import { UpdateEventDto } from "@/events/dto/update-event.dto";
import { CreateProductDto } from "@/products/dto/create-product.dto";
import { UpdateProductDto } from "@/products/dto/update-product.dto";
import { RequestAction, RequestType } from "@/requests/entities/request.entity";
import { CreateServiceDto } from "@/services/dto/create-service.dto";
import { UpdateServiceDto } from "@/services/dto/update-service.dto";

@ApiExtraModels(
  CreateEventDto,
  CreateServiceDto,
  UpdateEventDto,
  UpdateServiceDto,
  CreateProductDto,
  UpdateProductDto,
)
export class CreateRequestDto {
  /**
   * The type of the request, "Service", "Event" or "Product".
   * @example 'Service'
   */
  @IsEnum(RequestType)
  @IsNotEmpty()
  type: RequestType;

  /**
   * The type of action the request is for, either "Create", "Update Existing" or "Delete Existing".
   * @example 'Delete Existing'
   */
  @IsEnum(RequestAction)
  @IsNotEmpty()
  action: RequestAction;

  /**
   * The target entity UUID for update or delete requests.
   * @example '123e4567-e89b-12d3-a456-426614174000'
   */
  @ValidateIf((dto) => dto.action !== RequestAction.CREATE)
  @IsUUID()
  targetId?: string;

  /**
   * The payload for the request. Its shape depends on `type`: a CreateEventDto for
   * "Event" requests, a CreateServiceDto for "Service" requests, a CreateProductDto
   * for "Product" requests (or the matching Update DTO for update requests).
   */
  @ApiProperty({
    oneOf: [
      { $ref: getSchemaPath(CreateEventDto) },
      { $ref: getSchemaPath(CreateServiceDto) },
      { $ref: getSchemaPath(UpdateEventDto) },
      { $ref: getSchemaPath(UpdateServiceDto) },
      { $ref: getSchemaPath(CreateProductDto) },
      { $ref: getSchemaPath(UpdateProductDto) },
    ],
    additionalProperties: false,
  })
  @ValidateIf((dto) => dto.action !== RequestAction.DELETE_EXISTING)
  @IsDefined()
  payload: Record<string, unknown>;
}
