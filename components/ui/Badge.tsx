import React from "react";

export type BadgeVariant =
  | "default"
  | "muted"
  | "lime"
  | "indigo"
  | "lavender"
  | "yellow"
  | "coral"
  | "mint"
  | "sky";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  icon?: React.ReactNode;
}

const badgeVariants: Record<BadgeVariant, string> = {
  default: "bg-surface text-primary border-ink",
  muted: "bg-surface-muted text-secondary border-ink",
  lime: "bg-accent-lime text-on-accent border-ink",
  indigo: "bg-accent-indigo text-white border-ink",
  lavender: "bg-accent-lavender text-on-accent border-ink",
  yellow: "bg-accent-yellow text-on-accent border-ink",
  coral: "bg-accent-coral text-on-accent border-ink",
  mint: "bg-accent-mint text-on-accent border-ink",
  sky: "bg-accent-sky text-on-accent border-ink",
};

export function Badge({
  variant = "default",
  icon,
  className = "",
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border-2 font-mono text-xs font-bold tracking-tight shadow-brutal-sm select-none ${badgeVariants[variant]} ${className}`}
      {...props}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
    </span>
  );
}