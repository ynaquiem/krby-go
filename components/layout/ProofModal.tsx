'use client';

import React, { useEffect, useId, useRef } from 'react';
import { CheckCircle2, ShieldCheck, X } from 'lucide-react';

export interface ProofStep {
  title: string;
  explanation: string;
  formula?: string;
}

export interface ProofModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  algorithmName: string;
  invariant: string;
  steps?: ProofStep[];
  timeComplexity?: {
    best: string;
    average: string;
    worst: string;
  };
  spaceComplexity?: string;
  summary?: string;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function ProofModal({
  isOpen,
  onClose,
  title = 'Correctness Proof & Complexity',
  algorithmName,
  invariant,
  steps = [],
  timeComplexity,
  spaceComplexity,
  summary,
}: ProofModalProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        );
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocusRef.current?.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border-[3px] border-ink bg-surface text-primary shadow-brutal-lg"
      >
        <div className="h-2.5 w-full border-b-2 border-ink bg-accent-mint" aria-hidden="true" />

        <div className="flex items-center justify-between gap-3 border-b-[3px] border-ink px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-ink bg-accent-lime text-on-accent shadow-brutal-sm">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-mono text-xs font-bold tracking-wider text-secondary uppercase">
                {algorithmName}
              </p>
              <h2 id={titleId} className="font-display text-lg font-bold text-primary md:text-xl">
                {title}
              </h2>
            </div>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close proof modal"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border-2 border-ink bg-surface-muted text-primary shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          <div className="rounded-xl border-2 border-ink bg-surface-muted p-4">
            <p className="mb-1 font-mono text-xs font-bold tracking-wider text-secondary uppercase">
              Loop / Structural Invariant
            </p>
            <p className="font-sans text-sm font-semibold text-primary">{invariant}</p>
          </div>

          {steps.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-mono text-xs font-bold tracking-wider text-secondary uppercase">
                Step-by-Step Verification
              </h3>
              <ol className="space-y-3">
                {steps.map((step, index) => (
                  <li
                    key={`${step.title}-${index}`}
                    className="rounded-xl border-2 border-ink bg-surface p-3.5 shadow-brutal-sm"
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 border-ink bg-accent-yellow font-mono text-xs font-bold text-on-accent">
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="font-subheading text-sm font-bold text-primary">{step.title}</p>
                        <p className="font-sans text-sm text-secondary">{step.explanation}</p>
                        {step.formula && (
                          <code className="mt-1 inline-block rounded-lg border-2 border-ink bg-surface-muted px-2.5 py-1 font-mono text-xs font-bold text-primary">
                            {step.formula}
                          </code>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {(timeComplexity || spaceComplexity) && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {timeComplexity && (
                <div className="rounded-xl border-2 border-ink bg-surface p-3.5 shadow-brutal-sm">
                  <p className="mb-2 font-mono text-xs font-bold tracking-wider text-secondary uppercase">
                    Time Complexity
                  </p>
                  <div className="space-y-1 font-mono text-xs">
                    <p>
                      <span className="text-secondary">Best:</span>{' '}
                      <span className="font-bold text-primary">{timeComplexity.best}</span>
                    </p>
                    <p>
                      <span className="text-secondary">Average:</span>{' '}
                      <span className="font-bold text-primary">{timeComplexity.average}</span>
                    </p>
                    <p>
                      <span className="text-secondary">Worst:</span>{' '}
                      <span className="font-bold text-primary">{timeComplexity.worst}</span>
                    </p>
                  </div>
                </div>
              )}

              {spaceComplexity && (
                <div className="rounded-xl border-2 border-ink bg-surface p-3.5 shadow-brutal-sm">
                  <p className="mb-2 font-mono text-xs font-bold tracking-wider text-secondary uppercase">
                    Auxiliary Space
                  </p>
                  <p className="font-mono text-base font-bold text-primary">{spaceComplexity}</p>
                </div>
              )}
            </div>
          )}

          {summary && (
            <div className="flex items-start gap-2.5 rounded-xl border-2 border-ink bg-accent-lime p-3.5 text-on-accent shadow-brutal-sm">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <p className="font-sans text-sm font-semibold">{summary}</p>
            </div>
          )}
        </div>

        <div className="flex justify-end border-t-[3px] border-ink bg-surface-muted px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-xl border-2 border-ink bg-accent-lime px-5 py-2 font-sans text-sm font-bold text-on-accent shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}