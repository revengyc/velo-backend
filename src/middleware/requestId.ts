import crypto from 'node:crypto';
import { NextFunction, Request, Response } from 'express';

export function requestIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  const incomingRequestId = req.header('x-request-id');
  const incomingCorrelationId = req.header('x-correlation-id');

  const requestId = incomingRequestId && incomingRequestId.trim() ? incomingRequestId : crypto.randomUUID();
  const correlationId =
    incomingCorrelationId && incomingCorrelationId.trim() ? incomingCorrelationId : requestId;

  req.requestId = requestId;
  req.correlationId = correlationId;

  res.setHeader('X-Request-Id', requestId);
  res.setHeader('X-Correlation-Id', correlationId);

  next();
}
