import * as React from 'react';
import { cn } from '@/lib/utils';

type ControlProps = {
  id?: string;
  required?: boolean;
  'aria-describedby'?: string;
  'aria-invalid'?: React.AriaAttributes['aria-invalid'];
};

export interface FieldProps {
  label: React.ReactNode;
  /** Un único control (Input, Textarea, Select o elemento nativo). Recibe id, aria-describedby, aria-invalid y required. */
  children: React.ReactElement<ControlProps>;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  required?: boolean;
  /** Id del control; si se omite se genera con useId. */
  id?: string;
  className?: string;
  labelClassName?: string;
}

export function Field({ label, children, hint, error, required, id, className, labelClassName }: FieldProps) {
  const autoId = React.useId();
  const controlId = id ?? children.props.id ?? `field-${autoId}`;
  const hintId = hint ? `${controlId}-hint` : undefined;
  const errorId = error ? `${controlId}-error` : undefined;
  const describedBy =
    [children.props['aria-describedby'], hintId, errorId].filter(Boolean).join(' ') || undefined;

  const control = React.cloneElement(children, {
    id: controlId,
    required: required ?? children.props.required,
    'aria-describedby': describedBy,
    'aria-invalid': error ? true : children.props['aria-invalid'],
  });

  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={controlId} className={cn('block text-sm font-semibold text-slate-800', labelClassName)}>
        {label}
        {required && (
          <span className="ml-0.5 text-red-600" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {control}
      {hint && (
        <p id={hintId} className="text-xs text-slate-600">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
