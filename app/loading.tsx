export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[60vh] flex-col items-center justify-center gap-6 px-4 text-center"
    >
      <span className="sr-only">Loading DSA.LAB...</span>

      {/* Retro Pixel-Art Kirby Boot Sprite */}
      <div className="relative flex flex-col items-center">
        <div className="animate-[disk-hop_1.1s_ease-in-out_infinite] motion-reduce:animate-none">
          <svg
            width="96"
            height="96"
            viewBox="0 0 16 16"
            shapeRendering="crispEdges"
            aria-hidden="true"
            className="drop-shadow-[3px_3px_0_var(--border-ink)]"
          >
            {/* Dark Ink Outline */}
            <path
              fill="#1E1B18"
              d="M5 1h6v1h2v1h1v2h1v5h-1v2h-1v1h1v2h-5v-1H7v1H2v-2h1v-1H2v-2H1V5h1V3h1V2h2V1z"
            />
            {/* Main Pink Body */}
            <path
              fill="#FF85A1"
              d="M5 2h6v1h2v2h1v5h-1v2H3v-2H2V5h1V3h2V2z"
            />
            {/* Top-Left Highlight */}
            <path fill="#FFB3C6" d="M5 3h3v1H4v2H3V4h2V3z" />
            {/* Left & Right Arms */}
            <rect x="1" y="6" width="1" height="3" fill="#FF85A1" />
            <rect x="14" y="6" width="1" height="3" fill="#FF85A1" />
            {/* Eyes (White Highlight + Dark Pupil) */}
            <rect x="6" y="5" width="1" height="1" fill="#FFFFFF" />
            <rect x="6" y="6" width="1" height="2" fill="#1E1B18" />
            <rect x="9" y="5" width="1" height="1" fill="#FFFFFF" />
            <rect x="9" y="6" width="1" height="2" fill="#1E1B18" />
            {/* Rosy Cheeks */}
            <rect x="4" y="8" width="2" height="1" fill="#FF4D6D" />
            <rect x="10" y="8" width="2" height="1" fill="#FF4D6D" />
            {/* Happy Mouth */}
            <rect x="7" y="9" width="2" height="1" fill="#B5173E" />
            {/* Red Shoes */}
            <path fill="#E63946" d="M3 13h4v1H3v-1zm6 0h4v1H9v-1z" />
          </svg>
        </div>

        {/* Ground Shadow */}
        <div
          aria-hidden="true"
          className="mt-1 h-2 w-16 rounded-full bg-[var(--border-ink)]/25"
        />
      </div>

      {/* Indeterminate Progress Bar */}
      <div className="w-56 overflow-hidden rounded border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] p-0.5 shadow-[3px_3px_0_var(--border-ink)]">
        <div className="h-2.5 w-1/2 rounded-sm bg-[var(--accent-primary)] animate-[bar-slide_1.2s_ease-in-out_infinite]" />
      </div>

      <p className="font-mono text-xs font-bold uppercase tracking-widest text-[var(--text-muted)]">
        Booting DSA.LAB Workbench...
      </p>
    </div>
  );
}