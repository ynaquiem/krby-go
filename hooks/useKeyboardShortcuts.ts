import { useEffect, useRef } from 'react';

export interface KeyboardShortcutOptions {
  enabled?: boolean;
  onTogglePlay?: () => void;
  onStepForward?: () => void;
  onStepBackward?: () => void;
  onReset?: () => void;
  onToggleShortcutsModal?: () => void;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

// Space = play/pause, arrows = step, R = reset, ? = shortcuts help.
export function useKeyboardShortcuts({ enabled = true, ...handlers }: KeyboardShortcutOptions): void {
  // Store the latest handlers so the listener is not re-added every render.
  const handlersRef = useRef(handlers);
  useEffect(() => {
    handlersRef.current = handlers;
  });

  useEffect(() => {
    if (!enabled) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (isEditableTarget(event.target)) return;

      const h = handlersRef.current;

      if (event.code === 'Space') {
        if (!h.onTogglePlay) return;
        event.preventDefault();
        if (!event.repeat) h.onTogglePlay();
        return;
      }

      switch (event.key) {
        case 'ArrowRight':
          h.onStepForward?.();
          break;
        case 'ArrowLeft':
          h.onStepBackward?.();
          break;
        case 'r':
        case 'R':
          if (!event.repeat) h.onReset?.();
          break;
        case '?':
          if (!event.repeat) h.onToggleShortcutsModal?.();
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enabled]);
}
