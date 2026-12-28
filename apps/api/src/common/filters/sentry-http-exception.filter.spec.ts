import {
  Controller,
  Get,
  INestApplication,
  Module,
  UnauthorizedException,
} from "@nestjs/common";
import { APP_FILTER } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { SentryHttpExceptionFilter } from "./sentry-http-exception.filter";

@Controller("filter-test")
class FilterTestController {
  @Get("unauthorized")
  unauthorized() {
    throw new UnauthorizedException();
  }

  @Get("error")
  error() {
    throw new Error("unexpected failure");
  }
}

@Module({
  controllers: [FilterTestController],
  providers: [{ provide: APP_FILTER, useClass: SentryHttpExceptionFilter }],
})
class FilterTestModule {}

describe("SentryHttpExceptionFilter", () => {
  let app: INestApplication;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [FilterTestModule],
    }).compile();
    app = module.createNestApplication({ logger: false });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("returns the original status for an http exception", async () => {
    await request(app.getHttpServer())
      .get("/filter-test/unauthorized")
      .expect(401);
  });

  it("returns an internal server error for an unexpected exception", async () => {
    await request(app.getHttpServer()).get("/filter-test/error").expect(500);
  });
});
