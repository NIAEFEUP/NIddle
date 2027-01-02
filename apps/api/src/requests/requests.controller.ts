import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
} from "@nestjs/common";
import { PaginatedResponseDto } from "@/common/pagination";
import { Event } from "@/events/entities/event.entity";
import { Product } from "@/products/entities/product.entity";
import {
  ApproveRequestDecorator,
  CreateRequestDecorator,
  DeleteRequestDecorator,
  GetAllRequestsDecorator,
  GetOneRequestDecorator,
  RejectRequestDecorator,
  UpdateRequestDecorator,
} from "@/requests/decorators/requests.decorators";
import { Service } from "@/services/entity/service.entity";
import { User } from "@/users/entities/user.entity";
import { CreateRequestDto } from "./dto/create-request.dto";
import { RejectRequestDto } from "./dto/reject-request.dto";
import { RequestFilterDto } from "./dto/request-filter.dto";
import { UpdateRequestDto } from "./dto/update-request.dto";
import { Request } from "./entities/request.entity";
import { RequestsService } from "./requests.service";

@Controller("requests")
export class RequestsController {
  constructor(private readonly requestsService: RequestsService) {}

  @GetAllRequestsDecorator()
  @Get()
  async findAll(
    @Req() req: { activeAssociationId?: string },
    @Query() filters: RequestFilterDto,
  ): Promise<PaginatedResponseDto<Request>> {
    return this.requestsService.findAll(filters, req.activeAssociationId);
  }

  @GetOneRequestDecorator()
  @Get(":id")
  async findOne(
    @Param("id", ParseUUIDPipe) id: string,
    @Req() req: { user: User; activeAssociationId?: string },
  ): Promise<Request> {
    return this.requestsService.findOne(id, req.user, req.activeAssociationId);
  }

  @CreateRequestDecorator()
  @Post()
  async create(
    @Body() createRequestDto: CreateRequestDto,
    @Req() req: { user: User; activeAssociationId: string },
  ): Promise<Request> {
    return this.requestsService.create(
      createRequestDto,
      req.user,
      req.activeAssociationId,
    );
  }

  @UpdateRequestDecorator()
  @Patch(":id")
  async update(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() updateRequestDto: UpdateRequestDto,
    @Req() req: { activeAssociationId: string },
  ): Promise<Request> {
    return this.requestsService.update(
      id,
      updateRequestDto,
      req.activeAssociationId,
    );
  }

  @DeleteRequestDecorator()
  @Delete(":id")
  async remove(
    @Param("id", ParseUUIDPipe) id: string,
    @Req() req: { user: User; activeAssociationId?: string },
  ): Promise<Request> {
    return this.requestsService.remove(id, req.user, req.activeAssociationId);
  }

  @ApproveRequestDecorator()
  @Patch(":id/approve")
  async approve(
    @Param("id", ParseUUIDPipe) id: string,
  ): Promise<Event | Service | Product> {
    return this.requestsService.approve(id);
  }

  @RejectRequestDecorator()
  @Patch(":id/reject")
  async reject(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() rejectRequestDto: RejectRequestDto,
  ): Promise<Request> {
    return this.requestsService.reject(id, rejectRequestDto);
  }
}
