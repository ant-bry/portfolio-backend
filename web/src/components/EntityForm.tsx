import { useState, type FormEvent, type ReactNode } from 'react';
import type { z } from 'zod';
import { ApiError } from '../api/client';
import { validate, type FieldErrors, type FieldGroup, type FormValues } from '../lib/form';
import { FieldControl } from './FieldControl';

interface EntityFormProps {
  groups: FieldGroup[];
  schema: z.ZodType;
  initialValues: FormValues;
  submitLabel: string;
  /** Receives the validated, normalised payload. */
  onSubmit(data: unknown): Promise<unknown>;
  /** Extra buttons next to submit (e.g. Cancel). */
  actions?: ReactNode;
  /** Shown after a successful submit, e.g. "Saved". */
  successMessage?: string;
}

/**
 * A form generated from field definitions. Validates in the browser with the
 * shared schema, and maps the API's per-field errors back onto the inputs.
 */
export function EntityForm({
  groups,
  schema,
  initialValues,
  submitLabel,
  onSubmit,
  actions,
  successMessage,
}: EntityFormProps) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const result = validate(schema, values);
    if (!result.ok) {
      setErrors(result.errors);
      setStatus('idle');
      return;
    }

    setErrors({});
    setStatus('saving');
    try {
      await onSubmit(result.data);
      setStatus('saved');
    } catch (error) {
      setStatus('idle');
      if (error instanceof ApiError && Object.keys(error.fields).length > 0) {
        setErrors(error.fields);
      } else {
        setFormError(error instanceof Error ? error.message : 'Something went wrong');
      }
    }
  };

  const errorCount = Object.keys(errors).length;

  return (
    <form className="entity-form" onSubmit={handleSubmit} noValidate>
      {groups.map((group, index) => (
        <fieldset className="form-group" key={group.title ?? index}>
          {group.title && (
            <legend className="form-group__title">
              {group.title}
              {group.description && <span>{group.description}</span>}
            </legend>
          )}
          <div className="form-grid">
            {group.fields.map((field) => (
              <FieldControl
                key={field.name}
                field={field}
                value={values[field.name] ?? ''}
                errors={errors[field.name]}
                onChange={(value) => {
                  setValues((current) => ({ ...current, [field.name]: value }));
                  if (status === 'saved') setStatus('idle');
                }}
              />
            ))}
          </div>
        </fieldset>
      ))}

      <div className="form-footer">
        <p className="form-footer__status" aria-live="polite">
          {formError && <span className="text-danger">{formError}</span>}
          {!formError && errorCount > 0 && (
            <span className="text-danger">
              Fix {errorCount === 1 ? 'the highlighted field' : `${errorCount} highlighted fields`}{' '}
              to continue.
            </span>
          )}
          {!formError && errorCount === 0 && status === 'saved' && successMessage && (
            <span className="text-success">{successMessage}</span>
          )}
        </p>
        <div className="form-footer__actions">
          {actions}
          <button type="submit" className="button button--primary" disabled={status === 'saving'}>
            {status === 'saving' ? 'Saving…' : submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}
