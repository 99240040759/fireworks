import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

export const alertVariants = cva(
  'flex items-start gap-3 rounded-lg border px-4 py-3 text-[13.5px] leading-relaxed break-words',
  {
    variants: {
      tone: {
        warning: 'border-amber-200 bg-amber-50/90 text-amber-950',
        info: 'border-emerald-200/80 bg-emerald-50/70 text-emerald-950',
        danger: 'border-rose-200 bg-rose-50/90 text-rose-900',
        success: 'border-emerald-300 bg-emerald-50 text-emerald-900',
      },
    },
    defaultVariants: {
      tone: 'warning',
    },
  }
);

export interface AlertProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof alertVariants> {}

export const Alert = React.forwardRef<HTMLDivElement, AlertProps>(
  ({ className, tone, ...props }, ref) => (
    <div ref={ref} role={tone === 'danger' ? 'alert' : 'status'} className={cn(alertVariants({ tone }), className)} {...props} />
  )
);
Alert.displayName = 'Alert';
