import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  isValid,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { cn } from '@/utils/cn';
import { formatDate } from '@/utils/format';

interface DatePickerProps {
  id?: string;
  label?: string;
  value: string;
  onChange: (nextIsoDate: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  error?: string;
  clearable?: boolean;
  disabled?: boolean;
  className?: string;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const;

/**
 * Custom Neo-Brutalist calendar date picker outputting YYYY-MM-DD strings
 * with viewport-aware portal positioning so it never clips inside modals or on mobile.
 */
export function DatePicker({
  id,
  label,
  value,
  onChange,
  onBlur,
  placeholder = 'Select date',
  error,
  clearable = false,
  disabled = false,
  className,
}: DatePickerProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const errorId = error ? `${controlId}-error` : undefined;

  const parsedValue = useMemo(() => {
    if (!value) return null;
    const parsed = parseISO(value);
    return isValid(parsed) ? parsed : null;
  }, [value]);

  const [open, setOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState<Date>(() =>
    startOfMonth(parsedValue ?? new Date()),
  );
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    width: number;
  }>({ top: 0, left: 0, width: 288 });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (parsedValue) {
      setViewMonth(startOfMonth(parsedValue));
    }
  }, [parsedValue]);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const margin = 12;
    const popoverWidth = Math.min(288, window.innerWidth - margin * 2);
    const estimatedHeight = popoverRef.current?.offsetHeight || 324;

    const spaceBelow = window.innerHeight - rect.bottom - margin;
    const spaceAbove = rect.top - margin;

    let top: number;
    if (spaceBelow >= estimatedHeight || spaceBelow >= spaceAbove) {
      top = Math.min(
        rect.bottom + 8,
        window.innerHeight - estimatedHeight - margin,
      );
    } else {
      top = Math.max(margin, rect.top - estimatedHeight - 8);
    }

    const left = Math.max(
      margin,
      Math.min(rect.left, window.innerWidth - popoverWidth - margin),
    );

