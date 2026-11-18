'use client';

import { useEffect, useId, useRef } from 'react';
import type { MouseEvent, ReactNode, SyntheticEvent } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

export function Modal({ isOpen, onClose, title, children }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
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
      onCancel={handleCancel}
      onClick={handleBackdropClick}
      className="m-auto w-[calc(100%-2rem)] max-w-2xl overflow-visible bg-transparent p-0 text-primary backdrop:bg-canvas/80 backdrop:backdrop-blur-sm"
    >
      {isOpen && (
        <div className="flex max-h-[85vh] flex-col overflow-hidden rounded-2xl border-[3px] border-ink bg-surface shadow-brutal-lg">
          <div className="flex items-center justify-between gap-4 border-b-[3px] border-ink bg-accent-lavender p-4 text-on-accent">
            <h2 id={titleId} className="font-display text-xl font-bold">
              {title}
            </h2>
            <Button variant="surface" size="icon" onClick={onClose} aria-label="Close dialog">
              <X size={20} aria-hidden="true" />
            </Button>
          </div>

          <div className="overflow-y-auto p-6 font-sans text-primary">{children}</div>
        </div>
      )}
    </dialog>
  );
}