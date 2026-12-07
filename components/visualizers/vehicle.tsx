"use client";

import React from "react";
import { motion } from "motion/react";

export interface ParkingViewSnapshot {
  mainLane: string[];
  tempLane: string[];
  capacity?: number;
  frontIndex?: number;
  rearIndex?: number;
  log?: {
    step?: number;
    action?: string;
    vehicleId?: string;
    success?: boolean;
    message?: string;
  } | null;
}

export interface VehicleTokenProps {
  id: string;
  highlighted?: boolean;
  reduceMotion?: boolean | null;
  enterFrom?: { x?: number; y?: number };
  exitTo?: { x?: number; y?: number };
  variant?: "horizontal" | "compact";
  className?: string;
}

const CAR_PAINTS = [
  "bg-accent-pink",
  "bg-accent-lavender",
  "bg-accent-mint",
  "bg-accent-coral",
];

function getCarPaint(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return CAR_PAINTS[hash % CAR_PAINTS.length];
}

export function VehicleToken({
  id,
  highlighted = false,
  reduceMotion = false,
  enterFrom = { y: -12 },
  exitTo = { y: -12 },
  variant = "horizontal",
  className = "",
}: VehicleTokenProps) {
  const paint = highlighted ? "bg-accent-yellow" : getCarPaint(id);
  const cleanId = id.replace(/^#/, "");

  if (variant === "compact") {
    return (
      <motion.div
        layoutId={`vehicle-${id}`}
        initial={reduceMotion ? false : { opacity: 0, ...enterFrom }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        exit={reduceMotion ? { opacity: 0 } : { opacity: 0, ...exitTo }}
        transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 360, damping: 28 }}
        className={`relative flex h-full w-full flex-col items-center justify-between overflow-hidden rounded-xl border-2 border-ink px-1 py-1 text-on-accent shadow-[2px_2px_0px_var(--ink)] ${paint} ${
          highlighted ? "ring-2 ring-accent-indigo" : ""
        } ${className}`}
      >
        {/* Headlights + Hood */}
        <div className="flex w-full items-center justify-between px-0.5">
          <span className="h-1.5 w-2 rounded-xs border border-ink bg-accent-yellow" />
          <span className="h-1 w-3 rounded-full bg-ink/25" />
          <span className="h-1.5 w-2 rounded-xs border border-ink bg-accent-yellow" />
        </div>

        {/* Windshield + License Plate */}
        <div className="flex w-full flex-col items-center gap-0.5">
          <div className="h-2 w-[82%] rounded-t-md border-[1.5px] border-ink bg-surface/90" />
          <span className="rounded-md border-[1.5px] border-ink bg-surface px-1.5 py-0.2 font-mono text-[11px] leading-tight font-extrabold text-primary">
            #{cleanId}
          </span>
        </div>

        {/* Rear Taillights */}
        <div className="flex w-full items-center justify-between px-0.5">
          <span className="h-1 w-2 rounded-xs bg-accent-coral border border-ink" />
          <span className="h-1 w-2 rounded-xs bg-accent-coral border border-ink" />
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      layoutId={`vehicle-${id}`}
      initial={reduceMotion ? false : { opacity: 0, ...enterFrom }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, ...exitTo }}
      transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 360, damping: 28 }}
      className={`relative flex h-full w-full items-center justify-between gap-2 pb-1.5 ${className}`}
    >
      {/* Car Chassis */}
      <div
        className={`relative flex h-9 w-full items-center justify-between rounded-t-2xl rounded-b-lg border-2 border-ink px-2.5 text-on-accent shadow-[2px_2px_0px_var(--ink)] ${paint} ${
          highlighted ? "ring-2 ring-accent-indigo" : ""
        }`}
      >
        {/* Rear Taillight */}
        <span
          aria-hidden="true"
          className="h-2.5 w-1.5 shrink-0 rounded-xs border border-ink bg-accent-coral"
        />

        {/* Cabin Window + License Plate */}
        <div className="flex min-w-0 items-center gap-1.5">
          <span
            aria-hidden="true"
            className="hidden h-4 w-5 shrink-0 rounded-tl-lg rounded-tr-xs border-[1.5px] border-ink bg-surface/90 sm:inline-block"
          />
          <span className="rounded-md border-[1.5px] border-ink bg-surface px-2 py-0.5 font-mono text-xs leading-none font-extrabold text-primary">
            #{cleanId}
          </span>
          <span
            aria-hidden="true"
            className="hidden h-4 w-6 shrink-0 rounded-tr-lg rounded-tl-xs border-[1.5px] border-ink bg-surface/90 sm:inline-block"
          />
        </div>

        {/* Front Headlight */}
        <span
          aria-hidden="true"
          className="h-2.5 w-2 shrink-0 rounded-xs border border-ink bg-accent-yellow"
        />
      </div>

      {/* Wheels */}
      <span
        aria-hidden="true"
        className="absolute bottom-0 left-3.5 h-3.5 w-3.5 rounded-full border-2 border-ink bg-ink"
      >
        <span className="m-auto mt-0.5 block h-1.5 w-1.5 rounded-full bg-surface" />
      </span>
      <span
        aria-hidden="true"
        className="absolute right-3.5 bottom-0 h-3.5 w-3.5 rounded-full border-2 border-ink bg-ink"
      >
        <span className="m-auto mt-0.5 block h-1.5 w-1.5 rounded-full bg-surface" />
      </span>
    </motion.div>
  );
}