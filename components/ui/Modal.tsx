"use client";

import { useEffect, useId, useRef } from 'react';
import type { MouseEvent, ReactNode, SyntheticEvent } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  children: ReactNode;
}

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

export function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  maxWidthClass = 'max-w-xl',
  children,
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const subtitleId = useId();
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (!isOpen) {
      if (dialog.open) dialog.close();
      return;
    }

    const previouslyFocused = document.activeElement as HTMLElement | null;

    if (!dialog.open) {
      dialog.showModal();
    }

    const panel = panelRef.current;
    const initialFocusables = panel
      ? Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))
      : [];
    if (initialFocusables.length > 0) {
      initialFocusables[0].focus();
    } else {
      panel?.focus();
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
        return;
      }

      if (e.key === 'Tab' && panel) {
        const focusables = Array.from(
          panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        );
        if (focusables.length === 0) {
          e.preventDefault();
          panel.focus();
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey) {
          if (
            document.activeElement === first ||
            !panel.contains(document.activeElement)
          ) {
            e.preventDefault();
            last.focus();
          }
        } else if (
          document.activeElement === last ||
          !panel.contains(document.activeElement)
        ) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (dialog.open) dialog.close();
      previouslyFocused?.focus();
    };
  }, [isOpen]);

  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    onClose();
  };

  const handleBackdropClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={subtitle ? subtitleId : undefined}
      onCancel={handleCancel}
      onClick={handleBackdropClick}
      className={`m-auto w-[calc(100%-2rem)] ${maxWidthClass} overflow-visible bg-transparent p-0 text-primary backdrop:bg-canvas/80 backdrop:backdrop-blur-sm`}
    >
      {isOpen && (
        <div
          ref={panelRef}
          tabIndex={-1}
          className="flex max-h-[85vh] flex-col overflow-hidden rounded-2xl border-[3px] border-ink bg-surface shadow-brutal-lg focus:outline-none"
        >
          <div className={`flex justify-between gap-4 border-b-[3px] border-ink bg-accent-lavender p-4 text-on-accent ${subtitle ? 'items-start' : 'items-center'}`}>
            <div className="min-w-0">
              <h2 id={titleId} className="font-display text-xl font-bold leading-tight">
                {title}
              </h2>
              {subtitle && (
                <p id={subtitleId} className="mt-1 font-sans text-sm opacity-90">
                  {subtitle}
                </p>
              )}
            </div>
            <Button
              variant="surface"
              size="icon"
              onClick={onClose}
              aria-label="Close dialog"
              className="shrink-0"
            >
              <X size={20} aria-hidden="true" />
            </Button>
          </div>

          <div className="overflow-y-auto p-6 font-sans text-primary">{children}</div>
        </div>
      )}
    </dialog>
  );
}