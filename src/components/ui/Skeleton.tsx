import { cn } from '@/utils/cn';

type SkeletonRadius = 'sm' | 'md' | 'lg' | 'full';

interface SkeletonProps {
  className?: string;
  rounded?: SkeletonRadius;
}

const radiusClasses: Record<SkeletonRadius, string> = {
  sm: 'rounded-lg',
  md: 'rounded-xl',
  lg: 'rounded-2xl',
  full: 'rounded-full',
};

/**
 * Subtle Polar surface-muted loading skeleton placeholder.
 */
export function Skeleton({ className, rounded = 'md' }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse bg-[var(--sw-surface-muted)]',
        radiusClasses[rounded],
        className,
      )}
    />
  );
}
