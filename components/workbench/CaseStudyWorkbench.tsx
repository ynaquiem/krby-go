import React from 'react';

export interface CaseStudyWorkbenchProps {
  header: React.ReactNode;
  banner?: React.ReactNode;
  canvas: React.ReactNode;
  controls?: React.ReactNode;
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
          <div className="overflow-hidden rounded-2xl border-[3px] border-ink bg-surface shadow-brutal-md">
            <div className="h-2 w-full border-b-2 border-ink bg-accent-sky" aria-hidden="true" />
            <div className="p-4 md:p-6">{canvas}</div>
          </div>

          {controls && (
            <div className="rounded-2xl border-2 border-ink bg-surface p-4 shadow-brutal-md">
              {controls}
            </div>
          )}

          {scrubber}
        </div>

        {inspector && (
          <aside
            aria-label="Algorithm inspector"
            className="min-w-0 lg:col-span-4"
          >
            <div className="h-full overflow-hidden rounded-2xl border-2 border-ink bg-surface shadow-brutal-md">
              <div
                className="h-2 w-full border-b-2 border-ink bg-accent-lavender"
                aria-hidden="true"
              />
              <div className="p-4 md:p-5">{inspector}</div>
            </div>
          </aside>
        )}
      </div>

      {footer && <div>{footer}</div>}
    </div>
  );
}