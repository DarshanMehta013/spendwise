import {
  Children,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface SelectProps {
  id?: string;
  name?: string;
  label?: string;
  value: string;
  onValueChange: (nextValue: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  error?: string;
  hint?: string;
  disabled?: boolean;
  className?: string;
  options?: SelectOption[];
  children?: ReactNode;
}

function extractOptionsFromChildren(children: ReactNode): SelectOption[] {
  const result: SelectOption[] = [];
  Children.forEach(children, (child) => {
    if (!isValidElement<{ value?: string; disabled?: boolean; children?: ReactNode }>(child)) {
      return;
    }
    if (child.type === 'option') {
      const val = String(child.props.value ?? '');
      const text =
        typeof child.props.children === 'string'
          ? child.props.children
          : String(child.props.children ?? val);
      result.push({
        value: val,
        label: text,
        disabled: Boolean(child.props.disabled),
      });
    }
  });
  return result;
}

/**
 * Custom Neo-Brutalist accessible dropdown with viewport-aware portal menu,
 * keyboard navigation, and Deep Burgundy active option highlight.
 */
export function Select({
  id,
  name,
  label,
  value,
  onValueChange,
  onBlur,
  placeholder = 'Select an option',
  error,
  hint,
  disabled = false,
  className,
  options,
  children,
}: SelectProps) {
  const generatedId = useId();
  const controlId = id ?? name ?? generatedId;
  const errorId = error ? `${controlId}-error` : undefined;
  const hintId = hint ? `${controlId}-hint` : undefined;

  const resolvedOptions = useMemo(
    () => options ?? extractOptionsFromChildren(children),
    [options, children],
  );

  const selectedOption = resolvedOptions.find((opt) => opt.value === value);

  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
  }>({ top: 0, left: 0, width: 240, maxHeight: 260 });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const margin = 12;
    const width = Math.min(
      Math.max(rect.width, 180),
      window.innerWidth - margin * 2,
    );

    const spaceBelow = window.innerHeight - rect.bottom - margin - 8;
    const spaceAbove = rect.top - margin - 8;
    const desiredHeight = Math.min(260, resolvedOptions.length * 42 + 16);

    let top: number;
    let maxHeight: number;

    if (spaceBelow >= Math.min(desiredHeight, 180) || spaceBelow >= spaceAbove) {
      top = rect.bottom + 6;
      maxHeight = Math.max(140, Math.min(260, spaceBelow));
    } else {
      maxHeight = Math.max(140, Math.min(260, spaceAbove));
      const actualHeight = Math.min(desiredHeight, maxHeight);
      top = Math.max(margin, rect.top - actualHeight - 6);
    }

    const left = Math.max(
      margin,
      Math.min(rect.left, window.innerWidth - width - margin),
    );

    setCoords({ top, left, width, maxHeight });
  }, [resolvedOptions.length]);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setOpen(false);
        onBlur?.();
        triggerRef.current?.focus();
        return;
      }

      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        const enabled = resolvedOptions.filter((o) => !o.disabled);
        if (enabled.length === 0) return;
        const currentIdx = enabled.findIndex((o) => o.value === value);
        const nextIdx =
          event.key === 'ArrowDown'
            ? (currentIdx + 1) % enabled.length
            : (currentIdx - 1 + enabled.length) % enabled.length;
        onValueChange(enabled[nextIdx].value);
      }
    };

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (
        containerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
      onBlur?.();
    };

    const handleReposition = () => updatePosition();

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, [open, value, resolvedOptions, onValueChange, onBlur, updatePosition]);

  const handleSelect = (option: SelectOption) => {
    if (option.disabled) return;
    onValueChange(option.value);
    setOpen(false);
    onBlur?.();
    triggerRef.current?.focus();
  };

  const menuPortal =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={menuRef}
            role="listbox"
            aria-labelledby={controlId}
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: coords.width,
              maxHeight: coords.maxHeight,
            }}
            className="z-[100] overscroll-contain overflow-y-auto rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-surface)] p-1.5 shadow-[var(--sw-shadow-popover)]"
          >
            <div className="space-y-1">
              {resolvedOptions.map((option) => {
                const isSelected = option.value === value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    disabled={option.disabled}
                    onClick={() => handleSelect(option)}
                    className={cn(
                      'flex min-h-[42px] w-full items-center justify-between gap-2 rounded-lg border-2 px-3 py-2 text-left text-sm font-semibold transition-all duration-100 sm:min-h-0',
                      option.disabled
                        ? 'cursor-not-allowed border-transparent text-[var(--sw-text-muted)] opacity-50'
                        : isSelected
                          ? 'cursor-pointer border-[#151515] bg-[#873B50] text-[#F7F2E8] shadow-[2px_2px_0px_#151515]'
                          : 'cursor-pointer border-transparent text-[var(--sw-text-primary)] hover:border-[var(--sw-border-brutal)] hover:bg-[var(--sw-bg)]',
                    )}
                  >
                    <span className="truncate">{option.label}</span>
                    {isSelected && (
                      <Check
                        className="h-4 w-4 shrink-0"
                        strokeWidth={2.5}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <div ref={containerRef} className={cn('relative space-y-1.5', className)}>
      {label && (
        <label
          htmlFor={controlId}
          className="block text-sm font-semibold text-[var(--sw-text-primary)]"
        >
          {label}
        </label>
      )}

      <button
        ref={triggerRef}
        id={controlId}
        type="button"
        disabled={disabled}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-invalid={Boolean(error)}
        aria-describedby={errorId ?? hintId}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'flex h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border-2 bg-[var(--sw-input-bg)] px-3.5 text-left text-base font-medium transition-all duration-150 ease-[var(--sw-ease-polar)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50',
          error
            ? 'border-[var(--sw-expense)] focus:shadow-[2px_2px_0px_var(--sw-expense)]'
            : open
              ? 'border-[var(--sw-border-brutal)] shadow-[var(--sw-brutal-shadow-sm)]'
              : 'border-[var(--sw-border-brutal)] focus:shadow-[var(--sw-brutal-shadow-sm)]',
        )}
      >
        <span
          className={cn(
            'truncate',
            selectedOption
              ? 'text-[var(--sw-text-primary)]'
              : 'text-[var(--sw-text-muted)]',
          )}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={cn(
            'h-4 w-4 shrink-0 text-[var(--sw-text-primary)] transition-transform duration-150',
            open && 'rotate-180',
          )}
          strokeWidth={2}
          aria-hidden="true"
        />
      </button>

      {menuPortal}

      {error ? (
        <p
          id={errorId}
          role="alert"
          className="text-xs font-medium text-[var(--sw-expense)]"
        >
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-xs text-[var(--sw-text-muted)]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
