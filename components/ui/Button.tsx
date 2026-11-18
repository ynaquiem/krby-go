"use client";

import React from "react";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "surface"
  | "ghost"
  | "danger"
  | "mint"
  | "yellow";

export type ButtonSize = "sm" | "md" | "lg" | "icon";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-accent-lime text-on-accent border-2 border-ink shadow-brutal-sm",
  secondary:
    "bg-accent-lavender text-on-accent border-2 border-ink shadow-brutal-sm",
  surface:
    "bg-surface text-primary border-2 border-ink shadow-brutal-sm enabled:hover:bg-surface-muted",
  ghost:
    "bg-transparent text-primary border-2 border-transparent enabled:hover:border-ink hover:bg-surface-muted",
  danger:
    "bg-accent-coral text-on-accent border-2 border-ink shadow-brutal-sm",
  mint:
    "bg-accent-mint text-on-accent border-2 border-ink shadow-brutal-sm",
  yellow:
    "bg-accent-yellow text-on-accent border-2 border-ink shadow-brutal-sm",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "min-h-[44px] px-3.5 py-2 text-xs rounded-xl gap-1.5",
  md: "min-h-[44px] px-4 py-2.5 text-sm rounded-xl gap-2",
  lg: "min-h-[48px] px-6 py-3 text-base rounded-2xl gap-2.5",
  icon: "min-h-[44px] min-w-[44px] p-2.5 rounded-xl justify-center",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size = "md",
      leftIcon,
      rightIcon,
      className = "",
      disabled,
      children,
      type = "button",
      ...props
    },
    ref
  ) => {
    const interactivePhysics = disabled
      ? "opacity-50 cursor-not-allowed"
      : "transition duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none cursor-pointer";

    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled}
        className={`inline-flex items-center justify-center font-display font-bold tracking-tight select-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo ${variantClasses[variant]} ${sizeClasses[size]} ${interactivePhysics} ${className}`}
        {...props}
      >
        {leftIcon && <span className="shrink-0">{leftIcon}</span>}
        {children && <span>{children}</span>}
        {rightIcon && <span className="shrink-0">{rightIcon}</span>}
      </button>
    );
  }
);

Button.displayName = "Button";