import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

export const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold leading-snug whitespace-nowrap transition-colors',
  {
    variants: {
      tone: {
        neutral: 'bg-secondary text-muted-foreground',
        default: 'bg-secondary text-muted-foreground',
        green: 'bg-emerald-100/90 text-emerald-900',
        amber: 'bg-amber-100/90 text-amber-900',
        red: 'bg-rose-100/90 text-rose-900',
        blue: 'bg-sky-100/90 text-sky-900',
      },
    },
    defaultVariants: {
      tone: 'neutral',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, tone, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
