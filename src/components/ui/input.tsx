import * as React from "react";
import { cn } from "@/lib/utils";

const fieldFrame =
  "rounded-md border border-input bg-card shadow-frame transition-[border-color,box-shadow] duration-150 dark:bg-background";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          fieldFrame,
          "flex h-10 w-full px-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

interface InputGroupProps extends React.ComponentProps<"input"> {
  /** Unit rendered inside the field, e.g. "USDC" or "1M tok". */
  suffix?: React.ReactNode;
  /** Optional control placed after the suffix, e.g. a "Max" button. */
  action?: React.ReactNode;
  wrapperClassName?: string;
}

const InputGroup = React.forwardRef<HTMLInputElement, InputGroupProps>(
  ({ suffix, action, className, wrapperClassName, ...props }, ref) => {
    return (
      <div
        className={cn(
          fieldFrame,
          "flex h-10 w-full items-center focus-within:border-primary focus-within:ring-[3px] focus-within:ring-primary/15 has-[input:disabled]:bg-muted",
          wrapperClassName
        )}
      >
        <input
          ref={ref}
          className={cn(
            "num h-full w-full min-w-0 bg-transparent px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:outline-none disabled:cursor-not-allowed disabled:text-muted-foreground",
            className
          )}
          {...props}
        />
        {suffix && (
          <span className="shrink-0 select-none whitespace-nowrap pr-3 text-[13px] text-muted-foreground">
            {suffix}
          </span>
        )}
        {action && <div className="shrink-0 pr-1.5">{action}</div>}
      </div>
    );
  }
);
InputGroup.displayName = "InputGroup";

export { Input, InputGroup };
