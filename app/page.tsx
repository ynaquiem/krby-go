"use client";

import { useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Binary,
  Car,
  Disc3,
  GitFork,
  Route,
} from "lucide-react";
import { HeroSection } from "@/components/home/HeroSection";
import { MiniHanoiPreview } from "@/components/home/MiniHanoiPreview";
import {
  ONBOARDING_COMPLETE_EVENT,
  openNicknameModal,
  readStoredProfile,
} from "@/components/layout/WelcomeNicknameModal";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { MediaCard } from "@/components/ui/MediaCard";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { ProgressCard } from "@/components/ui/ProgressCard";
import { SectionHeader } from "@/components/ui/SectionHeader";
import type { CaseStudySlug } from "@/types/dsa.types";

interface CaseStudyOverview {
  slug: CaseStudySlug;
  title: string;
  subtitle: string;
  paradigm: string;
  tagVariant: "yellow" | "mint" | "pink" | "lavender";
  mediaTone: "lavender" | "yellow" | "coral";
  progressAccent: "indigo" | "yellow" | "sky";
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
    tagVariant: "yellow",
    mediaTone: "lavender",
    progressAccent: "indigo",
    complexity: "O(1)",
    challengesTotal: 3,
    challengesCleared: 0,
    icon: <Car className="h-16 w-16 text-on-accent" aria-hidden="true" />,
  },
  {
    slug: "queue-parking",
    title: "Queue Parking",
    subtitle: "First in, first out single-lane dispatch",
    paradigm: "FIFO",
    tagVariant: "mint",
    mediaTone: "yellow",
    progressAccent: "yellow",
    complexity: "O(1)",
    challengesTotal: 3,
    challengesCleared: 0,
    icon: <Route className="h-16 w-16 text-on-accent" aria-hidden="true" />,
  },
  {
    slug: "binary-tree",
    title: "Binary Tree",
    subtitle: "Preorder, inorder, and postorder traversals",
    paradigm: "Traversals",
    tagVariant: "pink",
    mediaTone: "lavender",
    progressAccent: "sky",
    complexity: "O(N)",
    challengesTotal: 3,
    challengesCleared: 0,
    icon: <Binary className="h-16 w-16 text-on-accent" aria-hidden="true" />,
  },
  {
    slug: "bst",
    title: "Search Tree (BST)",
    subtitle: "Ordered key insertion, search, and deletion",
    paradigm: "Ordered Tree",
    tagVariant: "lavender",
    mediaTone: "yellow",
    progressAccent: "indigo",
    complexity: "O(log N)",
    challengesTotal: 3,
    challengesCleared: 0,
    icon: <GitFork className="h-16 w-16 text-on-accent" aria-hidden="true" />,
  },
  {
    slug: "hanoi",
    title: "Towers of Hanoi",
    subtitle: "Recursive disk transfer in 2^N - 1 moves",
    paradigm: "Recursion",
    tagVariant: "pink",
    mediaTone: "coral",
    progressAccent: "sky",
    complexity: "O(2^N)",
    challengesTotal: 3,
    challengesCleared: 0,
    icon: <Disc3 className="h-16 w-16 text-on-accent" aria-hidden="true" />,
  },
];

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
    const profile = readStoredProfile();

    // Returning visitor: scroll directly to #case-studies-grid (TC-14)
    if (profile?.onboarded) {
      scrollToCaseStudies();
      return;
    }

    // New visitor: open nickname modal once, then scroll after dsa:onboarding-complete
    const handleComplete = () => {
      window.removeEventListener(ONBOARDING_COMPLETE_EVENT, handleComplete);
      window.requestAnimationFrame(() => {
        scrollToCaseStudies();
      });
    };

    window.addEventListener(ONBOARDING_COMPLETE_EVENT, handleComplete, { once: true });
    openNicknameModal("welcome");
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
        <SectionHeader
          title="Interactive Case Studies"
          actionLabel="All 15 Challenges"
          actionHref="/challenges"
        />
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {CASE_STUDIES.map((study) => {
            const percent = Math.round(
              (study.challengesCleared / study.challengesTotal) * 100
            );
            return (
              <MediaCard
                key={study.slug}
                tag={study.paradigm}
                tagVariant={study.tagVariant}
                title={study.title}
                subtitle={study.subtitle}
                mediaTone={study.mediaTone}
                media={study.icon}
                meta={<Badge mono>{study.complexity}</Badge>}
              >
                <ProgressBar
                  value={percent}
                  accent={study.progressAccent}
                  label={`${study.title} challenges cleared (${study.challengesCleared} of ${study.challengesTotal})`}
                />
                <div className="flex flex-wrap gap-2 pt-1">
                  <Link href={`/case-studies/${study.slug}`} className="flex-1">
                    <Button
                      size="sm"
                      variant="surface"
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
              </MediaCard>
            );
          })}
        </div>
      </section>

      <section className="space-y-4" aria-label="Challenge Mastery by Module">
        <SectionHeader
          title="Challenge Mastery by Module"
          actionLabel="Open Arena"
          actionHref="/challenges"
        />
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
                <ProgressCard
                  thumbnail={study.icon}
                  title={study.title}
                  subtitle={study.paradigm}
                  caption={`${study.challengesCleared} of ${study.challengesTotal} challenges`}
                  percent={percent}
                  accent={study.progressAccent}
                />
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}