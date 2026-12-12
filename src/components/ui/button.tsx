import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex min-h-11 items-center justify-center rounded-sm text-sm font-medium transition-all duration-150 ease-out active:scale-[0.96] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--toolbar-bg)] focus-visible:ring-[var(--focus-ring)] cursor-pointer",
  {
    variants: {
      variant: {
        primary:
          "btn-sheen bg-[var(--cta)] text-white shadow-[0_2px_0_#9e2206] hover:-translate-y-0.5 hover:bg-[var(--cta-hover)] hover:shadow-[0_3px_0_#9e2206,0_6px_14px_-4px_rgba(230,53,11,0.45)] active:translate-y-[1px] active:scale-[0.98] active:shadow-[0_1px_0_#9e2206]",
        secondary:
          "border border-[color:var(--ui-border)] bg-[color:var(--surface)] text-[var(--text-main)] shadow-[0_1px_0_rgba(0,0,0,0.06)] hover:border-[#aeb6c2] hover:bg-[color:var(--surface-soft)] active:translate-y-[1px]",
        ghost:
          "bg-transparent text-[var(--text-main)] hover:bg-[color:var(--surface-soft)]",
        toolbar:
          "bg-transparent text-white hover:bg-white/12 active:scale-[0.95]",
        danger:
          "border border-[color:var(--ui-border)] text-[var(--text-main)] hover:bg-[color:var(--surface-soft)]",
      },
      size: {
        sm: "h-11 px-3",
        md: "h-11 px-4",
        lg: "h-12 px-5 text-base",
      },
    },
    defaultVariants: {
      variant: "secondary",
      size: "md",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      className={cn(buttonVariants({ variant, size, className }))}
      ref={ref}
      {...props}
    />
  ),
);

Button.displayName = "Button";
