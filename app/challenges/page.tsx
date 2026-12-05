"use client";

import { useMemo, useState } from "react";
import { Binary, Car, Disc3, GitFork, Layers, Route, Trophy } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { ChallengeCard } from "@/components/ui/ChallengeCard";
import type { CaseStudySlug, ChallengeSpec } from "@/components/ui/ChallengeCard";

const CHALLENGE_SPECS: ChallengeSpec[] = [
  // Stack Parking (3)
  {
    id: "stack-01",
    caseStudy: "stack-parking",
    difficulty: "Beginner",
    title: "Alley Exit Clearance",
    prompt:
      "Retrieve the target vehicle parked behind blocking cars using temporary lane pushes.",
    targetSummary: "Depart target vehicle and restore remaining cars in LIFO order.",
    xpReward: 100,
  },
  {
    id: "stack-02",
    caseStudy: "stack-parking",
    difficulty: "Intermediate",
    title: "Reverse Fleet Order",
    prompt:
      "Invert the arrival sequence of four cars in the main alley using auxiliary stack transfers.",
    targetSummary: "Main lane matches exact reversed vehicle sequence.",
    xpReward: 150,
  },
  {
    id: "stack-03",
    caseStudy: "stack-parking",
    difficulty: "Advanced",
    title: "Overflow Guard Dispatch",
    prompt:
      "Process a tight arrival and departure schedule without triggering stack overflow.",
    targetSummary: "Zero REJECTED actions across all scheduled arrivals.",
    xpReward: 250,
  },

  // Queue Parking (3)
  {
    id: "queue-01",
    caseStudy: "queue-parking",
    difficulty: "Beginner",
    title: "First-In Toll Dispatch",
    prompt:
      "Enqueue incoming vehicles and clear the exit barrier strictly in FIFO arrival order.",
    targetSummary: "All queued vehicles depart in arrival order.",
    xpReward: 100,
  },
  {
    id: "queue-02",
    caseStudy: "queue-parking",
    difficulty: "Intermediate",
    title: "Circular Wrap-Around",
    prompt:
      "Reuse freed front slots in a bounded lane without false full rejections.",
    targetSummary: "Complete 6 arrivals and 4 departures within a 4-slot lane.",
    xpReward: 150,
  },
  {
    id: "queue-03",
    caseStudy: "queue-parking",
    difficulty: "Advanced",
    title: "Priority Interleave Drain",
    prompt:
      "Cycle front vehicles through the temporary lane to dispatch express vehicles first.",
    targetSummary: "Depart express vehicles before standard fleet entries.",
    xpReward: 250,
  },

  // Binary Tree (3)
  {
    id: "binary-tree-01",
    caseStudy: "binary-tree",
    difficulty: "Beginner",
    title: "Inorder Sequence Builder",
    prompt:
      "Traverse every node following strict Left, Root, Right order without skipping subtrees.",
    targetSummary: "Match canonical INORDER visited sequence.",
    xpReward: 100,
  },
  {
    id: "binary-tree-02",
    caseStudy: "binary-tree",
    difficulty: "Intermediate",
    title: "Preorder Root-First Trace",
    prompt:
      "Visit parent nodes prior to descending into left and right child branches.",
    targetSummary: "Match canonical PREORDER visited sequence.",
    xpReward: 150,
  },
  {
    id: "binary-tree-03",
    caseStudy: "binary-tree",
    difficulty: "Advanced",
    title: "Postorder Leaf Sweep",
    prompt:
      "Evaluate all leaf and subtree descendants before visiting each ancestor node.",
    targetSummary: "Match canonical POSTORDER visited sequence.",
    xpReward: 250,
  },

  // Binary Search Tree (3)
  {
    id: "bst-01",
    caseStudy: "bst",
    difficulty: "Beginner",
    title: "Balanced Key Insertion",
    prompt:
      "Insert keys into an empty BST so every left descendant is smaller and right is larger.",
    targetSummary: "Build a valid height-2 BST preserving search invariants.",
    xpReward: 100,
  },
  {
    id: "bst-02",
    caseStudy: "bst",
    difficulty: "Intermediate",
    title: "Inorder Successor Swap",
    prompt:
      "Remove an internal node with two children by promoting its minimum right-subtree key.",
    targetSummary: "Delete target key while keeping inorder traversal strictly sorted.",
    xpReward: 150,
  },
  {
    id: "bst-03",
    caseStudy: "bst",
    difficulty: "Advanced",
    title: "Skewed Tree Repair",
    prompt:
      "Re-insert keys from a degenerate chain to minimize maximum search depth.",
    targetSummary: "Reduce tree height to ceil(log2(N + 1)).",
    xpReward: 250,
  },

  // Towers of Hanoi (3)
  {
    id: "hanoi-01",
    caseStudy: "hanoi",
    difficulty: "Beginner",
    title: "Two-Disk Warmup",
    prompt:
      "Transfer a 2-disk stack from Rod A to Rod C in the theoretical minimum 3 moves.",
    targetSummary: "All disks on Rod C in 3 legal moves.",
    xpReward: 100,
  },
  {
    id: "hanoi-02",
    caseStudy: "hanoi",
    difficulty: "Intermediate",
    title: "Three-Disk Optimal Solve",
    prompt:
      "Move all 3 disks from Rod A to Rod C in 7 moves without placing a larger disk on a smaller one.",
    targetSummary: "All disks on Rod C in 7 legal moves.",
    xpReward: 150,
  },
  {
    id: "hanoi-03",
    caseStudy: "hanoi",
    difficulty: "Advanced",
    title: "Four-Disk Recursive Cascade",
    prompt:
      "Execute the complete 15-move recursive decomposition for a 4-disk tower.",
    targetSummary: "All 4 disks on Rod C in 15 legal moves.",
    xpReward: 250,
  },
];

