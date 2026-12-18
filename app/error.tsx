'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, Compass, RotateCcw } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

export interface SegmentErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function SegmentError({ error, reset }: SegmentErrorProps) {
  useEffect(() => {
    console.error('[KRBY.GO Segment Error]', error);
  }, [error]);

  const errorCode = `ERR-${error.digest ?? 'LOCAL'}`;

  return (
    <div
      role="alert"
      className="flex min-h-[calc(100dvh-6rem)] w-full items-center justify-center p-4"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-3xl border-[3px] border-ink bg-surface shadow-brutal-xl">
        <div className="h-3 w-full border-b-[3px] border-ink bg-accent-coral" aria-hidden="true" />

        <div className="space-y-5 p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="coral"
              className="font-mono"
              icon={<AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {errorCode}
            </Badge>
            <Badge variant="muted">Runtime Fault</Badge>
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-primary sm:text-3xl">
              Something Interrupted This Lab
            </h1>
            <p className="font-sans text-sm leading-relaxed text-secondary sm:text-base">
              An unexpected error occurred while rendering this view. Your saved progress
              remains safeâ€”retry the connection or return to the Overview Hub.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button
              variant="primary"
              onClick={reset}
              leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
            >
              Retry Connection
            </Button>

            <Link href="/">
              <Button
                variant="surface"
                leftIcon={<Compass className="h-4 w-4" aria-hidden="true" />}
              >
                Return to Overview Hub
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}


