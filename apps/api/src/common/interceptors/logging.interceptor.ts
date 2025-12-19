import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Request, Response } from 'express';
import { getRequestLogger } from '@saas/logger';
import { REQUEST_ID_HEADER } from '../middleware/request-id.middleware.js';

/**
 * Interceptor that logs incoming requests and outgoing responses.
 * Logs are minimal but useful for debugging and monitoring.
 */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();

    const requestId = request[REQUEST_ID_HEADER] || 'unknown';
    const logger = getRequestLogger(requestId);

    const { method, originalUrl, ip } = request;
    const userAgent = request.get('user-agent') || 'unknown';
    const startTime = Date.now();

    // Log incoming request (minimal, not noisy)
    logger.info({
      type: 'request',
      method,
      url: originalUrl,
      ip,
      userAgent,
    });

    return next.handle().pipe(
      tap({
        next: () => {
          const duration = Date.now() - startTime;
          const { statusCode } = response;

          // Log successful response
          logger.info({
            type: 'response',
            method,
            url: originalUrl,
            statusCode,
            duration: `${duration}ms`,
          });
        },
        error: (error) => {
          const duration = Date.now() - startTime;
          const statusCode = error.status || 500;

          // Log error response
          logger.error({
            type: 'response',
            method,
            url: originalUrl,
            statusCode,
            duration: `${duration}ms`,
            error: error.message,
          });
        },
      })
    );
  }
}
