"use client";

import { useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Binary,
  Car,
  Disc3,
  GitFork,
  Route,
} from "lucide-react";
import { HeroSection } from "@/components/home/HeroSection";
import { MiniHanoiPreview } from "@/components/home/MiniHanoiPreview";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { CaseStudySlug } from "@/core/types/dsa.types";

interface CaseStudyOverview {
  slug: CaseStudySlug;
  title: string;
  subtitle: string;
  paradigm: string;
  tagClass: string;
  mediaTone: string;
  progressAccent: string;
  complexity: string;
  challengesTotal: number;
  challengesCleared: number;
  icon: React.ReactNode;
}

const CASE_STUDIES: CaseStudyOverview[] = [
  {
    slug: "stack-parking",
    title: "Stack Parking",
    subtitle: "Last in, first out alley parking simulation",
    paradigm: "LIFO",
    tagClass: "bg-[var(--accent-yellow)] text-on-accent",
    mediaTone: "bg-[var(--accent-lavender)]",
    progressAccent: "var(--accent-indigo)",
    complexity: "O(1)",
    challengesTotal: 3,
    challengesCleared: 0,
    icon: <Car className="h-12 w-12 text-on-accent" aria-hidden="true" />,
  },
  {
    slug: "queue-parking",
    title: "Queue Parking",
    subtitle: "First in, first out single-lane dispatch",
    paradigm: "FIFO",
    tagClass: "bg-[var(--accent-mint)] text-on-accent",
    mediaTone: "bg-[var(--accent-yellow)]",
    progressAccent: "var(--accent-yellow)",
    complexity: "O(1)",
    challengesTotal: 3,
    challengesCleared: 0,
    icon: <Route className="h-12 w-12 text-on-accent" aria-hidden="true" />,
  },
  {
    slug: "binary-tree",
    title: "Binary Tree",
    subtitle: "Preorder, inorder, and postorder traversals",
    paradigm: "Traversals",
    tagClass: "bg-[var(--accent-coral)] text-on-accent",
    mediaTone: "bg-[var(--accent-lavender)]",
    progressAccent: "var(--accent-sky, var(--accent-indigo))",
    complexity: "O(N)",
    challengesTotal: 3,
    challengesCleared: 0,
    icon: <Binary className="h-12 w-12 text-on-accent" aria-hidden="true" />,
  },
  {
    slug: "bst",
    title: "Search Tree (BST)",
    subtitle: "Ordered key insertion, search, and deletion",
    paradigm: "Ordered Tree",
    tagClass: "bg-[var(--accent-lavender)] text-on-accent",
    mediaTone: "bg-[var(--accent-yellow)]",
    progressAccent: "var(--accent-indigo)",
    complexity: "O(log N)",
    challengesTotal: 3,
    challengesCleared: 0,
    icon: <GitFork className="h-12 w-12 text-on-accent" aria-hidden="true" />,
  },
  {
    slug: "hanoi",
    title: "Towers of Hanoi",
    subtitle: "Recursive disk transfer in 2^N - 1 moves",
    paradigm: "Recursion",
    tagClass: "bg-[var(--accent-coral)] text-on-accent",
    mediaTone: "bg-[var(--accent-coral)]",
    progressAccent: "var(--accent-sky, var(--accent-indigo))",
    complexity: "O(2^N)",
    challengesTotal: 3,
    challengesCleared: 0,
    icon: <Disc3 className="h-12 w-12 text-on-accent" aria-hidden="true" />,
  },
];

function hasCompletedOnboarding(): boolean {
  if (typeof window === "undefined") return false;
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (!key || !key.toLowerCase().includes("dsa")) continue;
      const raw = window.localStorage.getItem(key);
      if (raw && raw.includes('"onboarded":true')) {
        return true;
      }
    }
  } catch {
    return false;
  }
  return false;
}