type GroupMode = "difficulty" | "topic";
type TopicFilter = "all" | CaseStudySlug;

const TOPIC_CHIPS: {
  slug: TopicFilter;
  label: string;
  accent: "yellow" | "lavender" | "pink" | "mint";
  icon: React.ReactNode;
}[] = [
  { slug: "all", label: "All", accent: "yellow", icon: <Layers className="h-4 w-4" aria-hidden="true" /> },
  { slug: "stack-parking", label: "Stack Parking", accent: "yellow", icon: <Car className="h-4 w-4" aria-hidden="true" /> },
  { slug: "queue-parking", label: "Queue Parking", accent: "lavender", icon: <Route className="h-4 w-4" aria-hidden="true" /> },
  { slug: "binary-tree", label: "Binary Tree", accent: "pink", icon: <Binary className="h-4 w-4" aria-hidden="true" /> },
  { slug: "bst", label: "Search Tree (BST)", accent: "mint", icon: <GitFork className="h-4 w-4" aria-hidden="true" /> },
  { slug: "hanoi", label: "Towers of Hanoi", accent: "pink", icon: <Disc3 className="h-4 w-4" aria-hidden="true" /> },
];

const DIFFICULTY_ORDER: ChallengeSpec["difficulty"][] = [
  "Beginner",
  "Intermediate",
  "Advanced",
];

const TOPIC_ORDER: { slug: CaseStudySlug; title: string }[] = [
  { slug: "stack-parking", title: "Stack Parking (LIFO)" },
  { slug: "queue-parking", title: "Queue Parking (FIFO)" },
  { slug: "binary-tree", title: "Binary Tree Traversals" },
  { slug: "bst", title: "Binary Search Tree (BST)" },
  { slug: "hanoi", title: "Towers of Hanoi (Recursion)" },
];

