"use client";

import React, { useId } from "react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { VehicleToken, type ParkingViewSnapshot } from "./vehicle";

export interface QueueLaneViewProps {
  /** A ParkingStepSnapshot (or anything shaped like ParkingViewSnapshot). Index 0 of mainLane is the FRONT. */
  snapshot: ParkingViewSnapshot;
  capacity?: number;
  className?: string;
}

/**
 * 10-slot FIFO lane. Cars join at the REAR (left) and leave from the FRONT (right).
 * When the front car exits, every car behind it slides one slot toward the front.
 */
export function QueueLaneView({ snapshot, capacity = 10, className = "" }: QueueLaneViewProps) {
  const reduce = useReducedMotion() ?? false;
  const groupId = useId();
  const { mainLane, tempLane, log } = snapshot;
  const isFull = mainLane.length >= capacity;
  const rejected = log?.action === "REJECTED";
  const activeId = log && log.action !== "REJECTED" ? log.vehicleId : null;
  const frontIndex = 0;
  const rearIndex = mainLane.length - 1;

  return (
    <LayoutGroup id={groupId}>
      <section aria-label="Queue parking lane" className={`space-y-4 ${className}`}>
        <p className="sr-only" role="status" aria-live="polite">
          {log?.message ?? `Lane has ${mainLane.length} of ${capacity} cars.`}
        </p>

        <Card accentTop="yellow" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-subheading text-base font-semibold">FIFO Lane</h3>
            <div className="flex items-center gap-2">
              <Badge variant="default" className="font-mono">
                FRONT: {mainLane.length ? `#${mainLane[frontIndex]}` : "none"}
              </Badge>
              <Badge variant="default" className="font-mono">
                REAR: {mainLane.length ? `#${mainLane[rearIndex]}` : "none"}
              </Badge>
              <Badge variant={isFull ? "coral" : "default"} className="font-mono">
                {mainLane.length} / {capacity}
                {isFull ? " FULL" : ""}
              </Badge>
            </div>
          </div>

          {/* Wide lane scrolls inside its own region, never the page. */}
          <div
            role="region"
            aria-label="Queue lane slots, front first"
            tabIndex={0}
            className="overflow-x-auto rounded-2xl pb-2 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
          >
            <motion.div
              key={rejected ? `reject-${log?.step}` : "ok"}
              animate={rejected && !reduce ? { x: [0, -8, 8, -6, 6, 0] } : { x: 0 }}
              transition={{ duration: 0.4 }}
              className="min-w-[44rem]"
            >
              <div aria-hidden="true" className="mb-2 flex items-center justify-between text-xs font-semibold text-secondary">
                <span className="inline-flex items-center gap-1"><ArrowRight className="h-4 w-4" /> Rear: cars join</span>
                <span className="inline-flex items-center gap-1">Front: cars exit <ArrowRight className="h-4 w-4" /></span>
              </div>
              {/* DOM order is front first (best for screen readers); row-reverse draws the front on the right. */}
              <ol className="flex flex-row-reverse gap-2">
                {Array.from({ length: capacity }, (_, slot) => {
                  const carId = mainLane[slot];
                  return (
                    <li
                      key={slot}
                      aria-label={carId === undefined ? `Slot ${slot + 1}, empty` : `Slot ${slot + 1}, car ${carId}${slot === frontIndex ? ", front" : ""}${slot === rearIndex ? ", rear" : ""}`}
                      className="flex-1"
                    >
                      <div className="h-16 rounded-xl border-2 border-dashed border-ink/60 bg-surface-muted/60 p-0.5">
                        <AnimatePresence initial={false}>
                          {carId !== undefined && (
                            <VehicleToken
                              key={carId}
                              id={carId}
                              highlighted={carId === activeId}
                              reduceMotion={reduce}
                              enterFrom={{ x: -48 }}
                              exitTo={{ x: 48 }}
                              className="flex-col gap-0.5"
                            />
                          )}
                        </AnimatePresence>
                      </div>
                      <p aria-hidden="true" className="mt-1 text-center font-mono text-xs text-secondary">
                        {slot === frontIndex && mainLane.length > 0 ? "FRONT" : slot === rearIndex ? "REAR" : slot + 1}
                      </p>
                    </li>
                  );
                })}
              </ol>
            </motion.div>
          </div>
        </Card>

        <Card accentTop="mint" className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-subheading text-base font-semibold">Temporary Holding Lane</h3>
            <Badge variant="default" className="font-mono">{tempLane.length}</Badge>
          </div>
          <ul aria-label="Cars waiting in the holding lane" className="flex min-h-[4.5rem] flex-wrap items-center gap-2">
            <AnimatePresence initial={false}>
              {tempLane.map((carId) => (
                <li key={carId} className="h-14 w-24">
                  <VehicleToken id={carId} highlighted={carId === activeId} reduceMotion={reduce} enterFrom={{ y: 24 }} exitTo={{ y: 24 }} />
                </li>
              ))}
            </AnimatePresence>
            {tempLane.length === 0 && (
              <li className="flex items-center gap-2 text-sm text-secondary">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" /> No cars displaced
              </li>
            )}
          </ul>
        </Card>
      </section>
    </LayoutGroup>
  );
}

