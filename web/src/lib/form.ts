import { z } from 'zod';

/** What a single form control holds. */
export type FormValue = string | boolean | string[];
export type FormValues = Record<string, FormValue>;
export type FieldErrors = Record<string, string[]>;

export type FieldKind =
  | 'text'
  | 'textarea'
  | 'email'
  | 'url'
  | 'icon'
  | 'color'
  | 'checkbox'
  /** A list of short strings (tags, skills). */
  | 'list'
  /** A list of longer strings, one textarea each. */
  | 'paragraphs';

export interface Field {
  name: string;
  label: string;
  kind: FieldKind;
  required?: boolean;
  placeholder?: string;
  hint?: string;
}

export interface FieldGroup {
  title?: string;
  description?: string;
  fields: Field[];
}

const isList = (kind: FieldKind) => kind === 'list' || kind === 'paragraphs';

/** Form state for an existing record, or an empty form when `record` is null. */
export function toFormValues(fields: Field[], record: object | null): FormValues {
  const source = (record ?? {}) as Record<string, unknown>;
  return Object.fromEntries(
    fields.map((field) => {
      const value = source[field.name];
      if (field.kind === 'checkbox') return [field.name, value === true];
      if (isList(field.kind)) return [field.name, Array.isArray(value) ? value.map(String) : []];
      return [field.name, typeof value === 'string' ? value : ''];
    }),
  );
}

/**
 * Validates with the same Zod schema the API uses. Returns the normalised
 * payload to send, or the messages to show next to each field.
 */
export function validate(
  schema: z.ZodType,
  values: FormValues,
): { ok: true; data: unknown } | { ok: false; errors: FieldErrors } {
  const result = schema.safeParse(values);
  if (result.success) return { ok: true, data: result.data };
  const { fieldErrors } = z.flattenError(result.error);
  return {
    ok: false,
    errors: Object.fromEntries(
      Object.entries(fieldErrors).filter((entry): entry is [string, string[]] =>
        Array.isArray(entry[1]),
      ),
    ),
  };
}
