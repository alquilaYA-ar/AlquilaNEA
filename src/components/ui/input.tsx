import * as React from 'react';
import { cn } from '@/lib/utils';

export const controlClasses =
  'w-full rounded-xl border bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-500 transition-colors focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 disabled:cursor-not-allowed disabled:opacity-60';

function stateClasses(invalid: boolean) {
  return invalid
    ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30'
    : 'border-slate-200';
}

/** `invalid` explícito o heredado de aria-invalid (p. ej. desde <Field>). */
function resolveInvalid(invalid: boolean | undefined, ariaInvalid: React.AriaAttributes['aria-invalid']) {
  return invalid ?? (ariaInvalid === true || ariaInvalid === 'true');
}

type InvalidProp = { invalid?: boolean };

export type InputProps = React.InputHTMLAttributes<HTMLInputElement> & InvalidProp;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, invalid, type = 'text', ...props }, ref) => {
    const isInvalid = resolveInvalid(invalid, props['aria-invalid']);
    return (
      <input
        ref={ref}
        type={type}
        {...props}
        aria-invalid={isInvalid || undefined}
        className={cn(controlClasses, stateClasses(isInvalid), className)}
      />
    );
  }
);
Input.displayName = 'Input';

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & InvalidProp;

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, invalid, rows = 4, ...props }, ref) => {
    const isInvalid = resolveInvalid(invalid, props['aria-invalid']);
    return (
      <textarea
        ref={ref}
        rows={rows}
        {...props}
        aria-invalid={isInvalid || undefined}
        className={cn(controlClasses, 'min-h-[96px] resize-y', stateClasses(isInvalid), className)}
      />
    );
  }
);
Textarea.displayName = 'Textarea';

export type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement> & InvalidProp;

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, invalid, children, ...props }, ref) => {
    const isInvalid = resolveInvalid(invalid, props['aria-invalid']);
    return (
      <select
        ref={ref}
        {...props}
        aria-invalid={isInvalid || undefined}
        className={cn(controlClasses, 'cursor-pointer pr-8', stateClasses(isInvalid), className)}
      >
        {children}
      </select>
    );
  }
);
Select.displayName = 'Select';
