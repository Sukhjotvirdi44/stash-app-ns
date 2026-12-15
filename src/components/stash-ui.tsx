import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { LoaderCircle, Sparkles, Ticket } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5" aria-label="Stash">
      <span className="grid size-10 place-items-center rounded-[14px] bg-accent text-accent-foreground shadow-sm">
        <Ticket className="size-5 -rotate-12" strokeWidth={2.5} aria-hidden="true" />
      </span>
      {!compact && (
        <span className="font-display text-[26px] font-extrabold tracking-[-0.06em] text-primary">
          stash
        </span>
      )}
    </span>
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "accent" | "secondary" | "ghost" | "danger";
  size?: "sm" | "default" | "lg" | "icon";
  busy?: boolean;
};

export function Button({
  className,
  variant = "primary",
  size = "default",
  busy,
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
        variant === "primary" &&
          "bg-primary text-primary-foreground shadow-sm hover:bg-purple-light",
        variant === "accent" &&
          "bg-accent text-accent-foreground shadow-[0_6px_18px_-8px_var(--color-accent)] hover:-translate-y-0.5 hover:bg-coral-light",
        variant === "secondary" &&
          "border border-border bg-card text-foreground hover:border-primary/30 hover:bg-lavender",
        variant === "ghost" && "text-primary hover:bg-lavender",
        variant === "danger" && "bg-destructive/10 text-destructive hover:bg-destructive/15",
        size === "sm" && "min-h-9 px-4 text-xs",
        size === "default" && "min-h-11 px-5 text-sm",
        size === "lg" && "min-h-13 px-7 text-base",
        size === "icon" && "size-11",
        className,
      )}
      disabled={disabled || busy}
      {...props}
    >
      {busy && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "min-h-12 w-full rounded-2xl border border-input bg-card px-4 text-[15px] text-foreground outline-none transition placeholder:text-muted-foreground/80 focus:border-primary focus:ring-3 focus:ring-primary/10 disabled:opacity-60",
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "min-h-28 w-full resize-y rounded-2xl border border-input bg-card px-4 py-3 text-[15px] text-foreground outline-none transition placeholder:text-muted-foreground/80 focus:border-primary focus:ring-3 focus:ring-primary/10",
        className,
      )}
      {...props}
    />
  );
}

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "min-h-12 w-full rounded-2xl border border-input bg-card px-4 text-[15px] text-foreground outline-none focus:border-primary focus:ring-3 focus:ring-primary/10",
        className,
      )}
      {...props}
    />
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string | undefined;
  children: ReactNode;
}) {
  return (
    <label className="grid gap-2 text-sm font-bold text-foreground">
      <span>{label}</span>
      {children}
      {hint && (
        <span className="text-xs font-normal leading-relaxed text-muted-foreground">{hint}</span>
      )}
    </label>
  );
}

export function Badge({
  children,
  tone = "purple",
  className,
}: {
  children: ReactNode;
  tone?: "purple" | "coral" | "green" | "neutral";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold tracking-wide",
        tone === "purple" && "bg-lavender text-primary",
        tone === "coral" && "bg-peach text-primary",
        tone === "green" && "bg-mint text-primary",
        tone === "neutral" && "bg-muted text-muted-foreground",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
      <div>
        {eyebrow && (
          <p className="mb-2 text-xs font-extrabold uppercase tracking-[0.18em] text-coral-dark">
            {eyebrow}
          </p>
        )}
        <h1 className="font-display text-3xl font-extrabold tracking-[-0.045em] text-primary sm:text-4xl">
          {title}
        </h1>
        {description && (
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}

export function SampleNotice() {
  return (
    <div className="mb-6 flex items-start gap-3 rounded-2xl border border-coral/20 bg-peach px-4 py-3 text-sm text-primary">
      <Sparkles className="mt-0.5 size-4 shrink-0 text-coral-dark" aria-hidden="true" />
      <p>
        <strong>Preview catalogue:</strong> These are realistic sample discounts for testing.
        Confirm details with the business before visiting.
      </p>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="grid place-items-center rounded-[28px] border border-dashed border-primary/20 bg-card px-6 py-14 text-center">
      <div className="mb-4 grid size-14 place-items-center rounded-2xl bg-lavender text-primary">
        {icon}
      </div>
      <h2 className="font-display text-xl font-bold text-primary">{title}</h2>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
