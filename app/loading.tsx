export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[60vh] flex-col items-center justify-center gap-6 px-4 text-center"
    >
      <span className="sr-only">Loading DSA.LAB...</span>

      {/* 3-Disk Peg Boot Frame */}
      <div className="relative flex h-28 w-36 flex-col items-center justify-end border-b-4 border-[var(--border-ink)] pb-1">
        {/* Vertical Peg */}
        <div className="absolute bottom-1 h-24 w-2 rounded-t border-2 border-[var(--border-ink)] bg-[var(--bg-surface)]" />

        {/* 3 Animated Disks (40px, 64px, 88px) */}
        <div className="relative z-10 flex flex-col items-center gap-1">
          <div
            className="h-5 w-[40px] rounded border-2 border-[var(--border-ink)] bg-[#FF85A1] shadow-[2px_2px_0_var(--border-ink)] animate-[disk-hop_1.1s_ease-in-out_infinite]"
            style={{ animationDelay: '0ms' }}
          />
          <div
            className="h-5 w-[64px] rounded border-2 border-[var(--border-ink)] bg-[#FFD166] shadow-[2px_2px_0_var(--border-ink)] animate-[disk-hop_1.1s_ease-in-out_infinite]"
            style={{ animationDelay: '150ms' }}
          />
          <div
            className="h-5 w-[88px] rounded border-2 border-[var(--border-ink)] bg-[#4ECDC4] shadow-[2px_2px_0_var(--border-ink)] animate-[disk-hop_1.1s_ease-in-out_infinite]"
            style={{ animationDelay: '300ms' }}
          />
        </div>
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
