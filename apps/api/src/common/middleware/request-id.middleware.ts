import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';

export const REQUEST_ID_HEADER = 'x-request-id';

/**
 * Middleware that ensures every request has a unique request ID.
 * - If the client sends x-request-id header, it's used (for distributed tracing)
 * - Otherwise, a new UUID is generated
 * - The request ID is attached to both request and response headers
 */
@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction): void {
    // Use existing request ID from header or generate new one
    const requestId =
      (req.headers[REQUEST_ID_HEADER] as string) || randomUUID();

    // Attach to request for use in handlers/interceptors
    req[REQUEST_ID_HEADER] = requestId;
    req.headers[REQUEST_ID_HEADER] = requestId;

    // Include in response headers for client correlation
    res.setHeader(REQUEST_ID_HEADER, requestId);

    next();
  }
}

// Type augmentation for Express Request
declare global {
  namespace Express {
    interface Request {
      [REQUEST_ID_HEADER]?: string;
    }
  }
}
