"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import { AlertTriangle } from "lucide-react";
import type { HanoiRodId } from "@/core/types/dsa.types";

const RODS: HanoiRodId[] = ["A", "B", "C"];
const PEG_ROLE: Record<HanoiRodId, string> = { A: "Source", B: "Auxiliary", C: "Destination" };
const DISK_COLORS = [
  "bg-accent-yellow",
  "bg-accent-mint",
  "bg-accent-sky",
  "bg-accent-pink",
  "bg-accent-lavender",
  "bg-accent-coral",
  "bg-accent-lime",
];

export interface HanoiMoveResult {
  ok: boolean;
  error?: string;
}

export interface HanoiBoardViewProps {
  /** Rods from the engine. Each array runs bottom to top; the last item is the top disk. */
  rods: Record<HanoiRodId, number[]>;
  diskCount: number;
  /**
   * Called when the learner asks to move the top disk (click, keyboard or drag).
   * Pass the engine: (f, t) => game.moveDisk(f, t). The board holds NO Hanoi rules;
   * it shows whatever error the engine returns.
   */
  onMoveDisk?: (from: HanoiRodId, to: HanoiRodId) => HanoiMoveResult | void;
  /** Read-only mode (hero demo, replays). */
  disabled?: boolean;
  compact?: boolean;
  className?: string;
}

/**
 * Interactive 3-peg board. Click or press Enter on a peg to pick up its top disk, then a
 * destination peg, or drag the top disk onto a peg. Illegal moves shake the board,
 * flash the target peg and show the engine's message in an alert banner.
 */
