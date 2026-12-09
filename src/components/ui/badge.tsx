import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

export const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold [&_svg]:size-3.5 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        dueno: 'border-orange-200 bg-orange-50 text-orange-800',
        inmobiliaria: 'border-blue-200 bg-blue-50 text-blue-900',
        destacado: 'border-amber-200 bg-amber-50 text-amber-800',
        verificado: 'border-emerald-200 bg-emerald-50 text-emerald-800',
        neutral: 'border-slate-200 bg-slate-100 text-slate-700',
      },
    },
    defaultVariants: { variant: 'neutral' },
  }
);

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
