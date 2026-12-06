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
  LayoutGrid,
  Route,
  Trophy,
  Zap,
} from "lucide-react";
import { HeroSection } from "@/components/home/HeroSection";
import { MiniHanoiPreview } from "@/components/home/MiniHanoiPreview";
import {
  LabIllustration,
  type LabIllustrationKind,
} from "@/components/ui/LabIllustration";
import type { CaseStudySlug } from "@/core/types/dsa.types";

interface InteractiveLabItem {
  slug: CaseStudySlug;
  kind: LabIllustrationKind;
  title: string;
  topic: string;
  level: string;
  xp: number;
  tag: "Featured" | "New";
  completed?: boolean;
  headerBg: string;
  iconBg: string;
  challengesCleared: number;
  challengesTotal: number;
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
}

const INTERACTIVE_LABS: InteractiveLabItem[] = [
  {
    slug: "stack-parking",
    kind: "stack",
    title: "Stack Garage",
    topic: "LIFO mechanics",
    level: "Beginner",
    xp: 120,
    tag: "Featured",
    completed: true,
    headerBg: "bg-accent-lavender",
    iconBg: "bg-accent-lavender",
    challengesCleared: 3,
    challengesTotal: 3,
    icon: Car,
  },
  {
    slug: "queue-parking",
    kind: "queue",
    title: "Queue Lane",
    topic: "FIFO flow",
    level: "Beginner",
    xp: 100,
    tag: "New",
    headerBg: "bg-accent-yellow",
    iconBg: "bg-accent-yellow",
    challengesCleared: 2,
    challengesTotal: 3,
    icon: Route,
  },
  {
    slug: "binary-tree",
    kind: "tree",
    title: "Binary Tree",
    topic: "Tree traversal",
    level: "Medium",
    xp: 240,
    tag: "Featured",
    headerBg: "bg-accent-pink",
    iconBg: "bg-accent-pink",
    challengesCleared: 2,
    challengesTotal: 3,
    icon: Binary,
  },
  {
    slug: "bst",
    kind: "bst",
    title: "Search Tree / BST",
    topic: "Fast lookup",
    level: "Medium",
    xp: 280,
    tag: "New",
    headerBg: "bg-accent-mint",
    iconBg: "bg-accent-mint",
    challengesCleared: 1,
    challengesTotal: 3,
    icon: GitFork,
  },
  {
    slug: "hanoi",
    kind: "hanoi",
    title: "Towers of Hanoi",
    topic: "Recursive thinking",
    level: "Advanced",
    xp: 350,
    tag: "New",
    headerBg: "bg-accent-lavender",
    iconBg: "bg-accent-lavender",
    challengesCleared: 1,
    challengesTotal: 3,
    icon: Disc3,
  },
];

const QUICK_ACCESS_LINKS = [
  {
    title: "Dashboard",
    copy: "Track mastery, XP, and study streaks.",
    href: "/dashboard",
    iconBg: "bg-accent-yellow",
    icon: LayoutGrid,
  },
  {
    title: "Challenge Arena",
    copy: "Solve 15 guided challenges.",
    href: "/challenges",
    iconBg: "bg-accent-pink",
    icon: Zap,
  },
  {
    title: "Leaderboard",
    copy: "Compare scores and saved work.",
    href: "/leaderboard",
    iconBg: "bg-accent-lavender",
    icon: Trophy,
  },
] as const;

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
    <div className="space-y-9">
      <HeroSection
        onLaunchLab={handleLaunchLab}
        onEnterArena={handleEnterArena}
        previewSlot={<MiniHanoiPreview />}
      />

      {/* Interactive Labs Section */}
      <section
        id="case-studies-grid"
        className="scroll-mt-20 space-y-3.5"
        aria-label="Interactive Labs"
      >
        <div className="flex items-baseline gap-2.5">
          <h2 className="font-display text-2xl font-bold text-primary">
            Interactive Labs
          </h2>
          <span className="font-mono text-xs text-secondary">5 labs</span>
          <Link
            href="/challenges"
            className="ml-auto font-mono text-xs font-medium text-primary underline"
          >
            See all
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {INTERACTIVE_LABS.map((lab) => {
            const TopicIcon = lab.icon;
            const percent = Math.round(
              (lab.challengesCleared / lab.challengesTotal) * 100
            );

            return (
              <Link
                key={lab.slug}
                href={`/case-studies/${lab.slug}`}
                className="group flex flex-col overflow-hidden rounded-[18px] border-[2.5px] border-ink bg-surface shadow-brutal-md transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-brutal-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
              >
                {/* Illustrated Header */}
                <div
                  className={`relative h-36 border-b-2 border-ink ${lab.headerBg}`}
                >
                  <span
                    className={`absolute left-2.5 top-2.5 z-10 rounded-full border-[1.5px] border-ink px-2.5 py-0.5 font-mono text-[11px] font-bold text-on-accent shadow-brutal-sm ${
                      lab.tag === "New" ? "bg-accent-mint" : "bg-accent-pink"
                    }`}
                  >
                    {lab.tag}
                  </span>

                  {lab.completed && (
                    <span className="absolute right-2.5 top-2.5 z-10 rounded-full border-[1.5px] border-ink bg-accent-mint px-2.5 py-0.5 font-mono text-[11px] font-bold text-on-accent">
                      Completed
                    </span>
                  )}

                  <LabIllustration kind={lab.kind} />
                </div>

                {/* Card Body */}
                <div className="flex flex-1 flex-col justify-between p-3.5">
                  <div>
                    <h3 className="font-display text-base font-bold text-primary">
                      {lab.title}
                    </h3>
                    <div className="mt-1.5 flex items-center gap-2 text-xs text-secondary">
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-[1.5px] border-ink text-on-accent ${lab.iconBg}`}
                      >
                        <TopicIcon className="h-3 w-3" aria-hidden={true} />
                      </span>
                      <span className="truncate font-sans">{lab.topic}</span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-end justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-sans text-secondary">
                          Challenges cleared
                        </span>
                        <strong className="font-mono text-[11px] font-bold text-primary">
                          {lab.challengesCleared} / {lab.challengesTotal}
                        </strong>
                      </div>
                      <div
                        role="progressbar"
                        aria-valuenow={percent}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`${lab.title} challenges cleared`}
                        className="h-1.5 w-full overflow-hidden rounded-full border border-ink bg-canvas"
                      >
                        <div
                          className="h-full bg-accent-mint transition-all duration-300"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>

                    <div className="shrink-0 text-right font-mono text-xs leading-tight">
                      <span className="block text-secondary">{lab.level}</span>
                      <strong className="font-bold text-primary">
                        {lab.xp} XP
                      </strong>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Quick Access Section */}
      <section className="space-y-3.5" aria-label="Quick Access">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-2xl font-bold text-primary">
            Quick Access
          </h2>
          <Link
            href="/dashboard"
            className="font-mono text-xs font-medium text-primary underline"
          >
            See all
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
          {QUICK_ACCESS_LINKS.map((item) => {
            const ItemIcon = item.icon;
            return (
              <Link
                key={item.title}
                href={item.href}
                className="flex min-h-[88px] items-center gap-3 rounded-[17px] border-[2.5px] border-ink bg-surface p-3.5 shadow-brutal-md transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-brutal-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
              >
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-ink text-on-accent ${item.iconBg}`}
                >
                  <ItemIcon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <strong className="block truncate font-display text-sm font-bold text-primary">
                    {item.title}
                  </strong>
                  <p className="mt-0.5 truncate font-sans text-xs text-secondary">
                    {item.copy}
                  </p>
                </div>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}