export default function OverviewHubPage() {
  const router = useRouter();

  const scrollToCaseStudies = useCallback(() => {
    const target = document.getElementById("case-studies-grid");
    if (!target) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({
      behavior: prefersReduced ? "auto" : "smooth",
      block: "start",
    });
  }, []);

  const handleLaunchLab = useCallback(() => {
    if (hasCompletedOnboarding()) {
      scrollToCaseStudies();
      return;
    }

    const handleComplete = () => {
      window.removeEventListener("dsa:onboarding-complete", handleComplete);
      window.requestAnimationFrame(() => {
        scrollToCaseStudies();
      });
    };

    window.addEventListener("dsa:onboarding-complete", handleComplete, { once: true });
    window.dispatchEvent(
      new CustomEvent("dsa:open-nickname-modal", { detail: { mode: "welcome" } })
    );
    scrollToCaseStudies();
  }, [scrollToCaseStudies]);

  const handleEnterArena = useCallback(() => {
    router.push("/challenges");
  }, [router]);

  return (
    <div className="space-y-10">
      <HeroSection
        onLaunchLab={handleLaunchLab}
        onEnterArena={handleEnterArena}
        previewSlot={<MiniHanoiPreview />}
      />

      <section
        id="case-studies-grid"
        className="scroll-mt-20 space-y-4"
        aria-label="Interactive Case Studies"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-xl font-bold text-primary md:text-2xl">
            Interactive Case Studies
          </h2>
          <Link href="/challenges">
            <Button
              size="sm"
              variant="secondary"
              rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
            >
              All 15 Challenges
            </Button>
          </Link>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {CASE_STUDIES.map((study) => {
            const percent = Math.round(
              (study.challengesCleared / study.challengesTotal) * 100
            );
            return (
              <Card
                key={study.slug}
                className="flex flex-col justify-between gap-4 overflow-hidden p-5"
              >
                <div className="space-y-4">
                  <div
                    className={`flex h-28 items-center justify-between rounded-xl border-2 border-[var(--border-ink)] px-5 ${study.mediaTone}`}
                  >
                    {study.icon}
                    <div className="flex flex-col items-end gap-2">
                      <Badge className={study.tagClass}>{study.paradigm}</Badge>
                      <Badge className="font-mono">{study.complexity}</Badge>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <h3 className="font-subheading text-lg font-bold text-primary">
                      {study.title}
                    </h3>
                    <p className="font-sans text-sm text-secondary">
                      {study.subtitle}
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between font-mono text-xs text-secondary">
                      <span>Progress</span>
                      <span>
                        {study.challengesCleared} / {study.challengesTotal}
                      </span>
                    </div>
                    <div
                      role="progressbar"
                      aria-valuenow={percent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${study.title} challenges cleared (${study.challengesCleared} of ${study.challengesTotal})`}
                      className="h-3 w-full overflow-hidden rounded-full border-2 border-[var(--border-ink)] bg-[var(--surface-muted)]"
                    >
                      <div
                        className="h-full transition-all duration-300"
                        style={{
                          width: `${percent}%`,
                          backgroundColor: study.progressAccent,
                        }}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <Link href={`/case-studies/${study.slug}`} className="flex-1">
                      <Button
                        size="sm"
                        variant="secondary"
                        className="min-h-[44px] w-full justify-center"
                      >
                        Visualizer
                      </Button>
                    </Link>
                    <Link
                      href={`/case-studies/${study.slug}?mode=challenge`}
                      className="flex-1"
                    >
                      <Button
                        size="sm"
                        variant="primary"
                        className="min-h-[44px] w-full justify-center"
                      >
                        Challenge
                      </Button>
                    </Link>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      <section className="space-y-4" aria-label="Challenge Mastery by Module">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-xl font-bold text-primary md:text-2xl">
            Challenge Mastery by Module
          </h2>
          <Link href="/challenges">
            <Button
              size="sm"
              variant="secondary"
              rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
            >
              Open Arena
            </Button>
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {CASE_STUDIES.map((study) => {
            const percent = Math.round(
              (study.challengesCleared / study.challengesTotal) * 100
            );
            return (
              <Link
                key={study.slug}
                href={`/challenges?caseStudy=${study.slug}`}
                className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                <Card className="flex items-center gap-4 p-4 transition-transform hover:-translate-y-0.5">
                  <div
                    className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border-2 border-[var(--border-ink)] ${study.mediaTone}`}
                  >
                    {study.icon}
                  </div>
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="truncate font-subheading text-base font-bold text-primary">
                          {study.title}
                        </h3>
                        <p className="font-mono text-xs text-secondary">
                          {study.paradigm}
                        </p>
                      </div>
                      <Badge className="shrink-0 font-mono">
                        {study.challengesCleared}/{study.challengesTotal}
                      </Badge>
                    </div>
                    <div
                      role="progressbar"
                      aria-valuenow={percent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      className="h-2.5 w-full overflow-hidden rounded-full border-2 border-[var(--border-ink)] bg-[var(--surface-muted)]"
                    >
                      <div
                        className="h-full transition-all duration-300"
                        style={{
                          width: `${percent}%`,
                          backgroundColor: study.progressAccent,
                        }}
                      />
                    </div>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}