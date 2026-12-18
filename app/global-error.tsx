'use client';

import Link from 'next/link';
import React, { useEffect } from 'react';
import './globals.css';

export interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    console.error('[DSA.LAB Global Error]', error);
  }, [error]);

  const errorCode = `ERR-${error.digest ?? 'LOCAL'}`;

  return (
    <html lang="en" data-theme="light">
      <body className="flex min-h-screen items-center justify-center bg-backdrop p-4 font-sans text-primary antialiased">
        <main
          role="alert"
          className="w-full max-w-lg overflow-hidden rounded-3xl border-[3px] border-ink bg-surface shadow-brutal-xl"
        >
          <div className="h-3 w-full border-b-[3px] border-ink bg-accent-coral" aria-hidden="true" />

          <div className="space-y-5 p-6 sm:p-8">
            <span className="inline-flex items-center rounded-full border-2 border-ink bg-accent-coral px-3 py-1 font-mono text-xs font-extrabold text-on-accent">
              {errorCode}
            </span>

            <div className="space-y-2">
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-primary sm:text-3xl">
                Application Shell Reset Required
              </h1>
              <p className="text-sm leading-relaxed text-secondary sm:text-base">
                The root workbench encountered a critical error. Reload the session or
                return directly to the Overview Hub.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={reset}
                className="inline-flex min-h-[44px] items-center justify-center rounded-2xl border-2 border-ink bg-accent-lime px-4 py-2.5 text-sm font-bold text-on-accent shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0 active:translate-y-0 active:shadow-none"
              >
                Retry Connection
              </button>

              <Link
                href="/"
                className="inline-flex min-h-[44px] items-center justify-center rounded-2xl border-2 border-ink bg-surface px-4 py-2.5 text-sm font-bold text-primary shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0 active:translate-y-0 active:shadow-none"
              >
                Return to Overview Hub
              </Link>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}