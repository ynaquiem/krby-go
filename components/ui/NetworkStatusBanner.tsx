'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { TriangleAlert, Wifi, WifiOff, X } from 'lucide-react';

function subscribeOnlineStatus(callback: () => void): () => void {
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}

function getOnlineSnapshot(): boolean {
  return navigator.onLine;
}

function getServerOnlineSnapshot(): boolean {
  return true;
}

export function NetworkStatusBanner() {
  const isOnline = useSyncExternalStore(
    subscribeOnlineStatus,
    getOnlineSnapshot,
    getServerOnlineSnapshot
  );

  const [isSlow, setIsSlow] = useState(false);
  const [slowDismissed, setSlowDismissed] = useState(false);
  const [showBackOnline, setShowBackOnline] = useState(false);
  const [queueFlushedCount, setQueueFlushedCount] = useState<number | null>(null);

  const [wasOffline, setWasOffline] = useState(false);
  if (!isOnline && !wasOffline) {
    setWasOffline(true);
    setShowBackOnline(false);
  } else if (isOnline && wasOffline) {
    setWasOffline(false);
    setShowBackOnline(true);
  }

  useEffect(() => {
    const handleSlowNetwork = () => {
      setIsSlow(true);
      setSlowDismissed(false);
    };

    const handleNetworkOk = () => {
      setIsSlow(false);
      setSlowDismissed(false);
    };

    const handleQueueFlushed = (event: Event) => {
      const detail = (event as CustomEvent<{ count?: number }>).detail;
      setQueueFlushedCount(typeof detail?.count === 'number' ? detail.count : 0);
      setShowBackOnline(true);
    };

    window.addEventListener('dsa:slow-network', handleSlowNetwork);
    window.addEventListener('dsa:network-ok', handleNetworkOk);
    window.addEventListener('dsa:queue-flushed', handleQueueFlushed);

    return () => {
      window.removeEventListener('dsa:slow-network', handleSlowNetwork);
      window.removeEventListener('dsa:network-ok', handleNetworkOk);
      window.removeEventListener('dsa:queue-flushed', handleQueueFlushed);
    };
  }, []);

  useEffect(() => {
    if (!isSlow) return;
    const timer = window.setTimeout(() => {
      setIsSlow(false);
    }, 15_000);
    return () => window.clearTimeout(timer);
  }, [isSlow]);

  useEffect(() => {
    if (!showBackOnline) return;
    const timer = window.setTimeout(() => {
      setShowBackOnline(false);
      setQueueFlushedCount(null);
    }, 3_000);
    return () => window.clearTimeout(timer);
  }, [showBackOnline]);

  if (!isOnline) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="sticky top-0 z-50 flex min-h-[44px] w-full items-center justify-center gap-2 border-b-[3px] border-ink bg-accent-coral px-4 py-2 font-sans text-xs font-bold text-on-accent motion-safe:slide-down sm:text-sm"
      >
        <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>
          You are offline. Visualizers still work, and new scores will sync automatically when you
          reconnect.
        </span>
      </div>
    );
  }

  if (isSlow && !slowDismissed) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="sticky top-0 z-50 flex min-h-[44px] w-full items-center justify-between gap-3 border-b-[3px] border-ink bg-accent-yellow px-4 py-1.5 font-sans text-xs font-bold text-on-accent motion-safe:slide-down sm:text-sm"
      >
        <div className="mx-auto flex items-center gap-2">
          <TriangleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Slow connection detected. Leaderboard sync may take a few extra seconds.</span>
        </div>
        <button
          type="button"
          onClick={() => setSlowDismissed(true)}
          aria-label="Dismiss connection notice"
          className="inline-flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-surface text-primary transition-transform hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  if (showBackOnline) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="sticky top-0 z-50 flex min-h-[44px] w-full items-center justify-center gap-2 border-b-[3px] border-ink bg-accent-mint px-4 py-2 font-sans text-xs font-bold text-on-accent motion-safe:slide-down sm:text-sm"
      >
        <Wifi className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>
          {queueFlushedCount && queueFlushedCount > 0
            ? `Back online! Synced ${queueFlushedCount} queued ${queueFlushedCount === 1 ? 'score' : 'scores'}.`
            : 'Back online! Connection restored.'}
        </span>
      </div>
    );
  }

  return null;
}