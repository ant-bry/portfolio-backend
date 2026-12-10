import type { ErrorRequestHandler, RequestHandler } from 'express';
import type { Logger } from '../logger';
import { HttpError, notFound } from './errors';

/** Unknown `/api/*` routes get a JSON 404 rather than the dashboard's HTML. */
export const apiNotFound: RequestHandler = (req) => {
  throw notFound(`Route ${req.method} ${req.originalUrl}`);
};

/** Errors thrown by body-parser carry a status and a `type`. */
interface BodyParserError extends Error {
  status?: number;
  type?: string;
}

export function errorHandler(logger: Logger): ErrorRequestHandler {
  return (err: unknown, req, res, next) => {
    if (res.headersSent) return next(err);

    let httpError: HttpError;
    if (err instanceof HttpError) {
      httpError = err;
    } else if (isBodyParserError(err) && err.type === 'entity.parse.failed') {
      httpError = new HttpError(400, 'INVALID_JSON', 'Request body is not valid JSON');
    } else if (isBodyParserError(err) && err.type === 'entity.too.large') {
      httpError = new HttpError(413, 'PAYLOAD_TOO_LARGE', 'Request body is too large');
    } else {
      // Unexpected: log the details, return nothing internal to the client.
      (req.log ?? logger).error({ err }, 'Unhandled error');
      httpError = new HttpError(500, 'INTERNAL_ERROR', 'Something went wrong');
    }

    res.status(httpError.status).json(httpError.toBody());
  };
}

function isBodyParserError(err: unknown): err is BodyParserError {
  return err instanceof Error && typeof (err as BodyParserError).type === 'string';
}
