import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary/15 text-primary",
        luminous:
          "border-border-strong bg-secondary/75 text-foreground/90 backdrop-blur-md shadow-[inset_0_1px_0_rgba(200,220,255,0.16)]",
        secondary:
          "border-border bg-secondary/80 text-secondary-foreground",
        outline:
          "border-border text-muted-foreground bg-transparent",
        preview:
          "border-primary/30 bg-primary/12 text-primary font-medium",
        locked:
          "border-border bg-muted/80 text-muted-foreground",
        success:
          "border-success/30 bg-success/12 text-success",
        warning:
          "border-warning/30 bg-warning/12 text-warning",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
