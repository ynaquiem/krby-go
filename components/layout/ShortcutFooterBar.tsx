import React from "react";
import { BookOpen } from "lucide-react";
import { Button } from "@/components/ui/Button";

export interface ShortcutFooterBarProps {
  /** Opens the Mathematical Proof modal (MOD-02). */
  onOpenProofModal: () => void;
}

const HINTS: { keys: { cap: string; name: string }[]; label: string }[] = [
  { keys: [{ cap: "Space", name: "Space" }], label: "Play / Pause" },
  { keys: [{ cap: "←", name: "Left arrow" }], label: "Step Prev" },
  { keys: [{ cap: "→", name: "Right arrow" }], label: "Step Next" },
  { keys: [{ cap: "R", name: "R" }], label: "Reset" },
];

/** Keyboard hints for the workbench plus the proof-modal trigger. */
export function ShortcutFooterBar({ onOpenProofModal }: ShortcutFooterBarProps) {
  return (
    <footer
      aria-label="Keyboard shortcuts"
      className="flex flex-col gap-4 rounded-2xl border-2 border-ink bg-surface px-4 py-3 shadow-brutal-md md:flex-row md:items-center md:justify-between"
    >
      <ul className="flex flex-wrap items-center gap-x-5 gap-y-2">
        {HINTS.map(({ keys, label }) => (
          <li key={label} className="flex items-center gap-2 text-sm text-secondary">
            {keys.map((k) => (
              <kbd
                key={k.cap}
                aria-label={k.name}
                className="min-w-[2rem] rounded-lg border-2 border-ink bg-surface-muted px-2 py-0.5 text-center font-mono text-xs font-bold text-primary shadow-brutal-sm"
              >
                {k.cap}
              </kbd>
            ))}
            <span className="font-medium">{label}</span>
          </li>
        ))}
      </ul>

      <Button
        variant="yellow"
        leftIcon={<BookOpen size={18} aria-hidden="true" />}
        onClick={onOpenProofModal}
        className="self-start md:self-auto"
      >
        View Mathematical Proof
      </Button>
    </footer>
  );
}