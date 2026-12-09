import React from "react";
import { Layers } from "lucide-react";
import type { MemoryFrame } from "@/core/types/dsa.types";
import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";

export type MemoryInspectorKind =
  | "holding-stack" // Case Study 1: Temporary Street Holding Stack
  | "queue" // Case Study 2: FRONT / REAR pointers
  | "traversal" // Case Study 3: traversal recursion stack
  | "comparison" // Case Study 4: LEFT (<) / RIGHT (>) comparison path
  | "call-stack"; // Case Study 5: Call Stack in Memory

export interface MemoryPointer {
  /** e.g. "FRONT", "REAR", "LEFT (<)", "RIGHT (>)" */
  label: string;
  value: string | number | null;
}

export interface MemoryVariable {
  name: string;
  value: string | number | boolean | null;
  /** True when this value changed on the current step. */
  changed?: boolean;
}

export interface MemoryInspectorCardProps {
  kind: MemoryInspectorKind;
  /** Frames from StepTraceMetadata.memoryFrames. Index 0 is the bottom of a stack, or the front of a queue. */
  frames: MemoryFrame[];
  pointers?: MemoryPointer[];
  variables?: MemoryVariable[];
  /** Overrides the default title for the kind. */
  title?: string;
  emptyMessage?: string;
  className?: string;
}

const DEFAULT_TITLES: Record<MemoryInspectorKind, string> = {
  "holding-stack": "Temporary Street Holding Stack",
  queue: "Lane Pointers",
  traversal: "Traversal Recursion Stack",
  comparison: "Comparison Path",
  "call-stack": "Call Stack in Memory",
};

const STATUS: Record<
  MemoryFrame["status"],
  { label: string; badge: BadgeVariant; frame: string }
> = {
  active: { label: "Active", badge: "yellow", frame: "bg-accent-yellow text-on-accent" },
  waiting: { label: "Waiting", badge: "muted", frame: "bg-surface text-primary" },
  returning: { label: "Returning", badge: "mint", frame: "bg-accent-mint text-on-accent" },
};

function formatValue(value: string | number | boolean | null): string {
  return value === null ? "none" : String(value);
}

/**
- Live memory view for one trace step. Pure and presentational: pass the
- step's memoryFrames and it re-renders in sync with the scrubber.
 */
export function MemoryInspectorCard({
  kind,
  frames,
  pointers = [],
  variables = [],
  title,
  emptyMessage = "No active frames. The structure is empty at this step.",
  className = "",
}: MemoryInspectorCardProps) {
  const heading = title ?? DEFAULT_TITLES[kind];
  const isStack = kind !== "queue";
  // Stacks show the top first; queues read front to rear.
  const ordered = isStack ? [...frames].reverse() : frames;
  const top = frames[frames.length - 1];

  return (
    <Card accentTop="lavender" className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Layers className="h-5 w-5 shrink-0" aria-hidden="true" />
          <h3 className="font-subheading text-base font-semibold">{heading}</h3>
        </div>
        <Badge variant="default" className="shrink-0 whitespace-nowrap font-mono">
          {frames.length} {frames.length === 1 ? "frame" : "frames"}
        </Badge>
      </div>

      {/* Announced politely when the step changes; the visual list stays silent. */}
      <p className="sr-only" role="status" aria-live="polite">
        {top
          ? `${frames.length} frames. ${isStack ? "Top" : "Rear"} frame ${top.label}, ${STATUS[top.status].label}.`
          : "No frames."}
      </p>

      {pointers.length > 0 && (
        <ul aria-label="Pointers" className="flex flex-wrap gap-2">
          {pointers.map((p) => (
            <li
              key={p.label}
              className="flex items-center gap-2 rounded-full border-2 border-ink bg-surface-muted py-1 pl-3 pr-1 text-xs font-bold"
            >
              <span className="font-mono">{p.label}</span>
              <span className="rounded-full border-2 border-ink bg-surface px-2.5 py-0.5 font-mono">
                {formatValue(p.value)}
              </span>
            </li>
          ))}
        </ul>
      )}

      {ordered.length === 0 ? (
        <p className="rounded-xl border-2 border-dashed border-ink px-4 py-6 text-center text-sm text-secondary">
          {emptyMessage}
        </p>
      ) : (
        <ol aria-label={heading} className="space-y-2">
          {ordered.map((frame, i) => {
            const s = STATUS[frame.status];
            const isTop = isStack && i === 0;
            return (
              <li
                key={frame.id}
                aria-current={frame.status === "active" ? "step" : undefined}
                className={`flex min-h-[44px] flex-wrap items-start justify-between gap-2 rounded-xl border-2 border-ink px-3.5 py-2.5 transition-colors motion-reduce:transition-none ${s.frame} ${
                  frame.status === "active" ? "shadow-brutal-sm" : ""
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p className="break-words font-mono text-sm font-bold leading-snug">{frame.label}</p>
                  {frame.sublabel && (
                    <p className="mt-0.5 break-words font-sans text-xs leading-snug opacity-85">
                      {frame.sublabel}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {isTop && <Badge variant="default">Top</Badge>}
                  <Badge variant={s.badge}>{s.label}</Badge>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {variables.length > 0 && (
        <dl className="grid grid-cols-2 gap-2">
          {variables.map((v) => (
            <div
              key={v.name}
              className={`rounded-xl border-2 border-ink px-3 py-2 ${
                v.changed ? "bg-accent-yellow text-on-accent" : "bg-surface"
              }`}
            >
              <dt className="font-sans text-xs font-semibold opacity-80">{v.name}</dt>
              <dd className="font-mono text-sm font-bold">
                {formatValue(v.value)}
                {v.changed && <span className="sr-only"> (changed)</span>}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </Card>
  );
}