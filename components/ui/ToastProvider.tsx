'use client';

import React, { createContext, useCallback, useContext, useState } from 'react';
import { createPortal } from 'react-dom';
import { Toast } from '@/components/ui/Toast';

export type ToastKind = 'success' | 'error' | 'info';

interface ToastItem {
  id: string;
  message: string;
  type: ToastKind;
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastKind) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      showToast: () => {},
    };
  }
  return ctx;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastKind = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
      if (type !== 'error') {
        window.setTimeout(() => {
          dismissToast(id);
        }, 4000);
      }
    },
    [dismissToast]
  );

  const hasError = toasts.some((item) => item.type === 'error');

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {typeof document !== 'undefined' &&
        toasts.length > 0 &&
        createPortal(
          <div
            aria-label="Notifications"
            className={
              hasError
                ? 'fixed inset-0 z-[9999] flex items-center justify-center bg-white/45 p-4 backdrop-blur-sm dark:bg-black/25'
                : 'pointer-events-none fixed top-1/2 left-1/2 z-[9999] flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2 [&>*]:pointer-events-auto'
            }
          >
            <div className="flex w-full max-w-sm flex-col items-center gap-2">
              {toasts.map((item) => (
                <Toast
                  key={item.id}
                  message={item.message}
                  type={item.type}
                  onClose={() => dismissToast(item.id)}
                />
              ))}
            </div>
          </div>,
          document.body
        )}
    </ToastContext.Provider>
  );
}