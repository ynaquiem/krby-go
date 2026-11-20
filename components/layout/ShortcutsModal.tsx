'use client';

import React, { useEffect, useId, useRef } from 'react';
import { Keyboard, X } from 'lucide-react';

export interface ShortcutItem {
  keys: string[];
  description: string;
}

export interface ShortcutGroup {
  category: string;
  items: ShortcutItem[];
}

export interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  groups?: ShortcutGroup[];
}

const DEFAULT_SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    category: 'Execution Timeline',
    items: [
      { keys: ['Space'], description: 'Play or pause trace playback' },
      { keys: ['←'], description: 'Step backward one operation' },
      { keys: ['→'], description: 'Step forward one operation' },
      { keys: ['Home'], description: 'Jump to initial state' },
      { keys: ['End'], description: 'Jump to final trace step' },
      { keys: ['R'], description: 'Reset current execution trace' },
    ],
  },
  {
    category: 'Workbench Modes & Views',
    items: [
      { keys: ['1'], description: 'Switch to Explore mode' },
      { keys: ['2'], description: 'Switch to Guided Challenge mode' },
      { keys: ['3'], description: 'Switch to Theory mode' },
      { keys: ['?'], description: 'Open keyboard shortcuts reference' },
      { keys: ['Esc'], description: 'Close active modal or drawer' },
    ],
  },
];

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function ShortcutsModal({
  isOpen,
  onClose,
  title = 'Keyboard Shortcuts',
  groups = DEFAULT_SHORTCUT_GROUPS,
}: ShortcutsModalProps) {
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
        className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border-[3px] border-ink bg-surface text-primary shadow-brutal-lg"
      >
        <div className="h-2.5 w-full border-b-2 border-ink bg-accent-yellow" aria-hidden="true" />

        <div className="flex items-center justify-between gap-3 border-b-[3px] border-ink px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-ink bg-accent-sky text-on-accent shadow-brutal-sm">
              <Keyboard className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 id={titleId} className="font-display text-lg font-bold text-primary md:text-xl">
              {title}
            </h2>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close keyboard shortcuts modal"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border-2 border-ink bg-surface-muted text-primary shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {groups.map((group) => (
            <div key={group.category} className="space-y-2.5">
              <h3 className="font-mono text-xs font-bold tracking-wider text-secondary uppercase">
                {group.category}
              </h3>
              <ul className="divide-y-2 divide-ink overflow-hidden rounded-xl border-2 border-ink bg-surface shadow-brutal-sm">
                {group.items.map((item) => (
                  <li
                    key={item.description}
                    className="flex items-center justify-between gap-4 px-3.5 py-2.5"
                  >
                    <span className="font-sans text-sm font-medium text-primary">
                      {item.description}
                    </span>
                    <div className="flex shrink-0 items-center gap-1">
                      {item.keys.map((keyLabel) => (
                        <kbd
                          key={keyLabel}
                          className="rounded-lg border-2 border-ink bg-surface-muted px-2 py-0.5 font-mono text-xs font-bold text-primary shadow-brutal-sm"
                        >
                          {keyLabel}
                        </kbd>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="flex justify-end border-t-[3px] border-ink bg-surface-muted px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-xl border-2 border-ink bg-accent-lime px-5 py-2 font-sans text-sm font-bold text-on-accent shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}