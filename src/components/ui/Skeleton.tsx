import { cn } from '@/utils/cn';

type SkeletonRadius = 'sm' | 'md' | 'lg' | 'full';

interface SkeletonProps {
  className?: string;
  rounded?: SkeletonRadius;
}

const radiusClasses: Record<SkeletonRadius, string> = {
  sm: 'rounded-[var(--sw-radius-sm)]',
  md: 'rounded-[var(--sw-radius-md)]',
  lg: 'rounded-[var(--sw-radius-lg)]',
  full: 'rounded-full',
};

/**
 * Flat muted-sage loading skeleton placeholder.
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
