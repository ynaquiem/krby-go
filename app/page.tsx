"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Binary,
  Car,
  Disc3,
  GitFork,
  LayoutGrid,
  Route,
  Trophy,
  Target,
} from "lucide-react";
import { HeroSection } from "@/components/home/HeroSection";
import { MiniHanoiPreview } from "@/components/home/MiniHanoiPreview";
import { subscribeProfileStore } from "@/components/layout/WelcomeNicknameModal";
import {
  LabIllustration,
  type LabIllustrationKind,
} from "@/components/ui/LabIllustration";
import type { CaseStudySlug } from "@/core/types/dsa.types";

const PLAYER_PROFILE_STORAGE_KEY = "dsa_player_profile_v1";

interface InteractiveLabItem {
  slug: CaseStudySlug;
  kind: LabIllustrationKind;
  title: string;
  topic: string;
  level: string;
  xp: number;
  tag: "Featured" | "New";
  headerBg: string;
  iconBg: string;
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
    headerBg: "bg-accent-lavender",
    iconBg: "bg-accent-lavender",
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
    icon: Target,
  },
  {
    title: "Leaderboard",
    copy: "Compare scores and saved work.",
    href: "/leaderboard",
    iconBg: "bg-accent-lavender",
    icon: Trophy,
  },
] as const;

interface StoredCompletionEntry {
  challengeId?: string;
  labSlug?: string;
}

function readStoredCompletions(): StoredCompletionEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(PLAYER_PROFILE_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return [];
    const record = parsed as Record<string, unknown>;
    const list =
      (Array.isArray(record.challengeCompletions) && record.challengeCompletions) ||
      (Array.isArray(record.completions) && record.completions) ||
      [];
    return list.filter((entry): entry is StoredCompletionEntry =>
      Boolean(entry && typeof entry === "object")
    );
  } catch {
    return [];
  }
}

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
  const [completions, setCompletions] = useState<StoredCompletionEntry[]>([]);

  useEffect(() => {
    const syncCompletions = () => {
      setCompletions(readStoredCompletions());
    };
    syncCompletions();
    const unsubscribe = subscribeProfileStore(syncCompletions);
    window.addEventListener("storage", syncCompletions);
    return () => {
      unsubscribe();
      window.removeEventListener("storage", syncCompletions);
    };
  }, []);

  const clearedBySlug = useMemo(() => {
    const counts = new Map<string, Set<string>>();

    for (const c of completions) {
      const slug =
        c.labSlug?.trim() ||
        c.challengeId
          ?.replace(/-(beginner|intermediate|advanced|boss)-\d+$/, "")
          .replace(/-\d+$/, "");
      if (!slug) continue;
      if (!counts.has(slug)) counts.set(slug, new Set());
      counts
        .get(slug)!
        .add(c.challengeId ?? `${slug}-${counts.get(slug)!.size + 1}`);
    }

    return (slug: string, total: number) =>
      Math.min(total, counts.get(slug)?.size ?? 0);
  }, [completions]);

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
          <h2 className="font-display text-2xl font-bold tracking-tight text-primary">
            Interactive Labs
          </h2>
          <span className="font-mono text-sm font-semibold text-secondary">5 labs</span>
          <Link
            href="/challenges"
            className="ml-auto font-mono text-sm font-semibold text-primary underline underline-offset-4"
          >
            See all
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {INTERACTIVE_LABS.map((lab, index) => {
            const TopicIcon = lab.icon;
            const cleared = clearedBySlug(lab.slug, lab.challengesTotal);
            const isCompleted = cleared >= lab.challengesTotal;
            const percent = Math.round((cleared / lab.challengesTotal) * 100);

            return (
              <Link
                key={lab.slug}
                href={`/case-studies/${lab.slug}`}
                className={`group flex flex-col overflow-hidden rounded-[18px] border-[2.5px] border-ink bg-surface shadow-brutal-md transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-brutal-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo ${index < 3 ? "lg:col-span-2" : "lg:col-span-3"}`}
              >
                {/* Illustrated Header */}
                <div
                  className={`relative h-36 border-b-2 border-ink ${lab.headerBg}`}
                >
                  <span
                    className={`absolute left-3 top-3 z-10 rounded-full border-[1.5px] border-ink px-3 py-0.5 font-mono text-xs font-bold text-on-accent shadow-brutal-sm ${
                      isCompleted
                        ? "bg-accent-lime"
                        : lab.tag === "New"
                          ? "bg-accent-mint"
                          : "bg-accent-pink"
                    }`}
                  >
                    {isCompleted ? "Completed" : lab.tag}
                  </span>

                  <LabIllustration kind={lab.kind} />
                </div>

                {/* Card Body */}
                <div className="flex flex-1 flex-col justify-between p-3.5">
                  <div>
                    <h3 className="font-display text-base font-bold text-primary">
                      {lab.title}
                    </h3>
                    <div className="mt-1.5 flex items-center gap-2 text-sm text-secondary">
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
                      <div className="flex items-center justify-between gap-2 text-[13px]">
                        <span className="font-sans text-secondary">
                          Challenges cleared
                        </span>
                        <strong className="font-mono text-[13px] font-bold text-primary">
                          {cleared} / {lab.challengesTotal}
                        </strong>
                      </div>
                      <div
                        role="progressbar"
                        aria-valuenow={percent}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`${lab.title} challenges cleared`}
                        className="h-2 w-full overflow-hidden rounded-full border-[1.5px] border-ink bg-canvas"
                      >
                        <div
                          className="h-full bg-accent-indigo transition-all duration-300"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>

                    <div className="shrink-0 text-right font-mono text-[13px] leading-snug">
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
          <h2 className="font-display text-2xl font-bold tracking-tight text-primary">
            Quick Access
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {QUICK_ACCESS_LINKS.map((item) => {
            const ItemIcon = item.icon;
            return (
              <Link
                key={item.title}
                href={item.href}
                className={`group flex min-h-[96px] items-center justify-between gap-4 rounded-[18px] border-[2.5px] border-ink px-5 py-4 text-on-accent shadow-brutal-md transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-brutal-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo ${item.iconBg}`}
              >
                <div className="min-w-0 flex-1">
                  <strong className="block truncate font-display text-base font-bold tracking-tight text-on-accent">
                    {item.title}
                  </strong>
                  <p className="mt-1 truncate font-sans text-sm font-medium text-on-accent/85">
                    {item.copy}
                  </p>
                </div>
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-surface text-primary transition-transform group-hover:scale-105">
                  <ItemIcon className="h-5 w-5" aria-hidden="true" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}