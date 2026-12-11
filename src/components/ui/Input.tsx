import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/utils/cn';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: ReactNode;
  rightElement?: ReactNode;
}

/**
 * Accessible form input with label, icon slots, 16px text floor, and inline validation states.
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      error,
      hint,
      leftIcon,
      rightElement,
      id,
      className,
      ...props
    },
    ref,
  ) => {
    const inputId = id ?? props.name;
    const errorId = error && inputId ? `${inputId}-error` : undefined;
    const hintId = hint && inputId ? `${inputId}-hint` : undefined;

    return (
      <div className="space-y-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-sm font-semibold text-[var(--sw-text-primary)]"
          >
            {label}
          </label>
        )}

        <div className="relative flex items-center">
          {leftIcon && (
            <span className="pointer-events-none absolute left-3.5 text-[var(--sw-text-muted)]">
              {leftIcon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            aria-invalid={Boolean(error)}
            aria-describedby={errorId ?? hintId}
            className={cn(
              'h-11 w-full rounded-xl border bg-[var(--sw-input-bg)] px-3.5 text-base text-[var(--sw-text-primary)] placeholder:text-[var(--sw-text-muted)] transition-colors duration-150 ease-[var(--sw-ease-polar)] focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-50',
              leftIcon && 'pl-10',
              rightElement && 'pr-10',
              error
                ? 'border-[var(--sw-expense)] focus:border-[var(--sw-expense)] focus:ring-[var(--sw-expense)]/20'
                : 'border-[var(--sw-border)] hover:border-[var(--sw-border-hover)] focus:border-[var(--sw-focus-ring)] focus:ring-[var(--sw-focus-ring)]/20',
              className,
            )}
            {...props}
          />
          {rightElement && (
            <div className="absolute right-2.5 flex items-center">
              {rightElement}
            </div>
          )}
        </div>

        {error ? (
          <p id={errorId} role="alert" className="text-xs font-medium text-[var(--sw-expense)]">
            {error}
          </p>
        ) : hint ? (
          <p id={hintId} className="text-xs text-[var(--sw-text-muted)]">
            {hint}
          </p>
        ) : null}
      </div>
    );
  },
);

Input.displayName = 'Input';
