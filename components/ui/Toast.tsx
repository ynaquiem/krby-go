'use client';

import { AlertCircle, CheckCircle, Info, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';

type ToastType = 'success' | 'error' | 'info';

interface ToastProps {
  message: string;
  type?: ToastType;
  onClose: () => void;
}

const typeStyles: Record<ToastType, string> = {
  success: 'bg-accent-mint',
  error: 'bg-accent-coral',
  info: 'bg-accent-sky',
};

const typeIcons = {
  success: CheckCircle,
  error: AlertCircle,
  info: Info,
};

export function Toast({ message, type = 'info', onClose }: ToastProps) {
  const Icon = typeIcons[type];

  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      aria-live={type === 'error' ? 'assertive' : 'polite'}
      className={`flex w-full max-w-sm items-center gap-3 rounded-xl border-2 border-ink p-4 font-sans font-bold text-on-accent shadow-brutal-md ${typeStyles[type]}`}
    >
      <Icon size={24} aria-hidden="true" className="shrink-0" />
      <span className="flex-1">{message}</span>
      <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close notification">
        <X size={20} aria-hidden="true" />
      </Button>
    </div>
  );
}