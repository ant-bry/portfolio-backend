import type { ApiErrorBody } from '@portfolio/shared';
import { z } from 'zod';

/** Throw from any handler; the error middleware turns it into JSON. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields?: Record<string, string[]>,
  ) {
    super(message);
    this.name = 'HttpError';
  }

  toBody(): ApiErrorBody {
    return {
      error: {
        code: this.code,
        message: this.message,
        ...(this.fields && { fields: this.fields }),
      },
    };
  }
}

export const notFound = (what = 'Resource') => new HttpError(404, 'NOT_FOUND', `${what} not found`);

export const unauthorized = (message = 'Sign in to continue') =>
  new HttpError(401, 'UNAUTHORIZED', message);

/** Parses `data` with `schema` or throws a 400 listing every invalid field. */
export function parseOrThrow<S extends z.ZodType>(schema: S, data: unknown): z.output<S> {
  const result = schema.safeParse(data);
  if (result.success) return result.data;

  const { formErrors, fieldErrors } = z.flattenError(result.error);
  const fields = Object.fromEntries(
    Object.entries(fieldErrors).filter((entry): entry is [string, string[]] =>
      Array.isArray(entry[1]),
    ),
  );
  if (formErrors.length > 0) fields._ = formErrors;

  throw new HttpError(400, 'VALIDATION_ERROR', 'Some fields are invalid', fields);
}

/** Route ids are positive integers; anything else can't exist. */
export function parseId(raw: unknown): number {
  const id = typeof raw === 'string' && /^\d+$/.test(raw) ? Number(raw) : NaN;
  if (!Number.isSafeInteger(id) || id < 1) throw notFound();
  return id;
}
