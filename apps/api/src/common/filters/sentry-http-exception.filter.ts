import { ArgumentsHost, Catch, Inject } from "@nestjs/common";
import { HttpAdapterHost } from "@nestjs/core";
import { SentryGlobalFilter } from "@sentry/nestjs/setup";

@Catch()
export class SentryHttpExceptionFilter extends SentryGlobalFilter {
  constructor(
    @Inject(HttpAdapterHost) private readonly adapterHost: HttpAdapterHost,
  ) {
    super();
  }

  catch(exception: unknown, host: ArgumentsHost): void {
    new SentryGlobalFilter(this.adapterHost.httpAdapter).catch(exception, host);
  }
}
