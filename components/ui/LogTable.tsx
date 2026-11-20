"use client";

import React from "react";
import { ScrollText, Clock, Car, Hash, Download } from "lucide-react";
import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

export type LogAction =
  | "ARRIVE"
  | "TEMP_EXIT"
  | "DEPART"
  | "RE_ENTER"
  | "REJECTED"
  | (string & Record<never, never>);

export interface LogEntryRow {
  id?: string;
  step?: number;
  caseStudy?: string;
  vehicleId?: string;
  vehicleNumber?: string | number | null;
  action: LogAction;
  slotIndex?: number | null;
  message: string;
  createdAt?: string | Date;
}

export interface VehicleLogStat {
  vehicleId: string;
  arrivals: number;
  departures: number;
}

export interface LogTableProps {
  logs: LogEntryRow[];
  title?: string;
  emptyMessage?: string;
  stats?: VehicleLogStat[];
  onExportJson?: () => void;
}

function actionToBadgeVariant(action: string): BadgeVariant {
  switch (action) {
    case "ARRIVE":
      return "mint";
    case "TEMP_EXIT":
      return "lavender";
    case "DEPART":
      return "yellow";
    case "RE_ENTER":
      return "sky";
    case "REJECTED":
      return "coral";
    default:
      return "muted";
  }
}

function formatVehicleLabel(log: LogEntryRow): string {
  if (log.vehicleId) return log.vehicleId;
  if (log.vehicleNumber != null && log.vehicleNumber !== "") {
    return typeof log.vehicleNumber === "number"
      ? `#${log.vehicleNumber}`
      : log.vehicleNumber;
  }
  return "N/A";
}

function formatLogTimeOrStep(
  createdAt?: string | Date,
  step?: number
): string {
  if (createdAt) {
    const parsed = new Date(createdAt);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
    }
  }
  if (step != null) return `Step ${step}`;
  return "Live";
}

export function LogTable({
  logs,
  title = "Simulation Audit Log",
  emptyMessage = "No simulation operations recorded yet. Trigger an action to inspect the audit trail.",
  stats,
  onExportJson,
}: LogTableProps) {
  return (
    <div className="bg-surface border-2 border-ink rounded-2xl shadow-brutal-md overflow-hidden">
      <div className="flex flex-col gap-3 px-4 py-3.5 bg-surface-muted border-b-2 border-ink">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ScrollText className="w-5 h-5 text-primary" aria-hidden="true" />
            <h3 className="font-display font-bold text-base text-primary">
              {title}
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="default">
              {logs.length} {logs.length === 1 ? "Event" : "Events"}
            </Badge>
            {onExportJson && (
              <Button
                variant="surface"
                size="sm"
                onClick={onExportJson}
                leftIcon={<Download className="w-3.5 h-3.5" aria-hidden="true" />}
              >
                Export JSON
              </Button>
            )}
          </div>
        </div>

        {stats && stats.length > 0 && (
          <div
            className="flex flex-wrap items-center gap-2 pt-1"
            aria-label="Per-vehicle arrival and departure statistics"
          >
            {stats.map((stat) => (
              <Badge key={stat.vehicleId} variant="muted">
                <span>{stat.vehicleId}</span>
                <span className="text-primary">
                  +{stat.arrivals} / -{stat.departures}
                </span>
              </Badge>
            ))}
          </div>
        )}
      </div>

      {logs.length === 0 ? (
        <div className="p-8 text-center font-sans text-sm text-secondary">
          {emptyMessage}
        </div>
      ) : (
        <div
          role="region"
          aria-label={title}
          tabIndex={0}
          className="overflow-x-auto max-h-80 overflow-y-auto focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-accent-indigo"
        >
          <table className="w-full text-left border-collapse" aria-label={title}>
            <thead>
              <tr className="border-b-2 border-ink bg-surface-muted font-mono text-xs uppercase text-secondary">
                <th scope="col" className="py-2.5 px-4">Action</th>
                <th scope="col" className="py-2.5 px-4">
                  <span className="inline-flex items-center gap-1">
                    <Car className="w-3.5 h-3.5" aria-hidden="true" /> Vehicle
                  </span>
                </th>
                <th scope="col" className="py-2.5 px-4">
                  <span className="inline-flex items-center gap-1">
                    <Hash className="w-3.5 h-3.5" aria-hidden="true" /> Slot
                  </span>
                </th>
                <th scope="col" className="py-2.5 px-4">Details</th>
                <th scope="col" className="py-2.5 px-4 text-right">
                  <span className="inline-flex items-center justify-end gap-1">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" /> Time / Step
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y-2 divide-ink/20 font-sans text-sm">
              {logs.map((log, index) => (
                <tr
                  key={log.id ?? `${log.step ?? index}-${log.action}-${index}`}
                  className="hover:bg-surface-muted/60 transition-colors"
                >
                  <td className="py-2.5 px-4 whitespace-nowrap">
                    <Badge variant={actionToBadgeVariant(log.action)}>
                      {log.action}
                    </Badge>
                  </td>
                  <td className="py-2.5 px-4 font-mono font-bold text-primary whitespace-nowrap">
                    {formatVehicleLabel(log)}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-secondary whitespace-nowrap">
                    {log.slotIndex != null ? `Slot ${log.slotIndex}` : "Street"}
                  </td>
                  <td className="py-2.5 px-4 text-primary">{log.message}</td>
                  <td
                    suppressHydrationWarning
                    className="py-2.5 px-4 font-mono text-xs text-secondary text-right whitespace-nowrap"
                  >
                    {formatLogTimeOrStep(log.createdAt, log.step)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}