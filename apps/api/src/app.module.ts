import { ClassSerializerInterceptor, Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_FILTER, APP_INTERCEPTOR } from "@nestjs/core";
import { SentryModule } from "@sentry/nestjs/setup";
import { ProductsModule } from "@/products/products.module";
import { AppController } from "./app.controller";
import { AssociationsModule } from "./associations/associations.module";
import { AuthModule } from "./auth/auth.module";
import { EntityNotFoundFilter } from "./common/filters/entity-not-found.filter";
import { QueryFailedErrorFilter } from "./common/filters/query-failed-error.filter";
import { SentryHttpExceptionFilter } from "./common/filters/sentry-http-exception.filter";
import { CoursesModule } from "./courses/courses.module";
import { DatabaseModule } from "./database/database.module";
import { EventsModule } from "./events/events.module";
import { FacultiesModule } from "./faculties/faculties.module";
import { RequestsModule } from "./requests/requests.module";
import { ServicesModule } from "./services/services.module";
import { UsersModule } from "./users/users.module";

@Module({
  imports: [
    SentryModule.forRoot(),
    ConfigModule.forRoot({
      envFilePath: [".env.local"],
    }),
    DatabaseModule,
    FacultiesModule,
    UsersModule,
    AuthModule,
    AssociationsModule,
    ServicesModule,
    EventsModule,
    CoursesModule,
    RequestsModule,
    ProductsModule,
  ],
  controllers: [AppController],
  providers: [
    { provide: APP_INTERCEPTOR, useClass: ClassSerializerInterceptor },
    { provide: APP_FILTER, useClass: SentryHttpExceptionFilter },
    { provide: APP_FILTER, useClass: EntityNotFoundFilter },
    { provide: APP_FILTER, useClass: QueryFailedErrorFilter },
  ],
})
export class AppModule {}
