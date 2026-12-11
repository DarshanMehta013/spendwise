import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/cn';

type CardVariant = 'default' | 'muted';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  glass?: boolean;
  variant?: CardVariant;
  children: ReactNode;
}

/**
 * Flat surface container with 1px hairline border, muted variant, and optional glassmorphism.
 */
export function Card({
  glass = false,
  variant = 'default',
  className,
  children,
  ...props
}: CardProps) {
  const surfaceClass = glass
    ? 'sw-glass rounded-2xl'
    : variant === 'muted'
      ? 'sw-card-muted rounded-2xl'
      : 'sw-card rounded-2xl';

  return (
    <div
      className={cn(surfaceClass, 'p-6', className)}
      {...props}
    >
      {children}
    </div>
  );
}