    setCoords({ top, left, width: popoverWidth });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, viewMonth, updatePosition]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setOpen(false);
        onBlur?.();
      }
    };

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (
        containerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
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
  }, [open, onBlur, updatePosition]);

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(viewMonth), { weekStartsOn: 0 });
    const end = endOfWeek(endOfMonth(viewMonth), { weekStartsOn: 0 });
    return eachDayOfInterval({ start, end });
  }, [viewMonth]);

  const displayValue = useMemo(() => {
    if (!parsedValue) return '';
    try {
      return formatDate(value);
    } catch {
      return value;
    }
  }, [parsedValue, value]);

  const handleSelectDay = (day: Date) => {
    onChange(format(day, 'yyyy-MM-dd'));
    setOpen(false);
    onBlur?.();
  };

  const handleSelectToday = () => {
    const today = new Date();
    setViewMonth(startOfMonth(today));
    onChange(format(today, 'yyyy-MM-dd'));
    setOpen(false);
    onBlur?.();
  };

  const handleClear = () => {
    onChange('');
    setOpen(false);
    onBlur?.();
  };

  const calendarPopover =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label={label ? `${label} calendar` : 'Calendar'}
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: coords.width,
            }}
            className="z-[100] max-h-[calc(100dvh-1.5rem)] overscroll-contain overflow-y-auto rounded-xl border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-surface)] p-3.5 shadow-[var(--sw-shadow-popover)]"
          >
            {/* Month Navigation */}
            <div className="mb-3 flex items-center justify-between gap-2">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => setViewMonth((prev) => subMonths(prev, 1))}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-bg)] text-[var(--sw-text-primary)] transition-colors hover:bg-[var(--sw-surface-muted)] sm:h-8 sm:w-8"
              >
                <ChevronLeft className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              </button>

              <span className="font-display text-sm font-extrabold tracking-tight text-[var(--sw-text-primary)]">
                {format(viewMonth, 'MMMM yyyy')}
              </span>

              <button
                type="button"
                aria-label="Next month"
                onClick={() => setViewMonth((prev) => addMonths(prev, 1))}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-bg)] text-[var(--sw-text-primary)] transition-colors hover:bg-[var(--sw-surface-muted)] sm:h-8 sm:w-8"
              >
                <ChevronRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              </button>
            </div>

            {/* Weekday Headers */}
            <div className="mb-1.5 grid grid-cols-7 text-center font-mono text-[11px] font-bold uppercase text-[var(--sw-text-muted)]">
              {WEEKDAYS.map((day) => (
                <span key={day} className="py-1">
                  {day}
                </span>
              ))}
            </div>

            {/* Days Grid */}
            <div className="grid grid-cols-7 gap-1">
              {days.map((day) => {
                const inCurrentMonth = isSameMonth(day, viewMonth);
                const selected = parsedValue ? isSameDay(day, parsedValue) : false;
                const today = isToday(day);

                return (
                  <button
                    key={day.toISOString()}
                    type="button"
                    onClick={() => handleSelectDay(day)}
                    aria-label={format(day, 'MMMM d, yyyy')}
                    aria-pressed={selected}
                    className={cn(
                      'flex h-9 w-full cursor-pointer items-center justify-center rounded-lg text-xs font-bold sw-tabular transition-all duration-100 sm:h-8',
                      selected
                        ? 'border-2 border-[#151515] bg-[#873B50] text-[#F7F2E8] shadow-[2px_2px_0px_#151515]'
                        : today
                          ? 'border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-bg)] text-[var(--sw-text-primary)] hover:bg-[var(--sw-surface-muted)]'
                          : inCurrentMonth
                            ? 'border-2 border-transparent text-[var(--sw-text-primary)] hover:border-[var(--sw-border-brutal)] hover:bg-[var(--sw-bg)]'
                            : 'border-2 border-transparent text-[var(--sw-text-muted)]/55 hover:bg-[var(--sw-surface-muted)]/60',
                    )}
                  >
                    {format(day, 'd')}
                  </button>
                );
              })}
            </div>

            {/* Footer Quick Actions */}
            <div className="mt-3 flex items-center justify-between border-t-2 border-[var(--sw-border)] pt-2.5">
              <button
                type="button"
                onClick={handleSelectToday}
                className="cursor-pointer rounded-lg border-2 border-[var(--sw-border-brutal)] bg-[var(--sw-bg)] px-2.5 py-1 text-xs font-bold text-[var(--sw-text-primary)] transition-colors hover:bg-[var(--sw-surface-muted)]"
              >
                Today
              </button>

              {clearable && value && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="cursor-pointer rounded-lg px-2 py-1 text-xs font-bold text-[var(--sw-text-secondary)] transition-colors hover:bg-[var(--sw-surface-muted)] hover:text-[var(--sw-text-primary)]"
                >
                  Clear
                </button>
              )}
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

      <div className="relative flex items-center">
        <button
          ref={triggerRef}
          id={controlId}
          type="button"
          disabled={disabled}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-invalid={Boolean(error)}
          aria-describedby={errorId}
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
          <span className="flex min-w-0 items-center gap-2.5">
            <Calendar
              className="h-4 w-4 shrink-0 text-[var(--sw-text-muted)]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span
              className={cn(
                'truncate sw-tabular',
                displayValue
                  ? 'text-[var(--sw-text-primary)]'
                  : 'text-[var(--sw-text-muted)]',
              )}
            >
              {displayValue || placeholder}
            </span>
          </span>
        </button>

        {clearable && value && !disabled && (
          <button
            type="button"
            aria-label={`Clear ${label ?? 'date'}`}
            onClick={(e) => {
              e.stopPropagation();
              handleClear();
            }}
            className="absolute right-2.5 flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg text-[var(--sw-text-muted)] transition-colors hover:bg-[var(--sw-surface-muted)] hover:text-[var(--sw-text-primary)]"
          >
            <X className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
          </button>
        )}
      </div>

      {calendarPopover}

      {error && (
        <p
          id={errorId}
          role="alert"
          className="text-xs font-medium text-[var(--sw-expense)]"
        >
          {error}
        </p>
      )}
    </div>
  );
}
