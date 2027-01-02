import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { EventsModule } from "@/events/events.module";
import { ProductsModule } from "@/products/products.module";
import { ServicesModule } from "@/services/services.module";
import { Request } from "./entities/request.entity";
import { RequestsController } from "./requests.controller";
import { RequestsService } from "./requests.service";
import { RequestRegistry } from "./requests-registry.service";

@Module({
  imports: [
    TypeOrmModule.forFeature([Request]),
    EventsModule,
    ServicesModule,
    ProductsModule,
  ],
  controllers: [RequestsController],
  providers: [RequestsService, RequestRegistry],
})
export class RequestsModule {}
