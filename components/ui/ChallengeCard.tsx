"use client";

import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Circle, Play, Sparkles, Target } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { CaseStudySlug, ChallengeSpec } from "@/types/dsa.types";

export interface ChallengeCardProps {
  challenge: ChallengeSpec;
  challengeNumber: number;
  completed?: boolean;
  bestMoves?: number | null;
}

const CASE_STUDY_META: Record<
  CaseStudySlug,
  { label: string; badgeVariant: "yellow" | "mint" | "pink" | "lavender" }
= {

  "stack-parking": { label: "Stack Parking", badgeVariant: "yellow" },
  "queue-parking": { label: "Queue Parking", badgeVariant: "mint" },
  "binary-tree": { label: "Binary Tree", badgeVariant: "pink" },
  bst: { label: "Search Tree (BST)", badgeVariant: "lavender" },
  hanoi: { label: "Towers of Hanoi", badgeVariant: "pink" },
};

const DIFFICULTY_STYLE: Record<
  ChallengeSpec["difficulty"],
  { variant: "mint" | "yellow" | "pink"; accent: "mint" | "yellow" | "lavender" }
= {

  Beginner: { variant: "mint", accent: "mint" },
  Intermediate: { variant: "yellow", accent: "yellow" },
  Advanced: { variant: "pink", accent: "lavender" },
};

export function ChallengeCard({
  challenge,
  challengeNumber,
  completed = false,
  bestMoves,
}: ChallengeCardProps) {
  const studyMeta = CASE_STUDY_META[challenge.caseStudy];
  const diffStyle = DIFFICULTY_STYLE[challenge.difficulty];
  const launchHref = `/case-studies/${challenge.caseStudy}?mode=challenge&challenge=${encodeURIComponent(
    challenge.id
  )}`;

  return (
    <Card
      accentTop={completed ? "mint" : diffStyle.accent}
      className="flex h-full flex-col justify-between gap-5 transition-transform duration-150 hover:-translate-y-0.5"
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="default" mono>
              #{String(challengeNumber).padStart(2, "0")}
            </Badge>
            <Badge variant={diffStyle.variant}>{challenge.difficulty}</Badge>
            <Badge variant={studyMeta.badgeVariant}>{studyMeta.label}</Badge>
          </div>

          {completed ? (
            <Badge variant="mint" className="inline-flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Completed
            </Badge>
          ) : (
            <Badge variant="default" className="inline-flex items-center gap-1">
              <Circle className="h-3.5 w-3.5" aria-hidden="true" />
              Unsolved
            </Badge>
          )}
        </div>

        <div className="space-y-1.5">
          <h3 className="font-subheading text-lg font-bold text-primary">
            <Link
              href={launchHref}
              className="inline-flex items-center gap-1.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink hover:underline"
            >
              <span>{challenge.title}</span>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
            </Link>
          </h3>
          <p className="text-sm leading-relaxed text-secondary">{challenge.prompt}</p>
        </div>

        <div className="flex items-start gap-2 rounded-xl border-2 border-ink/20 bg-surface-muted px-3 py-2 text-xs text-primary">
          <Target className="mt-0.5 h-3.5 w-3.5 shrink-0 text-secondary" aria-hidden="true" />
          <span>{challenge.targetSummary}</span>
        </div>
      </div>

      <div className="space-y-3 pt-1">
        <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-ink/15 pt-3 text-xs text-secondary">
          <span className="inline-flex items-center gap-1 font-mono font-semibold text-primary">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />+{challenge.xpReward} XP
          </span>
          {typeof bestMoves === "number" && (
            <span className="font-mono">Personal Best: {bestMoves} moves</span>
          )}
        </div>

        <Link href={launchHref} className="block">
          <Button
            variant={completed ? "surface" : "lime"}
            className="min-h-[44px] w-full justify-center gap-2"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            {completed ? "Replay Challenge" : "Start Guided Challenge"}
          </Button>
        </Link>
      </div>
    </Card>
  );
}