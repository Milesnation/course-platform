import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-all select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        luminous: "btn-luminous font-semibold",
        glass: "btn-glass text-foreground",
        solid:
          "bg-foreground text-background hover:opacity-90 shadow-sm font-semibold",
        default:
          "bg-primary text-primary-foreground hover:opacity-92 shadow-sm font-medium",
        secondary:
          "bg-secondary text-secondary-foreground border border-border hover:bg-card-elevated",
        outline:
          "border border-border bg-transparent text-foreground hover:bg-secondary/70 hover:border-border-strong",
        ghost:
          "text-muted-foreground hover:text-foreground hover:bg-secondary/60",
        destructive:
          "bg-destructive text-destructive-foreground hover:opacity-90",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-9 px-3.5 text-xs rounded-lg",
        default: "h-10 px-5",
        lg: "h-12 px-6 text-[0.94rem]",
        icon: "size-9 rounded-lg",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
