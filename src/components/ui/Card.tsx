import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/cn';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  glass?: boolean;
  children: ReactNode;
}

/**
 * Reusable surface container with SpendWise elevation and optional glassmorphism.
 */
export function Card({ glass = false, className, children, ...props }: CardProps) {
  return (
    <div
      className={cn(
        glass ? 'sw-glass rounded-[var(--sw-radius-lg)]' : 'sw-card',
        'p-6',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
