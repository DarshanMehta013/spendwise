import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/cn';

type CardVariant = 'default' | 'muted';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  glass?: boolean;
  variant?: CardVariant;
  children: ReactNode;
}

/**
 * Flat surface container with 1px hairline border, muted sage variant, and optional glassmorphism.
 */
export function Card({
  glass = false,
  variant = 'default',
  className,
  children,
  ...props
}: CardProps) {
  const surfaceClass = glass
    ? 'sw-glass rounded-[var(--sw-radius-lg)]'
    : variant === 'muted'
      ? 'sw-card-muted'
      : 'sw-card';

  return (
    <div
      className={cn(surfaceClass, 'p-6', className)}
      {...props}
    >
      {children}
    </div>
  );
}
