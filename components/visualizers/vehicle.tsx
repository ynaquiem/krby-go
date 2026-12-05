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
  className?: string;
}

export function VehicleToken({
  id,
  highlighted = false,
  reduceMotion = false,
  enterFrom = { y: -12 },
  exitTo = { y: -12 }, className = "",
}: VehicleTokenProps) {
  return (
    <motion.div
      layoutId={`vehicle-${id}`}
      initial={reduceMotion ? false : { opacity: 0, ...enterFrom }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, ...exitTo }}
      transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 360, damping: 28 }}
      className={`inline-flex items-center justify-center rounded-xl border-2 border-ink px-3 py-1.5 font-mono text-xs font-bold shadow-[2px_2px_0px_var(--ink)] ${className} ${
        highlighted
          ? "bg-accent-yellow text-on-accent ring-2 ring-accent-indigo"
          : "bg-surface text-primary"
      }`}
    >
      #{id}
    </motion.div>
  );
}