export default function GuidedChallengeArenaPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTopic, setSelectedTopic] = useState<TopicFilter>("all");
  const [groupBy, setGroupBy] = useState<GroupMode>("difficulty");

  const completedMap: Record<string, { movesUsed?: number | null }> = {};
  const completedCount = Object.keys(completedMap).length;
  const completionPercent = Math.round((completedCount / CHALLENGE_SPECS.length) * 100);

  const indexedChallenges = useMemo(
    () =>
      CHALLENGE_SPECS.map((spec, idx) => ({
        spec,
        number: idx + 1,
      })),
    []
  );

  const filteredChallenges = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return indexedChallenges.filter(({ spec }) => {
      const matchesTopic = selectedTopic === "all" || spec.caseStudy === selectedTopic;
      const matchesQuery =
        !q ||
        spec.title.toLowerCase().includes(q) ||
        spec.prompt.toLowerCase().includes(q) ||
        spec.targetSummary.toLowerCase().includes(q) ||
        spec.difficulty.toLowerCase().includes(q);
      return matchesTopic && matchesQuery;
    });
  }, [indexedChallenges, searchQuery, selectedTopic]);

  const groupedSections = useMemo(() => {
    if (groupBy === "difficulty") {
      return DIFFICULTY_ORDER.map((diff) => ({
        key: diff,
        title: `${diff} Tier`,
        items: filteredChallenges.filter(({ spec }) => spec.difficulty === diff),
      })).filter((group) => group.items.length > 0);
    }

    return TOPIC_ORDER.map(({ slug, title }) => ({
      key: slug,
      title,
      items: filteredChallenges.filter(({ spec }) => spec.caseStudy === slug),
    })).filter((group) => group.items.length > 0);
  }, [filteredChallenges, groupBy]);

  return (
    <div className="space-y-8">
      <Card variant="heavy" accentTop="lavender" className="space-y-5">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-[var(--accent-lavender)] text-on-accent">SCR-07</Badge>
              <Badge className="inline-flex items-center gap-1 bg-[var(--accent-mint)] text-on-accent">
                <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                {completedCount} / {CHALLENGE_SPECS.length} Solved
              </Badge>
            </div>
            <h1 className="font-display text-3xl text-primary sm:text-4xl">
              Guided Challenge Arena
            </h1>
            <p className="max-w-2xl text-sm text-secondary sm:text-base">
              Select any of the 15 structured challenges below to launch its case study
              directly in Guided Challenge mode with automated grading and XP tracking.
            </p>
          </div>

          <div
            role="group"
            aria-label="Group challenges by"
            className="inline-flex self-start rounded-full border-2 border-ink bg-surface p-1"
          >
            <button
              type="button"
              aria-pressed={groupBy === "difficulty"}
              onClick={() => setGroupBy("difficulty")}
              className={`min-h-[44px] rounded-full px-4 font-subheading text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
                groupBy === "difficulty"
                  ? "bg-accent-yellow text-on-accent"
                  : "text-primary hover:bg-surface-muted"
              }`}
            >
              By Difficulty
            </button>
            <button
              type="button"
              aria-pressed={groupBy === "topic"}
              onClick={() => setGroupBy("topic")}
              className={`min-h-[44px] rounded-full px-4 font-subheading text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
                groupBy === "topic"
                  ? "bg-accent-yellow text-on-accent"
                  : "text-primary hover:bg-surface-muted"
              }`}
            >
              By Topic
            </button>
          </div>
        </div>

        <div className="space-y-2"><div className="flex justify-between font-mono text-xs font-semibold text-primary"><span>{completedCount} of {CHALLENGE_SPECS.length} challenges completed</span><span>{completionPercent}%</span></div><div className="h-3 w-full overflow-hidden rounded-full border-2 border-ink bg-surface-muted"><div className="h-full bg-[var(--accent-lavender)] transition-all" style={{ width: `${completionPercent}%` }} /></div></div>
      </Card>

      <div className="space-y-4">
        <label className="block space-y-1.5"><span className="font-subheading text-xs font-semibold text-secondary">Filter challenges by title, prompt, or difficulty</span><input type="search" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search challenges..." className="min-h-[44px] w-full rounded-xl border-2 border-ink bg-surface px-4 py-2 text-sm text-primary shadow-[3px_3px_0px_var(--ink)] focus:outline-none" /></label>
        <div className="flex flex-wrap gap-2.5" role="group" aria-label="Filter by case study">
          {TOPIC_CHIPS.map((chip) => (
            <button key={chip.slug} type="button" aria-pressed={selectedTopic === chip.slug} onClick={() => setSelectedTopic(chip.slug)} className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border-2 border-ink px-4 py-1.5 font-subheading text-xs font-semibold transition-all `}>{chip.icon}{chip.label}</button>
          ))}
        </div>
      </div>

      {groupedSections.length === 0 ? (
        <Card className="py-10 text-center">
          <p className="font-subheading text-lg font-semibold text-primary">
            No matching challenges found
          </p>
          <p className="mt-1 text-sm text-secondary">
            Try clearing your search filter or switching back to All case studies.
          </p>
        </Card>
      ) : (
        <div className="space-y-10">
          {groupedSections.map((section) => {
            const sectionSolved = section.items.filter(({ spec }) =>
              Boolean(completedMap[spec.id])
            ).length;
            return (
              <section
                key={section.key}
                className="space-y-4"
                aria-label={section.title}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-2xl text-primary">{section.title}</h2>
                  <Badge variant="default" className="font-mono">
                    {sectionSolved} / {section.items.length} cleared
                  </Badge>
                </div>

                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {section.items.map(({ spec, number }) => {
                    const record = completedMap[spec.id];
                    return (
                      <ChallengeCard
                        key={spec.id}
                        challenge={spec}
                        challengeNumber={number}
                        completed={Boolean(record)}
                        bestMoves={record?.movesUsed}
                      />
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}





