import { ICON_SUGGESTIONS } from '@portfolio/shared';
import { useId } from 'react';
import type { Field, FormValue } from '../lib/form';
import { icons } from './icons';

interface FieldControlProps {
  field: Field;
  value: FormValue;
  errors: string[] | undefined;
  onChange(value: FormValue): void;
}

const wide = new Set(['textarea', 'list', 'paragraphs']);

/** One labelled input of any kind, with its hint and validation message. */
export function FieldControl({ field, value, errors, onChange }: FieldControlProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const error = errors?.[0];
  const describedBy =
    [field.hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined;
  const common = {
    id,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': describedBy,
  } as const;

  if (field.kind === 'checkbox') {
    return (
      <div className="field field--checkbox">
        <label className="checkbox">
          <input
            {...common}
            type="checkbox"
            checked={value === true}
            onChange={(event) => onChange(event.target.checked)}
          />
          <span>{field.label}</span>
        </label>
        {field.hint && (
          <p className="field__hint" id={hintId}>
            {field.hint}
          </p>
        )}
      </div>
    );
  }

  let control;
  switch (field.kind) {
    case 'textarea':
      control = (
        <textarea
          {...common}
          rows={4}
          value={value as string}
          placeholder={field.placeholder}
          onChange={(event) => onChange(event.target.value)}
        />
      );
      break;
    case 'list':
    case 'paragraphs':
      control = (
        <ListEditor
          id={id}
          items={value as string[]}
          multiline={field.kind === 'paragraphs'}
          placeholder={field.placeholder}
          label={field.label}
          onChange={onChange}
        />
      );
      break;
    case 'color':
      control = (
        <div className="color-input">
          <input
            type="color"
            aria-label={`${field.label} picker`}
            value={/^#[0-9a-f]{6}$/i.test(value as string) ? (value as string) : '#5b6cff'}
            onChange={(event) => onChange(event.target.value.toUpperCase())}
          />
          <input
            {...common}
            type="text"
            value={value as string}
            placeholder="#5B6CFF"
            spellCheck={false}
            onChange={(event) => onChange(event.target.value)}
          />
        </div>
      );
      break;
    case 'icon':
      control = (
        <>
          <input
            {...common}
            type="text"
            list={`${id}-icons`}
            value={value as string}
            placeholder="code_rounded"
            spellCheck={false}
            autoCapitalize="off"
            onChange={(event) => onChange(event.target.value)}
          />
          <datalist id={`${id}-icons`}>
            {ICON_SUGGESTIONS.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </>
      );
      break;
    default:
      control = (
        <input
          {...common}
          type={field.kind === 'email' ? 'email' : field.kind === 'url' ? 'url' : 'text'}
          value={value as string}
          placeholder={field.placeholder}
          spellCheck={field.kind === 'text'}
          onChange={(event) => onChange(event.target.value)}
        />
      );
  }

  return (
    <div className={`field${wide.has(field.kind) ? ' field--wide' : ''}`}>
      <label className="field__label" htmlFor={id}>
        {field.label}
        {field.required && (
          <span className="field__required" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {control}
      {field.hint && (
        <p className="field__hint" id={hintId}>
          {field.hint}
        </p>
      )}
      {error && (
        <p className="field__error" id={errorId} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

interface ListEditorProps {
  id: string;
  items: string[];
  multiline: boolean;
  label: string;
  placeholder: string | undefined;
  onChange(items: string[]): void;
}

/** Edits a string[] as one input per item. */
function ListEditor({ id, items, multiline, label, placeholder, onChange }: ListEditorProps) {
  const set = (index: number, value: string) =>
    onChange(items.map((item, i) => (i === index ? value : item)));
  const removeAt = (index: number) => onChange(items.filter((_, i) => i !== index));

  return (
    <div className="list-editor" id={id} role="group" aria-label={label}>
      {items.map((item, index) => (
        <div className="list-editor__row" key={index}>
          {multiline ? (
            <textarea
              rows={3}
              value={item}
              aria-label={`${label} ${index + 1}`}
              onChange={(event) => set(index, event.target.value)}
            />
          ) : (
            <input
              type="text"
              value={item}
              placeholder={placeholder}
              aria-label={`${label} ${index + 1}`}
              onChange={(event) => set(index, event.target.value)}
              onKeyDown={(event) => {
                // Enter adds the next item instead of submitting the form.
                if (event.key === 'Enter') {
                  event.preventDefault();
                  onChange([...items.slice(0, index + 1), '', ...items.slice(index + 1)]);
                }
              }}
            />
          )}
          <button
            type="button"
            className="icon-button"
            aria-label={`Remove ${label.toLowerCase()} ${index + 1}`}
            onClick={() => removeAt(index)}
          >
            {icons.close}
          </button>
        </div>
      ))}
      <button
        type="button"
        className="button button--ghost button--small"
        onClick={() => onChange([...items, ''])}
      >
        {icons.plus}
        Add {multiline ? 'paragraph' : 'item'}
      </button>
    </div>
  );
}
