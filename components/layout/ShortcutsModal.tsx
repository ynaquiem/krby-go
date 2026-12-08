'use client';

import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Keyboard, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';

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
      { keys: ['\u2190'], description: 'Step backward one operation' },
      { keys: ['\u2192'], description: 'Step forward one operation' },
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

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[82vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border-[3px] border-ink bg-canvas text-primary shadow-brutal-xl"
      >
        <div className="flex items-center justify-between gap-3 border-b-[3px] border-ink bg-accent-yellow px-5 py-4 text-on-accent">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-ink bg-surface text-primary">
              <Keyboard className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 id={titleId} className="font-display text-lg md:text-xl">
              {title}
            </h2>
          </div>

          <Button
            ref={closeButtonRef}
            variant="surface"
            size="icon"
            onClick={onClose}
            aria-label="Close keyboard shortcuts modal"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </Button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {groups.map((group) => (
            <div key={group.category} className="space-y-2.5">
              <h3 className="font-subheading text-sm font-semibold text-secondary">
                {group.category}
              </h3>
              <ul className="divide-y-2 divide-ink/30 overflow-hidden rounded-2xl border-2 border-ink bg-surface shadow-brutal-sm">
                {group.items.map((item) => (
                  <li
                    key={item.description}
                    className="flex items-center justify-between gap-4 px-4 py-3"
                  >
                    <span className="font-sans text-sm font-medium text-primary">
                      {item.description}
                    </span>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {item.keys.map((keyLabel) => (
                        <kbd
                          key={keyLabel}
                          className="min-w-[2rem] rounded-lg border-2 border-ink bg-surface-muted px-2 py-0.5 text-center font-mono text-xs font-bold text-primary shadow-brutal-sm"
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
          <Button variant="primary" className="bg-[var(--accent-lime)] text-[var(--text-on-accent)]" onClick={onClose}>
            Got it
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}