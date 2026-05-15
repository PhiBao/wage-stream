import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => {
  return (
    <input
      ref={ref}
      className={cn(
        "w-full h-10 px-3 rounded-xl bg-card border border-border text-foreground placeholder:text-muted text-sm",
        "focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all",
        "disabled:opacity-50 disabled:pointer-events-none",
        className
      )}
      {...props}
    />
  );
});
Input.displayName = "Input";

export { Input };
