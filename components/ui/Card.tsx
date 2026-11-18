import React from "react";

export type CardAccent =
  | "none"
  | "lime"
  | "indigo"
  | "lavender"
  | "yellow"
  | "coral"
  | "mint"
  | "sky";

export type CardVariant = "default" | "heavy";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  accentTop?: CardAccent;
  noPadding?: boolean;
}

const accentBarClasses: Record<Exclude<CardAccent, "none">, string> = {
  lime: "bg-accent-lime",
  indigo: "bg-accent-indigo",
  lavender: "bg-accent-lavender",
  yellow: "bg-accent-yellow",
  coral: "bg-accent-coral",
  mint: "bg-accent-mint",
  sky: "bg-accent-sky",
};

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  (
    {
      variant = "default",
      accentTop = "none",
      noPadding = false,
      className = "",
      children,
      ...props
    },
    ref
  ) => {
    const borderAndShadow =
      variant === "heavy"
        ? "border-[3px] border-ink shadow-brutal-lg"
        : "border-2 border-ink shadow-brutal-md";

    const callerSetsPadding = /(^|\s)(\w+:)?p[xytrbl]?-/.test(className);
    const padding = noPadding || callerSetsPadding ? "" : "p-4 md:p-5";

    // Leave room under the colored strip at the top.
    const accentOffset =
      accentTop === "none" ? "" : noPadding ? "pt-2" : "pt-6";

    return (
      <div
        ref={ref}
        className={`relative bg-surface text-primary rounded-2xl overflow-hidden ${borderAndShadow} ${padding} ${accentOffset} ${className}`}
        {...props}
      >
        {accentTop !== "none" && (
          <div
            aria-hidden="true"
            className={`absolute inset-x-0 top-0 h-2 border-b-2 border-ink ${accentBarClasses[accentTop]}`}
          />
        )}
        {children}
      </div>
    );
  }
);

Card.displayName = "Card";