export function HanoiBoardView({
  rods,
  diskCount,
  onMoveDisk,
  disabled = false,
  compact = false,
  className = "",
}: HanoiBoardViewProps) {
  const reduce = useReducedMotion() ?? false;
  const groupId = useId();
  const [selected, setSelected] = useState<HanoiRodId | null>(null);
  const [notice, setNotice] = useState<{ message: string; to: HanoiRodId | null; key: number } | null>(null);
  const [announce, setAnnounce] = useState("");
  const suppressClick = useRef(false);
  const noticeCount = useRef(0);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 3500);
    return () => window.clearTimeout(t);
  }, [notice]);

  const interactive = !disabled && !!onMoveDisk;
  const diskH = compact ? 20 : 28;
  const pegHeight = diskCount * (diskH + 4) + (compact ? 64 : 84);

  const attempt = (from: HanoiRodId, to: HanoiRodId) => {
    if (!onMoveDisk) return;
    const result = onMoveDisk(from, to);
    if (result && !result.ok) {
      const message = result.error ?? "Illegal move.";
      setNotice({ message, to, key: ++noticeCount.current });
      setAnnounce(message);
    } else {
      setNotice(null);
      setAnnounce(`Moved the top disk from Peg ${from} to Peg ${to}.`);
    }
  };

  const handlePeg = (rod: HanoiRodId) => {
    if (!interactive || suppressClick.current) return;
    if (selected === null) {
      if (rods[rod].length === 0) {
        const message = `Peg ${rod} has no disks to move.`;
        setNotice({ message, to: null, key: ++noticeCount.current });
        setAnnounce(message);
        return;
      }
      setSelected(rod);
      setAnnounce(`Picked up disk ${rods[rod][rods[rod].length - 1]} from Peg ${rod}. Choose a destination peg.`);
      return;
    }
    const from = selected;
    setSelected(null);
    if (from === rod) {
      setAnnounce("Selection cancelled.");
      return;
    }
    attempt(from, rod);
  };

  const handleDragEnd = (from: HanoiRodId, point: { x: number; y: number }) => {
    suppressClick.current = true;
    window.setTimeout(() => {
      suppressClick.current = false;
    }, 250);
    setSelected(null);
    const hit = document
      .elementsFromPoint(point.x - window.scrollX, point.y - window.scrollY)
      .find((el): el is HTMLElement => el instanceof HTMLElement && !!el.dataset.peg);
    const target = hit?.dataset.peg as HanoiRodId | undefined;
    if (target && target !== from) attempt(from, target);
  };

  return (
    <LayoutGroup id={groupId}>
      <section aria-label="Towers of Hanoi board" className={`space-y-3 ${className}`}>
        <p className="sr-only" role="status" aria-live="polite">
          {announce}
        </p>

        <div className="min-h-[3rem]">
          {notice ? (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-2xl border-2 border-ink bg-accent-coral px-4 py-2.5 text-sm font-semibold text-on-accent shadow-brutal-sm"
            >
              <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
              {notice.message}
            </div>
          ) : (
            interactive && (
              <p className="px-1 py-2.5 text-sm text-secondary">
                {selected
                  ? `Disk lifted from Peg ${selected}. Choose where to drop it.`
                  : "Click a peg, then a destination, or drag the top disk."}
              </p>
            )
          )}
        </div>

        <motion.div
          key={notice ? `shake-${notice.key}` : "calm"}
          animate={notice && !reduce ? { x: [0, -8, 8, -6, 6, 0] } : { x: 0 }}
          transition={{ duration: 0.4 }}
          className="grid grid-cols-3 gap-2 sm:gap-4"
        >
          {RODS.map((rod) => {
            const disks = rods[rod];
            const isSource = selected === rod;
            const isHintTarget = selected !== null && !isSource;
            const isFlash = notice?.to === rod;
            const top = disks[disks.length - 1];
            const state = isSource
              ? "Selected. Choose a destination peg."
              : selected
                ? "Drop the lifted disk here."
                : interactive
                  ? "Select to pick up its top disk."
                  : "";
            return (
              <button
                key={rod}
                type="button"
                data-peg={rod}
                disabled={!interactive}
                aria-pressed={interactive ? isSource : undefined}
                aria-label={`Peg ${rod}, ${PEG_ROLE[rod]}. ${
                  disks.length === 0 ? "Empty." : `${disks.length} disks, top disk ${top}.`
                } ${state}`.trim()}
                onClick={() => handlePeg(rod)}
                style={{ height: pegHeight }}
                className={`relative flex flex-col justify-end overflow-visible rounded-2xl border-2 px-1 pb-3 transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo motion-reduce:transition-none ${
                  isFlash
                    ? "border-ink bg-accent-coral/40"
                    : isSource
                      ? "border-ink bg-accent-yellow/40 ring-4 ring-accent-indigo"
                      : isHintTarget
                        ? "border-dashed border-ink bg-surface-muted"
                        : "border-ink bg-surface"
                } ${interactive ? "cursor-pointer" : "cursor-default"} disabled:cursor-default`}
              >
                <span className="pointer-events-none absolute inset-x-0 top-2 text-center leading-tight">
                  <span className="font-subheading block text-sm font-semibold text-primary">Peg {rod}</span>
                  <span className="block text-xs text-secondary">{PEG_ROLE[rod]}</span>
                </span>

                <span aria-hidden="true" className="absolute bottom-3 left-1/2 top-12 w-2 -translate-x-1/2 rounded-t bg-ink" />
                <span aria-hidden="true" className="absolute inset-x-2 bottom-2 h-2 rounded-full bg-ink" />

                <span aria-hidden="true" className="relative z-10 flex flex-col-reverse items-center gap-1 pb-3">
                  {disks.map((size, index) => {
                    const isTop = index === disks.length - 1;
                    const lifted = isSource && isTop;
                    return (
                      <motion.span
                        key={size}
                        layoutId={`disk-${size}`}
                        drag={interactive && isTop}
                        dragSnapToOrigin
                        dragMomentum={false}
                        dragElastic={0.15}
                        whileDrag={{ scale: 1.08, zIndex: 40 }}
                        onDragEnd={(_, info) => handleDragEnd(rod, info.point)}
                        animate={{ y: lifted ? -14 : 0 }}
                        transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 32 }}
                        style={{ width: `${30 + (size / diskCount) * 62}%`, height: diskH }}
                        className={`flex items-center justify-center rounded-full border-2 border-ink font-mono text-xs font-bold text-on-accent shadow-brutal-sm ${
                          DISK_COLORS[(size - 1) % DISK_COLORS.length]
                        } ${lifted ? "ring-4 ring-accent-indigo" : ""} ${interactive && isTop ? "cursor-grab active:cursor-grabbing" : ""}`}
                      >
                        {size}
                      </motion.span>
                    );
                  })}
                </span>
              </button>
            );
          })}
        </motion.div>
      </section>
    </LayoutGroup>
  );
}

