import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-[7px] whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-[0.03em]",
  {
    variants: {
      variant: {
        default: "bg-muted text-muted-foreground",
        accent: "bg-accent text-accent-foreground",
        success: "bg-[var(--success-foreground)] text-[var(--success)]",
        warning: "bg-[var(--warning-foreground)] text-[var(--warning)]",
        destructive: "bg-destructive/15 text-destructive",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

function Badge({
  className,
  variant,
  children,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return (
    <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props}>
      <span className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}

export { Badge, badgeVariants };
