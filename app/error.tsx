'use client';

import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[65vh] items-center justify-center">
      <Card variant="heavy" accentTop="coral" className="max-w-lg p-6 sm:p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-ink bg-accent-coral text-on-accent shadow-brutal-sm">
          <AlertTriangle className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold">Unexpected Workbench Error</h1>
        <p className="mt-2 text-sm font-medium text-secondary">
          {error.message || 'An unexpected runtime exception occurred inside the UI layer.'}
        </p>
        <div className="mt-6 flex justify-center">
          <Button variant="primary" onClick={reset}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Recover Workbench</span>
          </Button>
        </div>
      </Card>
    </div>
  );
}
