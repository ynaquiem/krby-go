import React from 'react';
import { Card } from '@/components/ui/Card';

export interface CaseStudyWorkbenchProps {
  header: React.ReactNode;
  banner?: React.ReactNode;
  canvas: React.ReactNode;
  controls?: React.ReactNode;
  /** Pass Card-based content (MemoryInspectorCard, AlgorithmTracerCard). The column adds no frame of its own. */
  inspector?: React.ReactNode;
  scrubber?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

export function CaseStudyWorkbench({
  header,
  banner,
  canvas,
  controls,
  inspector,
  scrubber,
  footer,
  className = '',
}: CaseStudyWorkbenchProps) {
  return (
    <div className={`mx-auto flex w-full max-w-7xl flex-col gap-4 md:gap-6 ${className}`}>
      {header}

      {banner && <div>{banner}</div>}

      <div className="grid grid-cols-1 gap-4 md:gap-6 lg:grid-cols-12">
        <div
          className={`flex min-w-0 flex-col gap-4 md:gap-6 ${
            inspector ? 'lg:col-span-8' : 'lg:col-span-12'
          }`}
        >
          <Card variant="heavy" accentTop="sky" noPadding>
            <div className="p-4 md:p-6">{canvas}</div>
          </Card>

          {controls && <Card>{controls}</Card>}

          {scrubber}
        </div>

        {inspector && (
          <aside
            aria-label="Algorithm inspector"
            className="min-w-0 space-y-4 lg:col-span-4"
          >
            {inspector}
          </aside>
        )}
      </div>

      {footer && <div>{footer}</div>}
    </div>
  );
}