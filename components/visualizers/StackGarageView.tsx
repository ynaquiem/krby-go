"use client";

import React, { useId } from "react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { VehicleToken, type ParkingViewSnapshot } from "./vehicle";

export interface StackGarageViewProps {
  /** A ParkingStepSnapshot (or anything shaped like ParkingViewSnapshot). Rendering only: no stack rules here. */
  snapshot: ParkingViewSnapshot;
  capacity?: number;
  className?: string;
}

/**
 * 10-slot LIFO dead-end garage (a vertical tower, street at the top) plus the
 * temporary holding street. Arrivals drop in from the street, LIFO departures slide
 * back out, and cars shifted aside glide into the holding street and back.
 */
export function StackGarageView({ snapshot, capacity = 10, className = "" }: StackGarageViewProps) {
  const reduce = useReducedMotion() ?? false;
  const groupId = useId();
  const { mainLane, tempLane, log } = snapshot;
  const isFull = mainLane.length >= capacity;
  const rejected = log?.action === "REJECTED";
  const activeId = log && log.action !== "REJECTED" ? log.vehicleId : null;

  // Top of the tower is the street end, so render the highest slot first.
  const slotIndexes = Array.from({ length: capacity }, (_, i) => capacity - 1 - i);

  return (
    <LayoutGroup id={groupId}>
      <section
        aria-label="Stack parking garage"
        className={`grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,14rem)] ${className}`}
      >
        <p className="sr-only" role="status" aria-live="polite">
          {log?.message ?? `Garage has ${mainLane.length} of ${capacity} cars.`}
        </p>

        <motion.div
          key={rejected ? `reject-${log?.step}` : "ok"}
          animate={rejected && !reduce ? { x: [0, -8, 8, -6, 6, 0] } : { x: 0 }}
          transition={{ duration: 0.4 }}
        >
          <Card accentTop="lavender" className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-subheading text-base font-semibold">Garage (dead end)</h3>
              <Badge variant={isFull ? "coral" : "default"} className="font-mono">
                {mainLane.length} / {capacity}
                {isFull ? " FULL" : ""}
              </Badge>
            </div>

            <p className="flex items-center justify-between rounded-full border-2 border-dashed border-ink px-3 py-1 text-xs font-semibold text-secondary">
              <span>Street entrance</span>
              <span aria-hidden="true">â†“ cars enter and leave here</span>
            </p>

            <ol aria-label="Garage slots, street end first" className="space-y-1.5">
              {slotIndexes.map((slot) => {
                const carId = mainLane[slot];
                return (
                  <li
                    key={slot}
                    aria-label={carId === undefined ? `Slot ${slot + 1}, empty` : `Slot ${slot + 1}, car ${carId}`}
                    className="flex h-12 items-center gap-2"
                  >
                    <span aria-hidden="true" className="w-6 shrink-0 text-right font-mono text-xs text-secondary">
                      {slot + 1}
                    </span>
                    <div className="h-full flex-1 rounded-xl border-2 border-dashed border-ink/60 bg-surface-muted/60 p-0.5">
                      <AnimatePresence initial={false}>
                        {carId !== undefined && (
                          <VehicleToken
                            key={carId}
                            id={carId}
                            highlighted={carId === activeId}
                            reduceMotion={reduce}
                            enterFrom={{ y: -40 }}
                            exitTo={{ y: -40 }}
                          />
                        )}
                      </AnimatePresence>
                    </div>
                  </li>
                );
              })}
            </ol>

            <div aria-hidden="true" className="rounded-full border-2 border-ink bg-ink py-1 text-center text-xs font-bold text-canvas">
              DEAD END
            </div>
          </Card>
        </motion.div>

        <Card accentTop="yellow" className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-subheading text-base font-semibold">Temporary Holding Street</h3>
            <Badge variant="default" className="font-mono">
              {tempLane.length}
            </Badge>
          </div>
          <ul aria-label="Cars waiting in the holding street" className="min-h-[7rem] space-y-1.5">
            <AnimatePresence initial={false}>
              {tempLane.map((carId) => (
                <li key={carId} className="h-12">
                  <VehicleToken
                    id={carId}
                    highlighted={carId === activeId}
                    reduceMotion={reduce}
                    enterFrom={{ x: -24 }}
                    exitTo={{ x: -24 }}
                  />
                </li>
              ))}
            </AnimatePresence>
            {tempLane.length === 0 && (
              <li className="rounded-xl border-2 border-dashed border-ink/60 px-3 py-6 text-center text-sm text-secondary">
                No cars displaced
              </li>
            )}
          </ul>
        </Card>
      </section>
    </LayoutGroup>
  );
}

