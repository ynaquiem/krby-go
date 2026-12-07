"use client";

import React, { useEffect, useRef } from "react";
import { ChevronRight, Code2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";

export interface AlgorithmTracerCardProps {
  /** One string per line, e.g. OperationTheory.pseudocode. */
  lines: readonly string[];
  /** StepTraceMetadata.activeCodeLine. 1-based by default (see lineBase). */
  activeCodeLine: number;
  explanationTitle: string;
  explanationDetail: string;
  title?: string;
  language?: "Pseudocode" | "TypeScript";
  /** Set to 0 if an engine emits zero-based line numbers. Default 1. */
  lineBase?: 0 | 1;
  className?: string;
}

/**
- Shows the code for the current operation and highlights the line that the
- current trace step is executing. Controlled: it holds no step state.
 */
export function AlgorithmTracerCard({
  lines,
  activeCodeLine,
  explanationTitle,
  explanationDetail,
  title = "Algorithm Tracer",
  language = "Pseudocode",
  lineBase = 1,
  className = "",
}: AlgorithmTracerCardProps) {
  const activeIndex = activeCodeLine - lineBase;
  const isExecuting = activeIndex >= 0 && activeIndex < lines.length;
  const scrollRef = useRef<HTMLOListElement>(null);
  const activeRef = useRef<HTMLLIElement>(null);

  // Keep the active line visible inside long listings without scrolling the page.
  useEffect(() => {
    const box = scrollRef.current;
    const row = activeRef.current;
    if (!box || !row) return;
    const target = row.offsetTop - box.clientHeight / 2 + row.clientHeight / 2;
    box.scrollTop = Math.max(0, target);
    box.scrollLeft = 0;
  }, [activeIndex]);

  return (
    <Card accentTop="mint" className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Code2 className="h-5 w-5 shrink-0" aria-hidden="true" />
          <h3 className="font-subheading text-base font-semibold">{title}</h3>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Badge variant="muted">{language}</Badge>
          {isExecuting ? (
            <Badge variant="lime">Executing</Badge>
          ) : (
            <Badge variant="default">Idle</Badge>
          )}
        </div>
      </div>

      <ol
        ref={scrollRef}
        aria-label={`${language} listing`}
        className="max-h-72 overflow-auto rounded-xl border-2 border-ink bg-surface-muted py-1.5"
      >
        {lines.map((line, i) => {
          const isActive = i === activeIndex;
          return (
            <li
              key={i}
              ref={isActive ? activeRef : undefined}
              aria-current={isActive ? "step" : undefined}
              className={`flex min-w-full w-max items-stretch gap-2 pr-4 font-mono text-xs sm:text-sm ${
                isActive
                  ? "border-y-2 border-ink bg-accent-yellow font-bold text-on-accent"
                  : "text-primary"
              }`}
            >
              <span
                aria-hidden="true"
                className="flex w-12 shrink-0 select-none items-center justify-end gap-1 pr-1 text-secondary"
              >
                <ChevronRight className={`h-4 w-4 ${isActive ? "text-on-accent" : "invisible"}`} />
                <span className={isActive ? "text-on-accent" : ""}>{i + lineBase}</span>
              </span>
              <code className="whitespace-pre py-1">{line || " "}</code>
              {isActive && <span className="sr-only">(executing)</span>}
            </li>
          );
        })}
      </ol>

      <div role="status" aria-live="polite" className="rounded-xl border-2 border-ink bg-surface px-4 py-3">
        <p className="font-subheading text-sm font-semibold">{explanationTitle}</p>
        <p className="mt-1 text-sm leading-relaxed text-secondary">{explanationDetail}</p>
      </div>
    </Card>
  );
}