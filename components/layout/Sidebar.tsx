'use client';

import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Binary,
  Car,
  ChevronLeft,
  ChevronRight,
  Compass,
  Disc3,
  GitFork,
  LayoutDashboard,
  Menu,
  Pencil,
  Plus,
  Route,
  Search,
  Swords,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { AvatarBadge } from '@/components/ui/AvatarBadge';
import { LabIllustration, type LabIllustrationKind } from '@/components/ui/LabIllustration';
// Added: sends the x-client-id header so the API can set isYou on our rows.
import { useLearnerProgress } from '@/hooks/useLearnerProgress';
import { fetchWithClientId } from '@/lib/apiClient';
import { ThemeToggle } from './ThemeToggle';
import {
  WelcomeNicknameModal,
  openNicknameModal,
  readStoredProfile,
  subscribeProfileStore,
  useHydrated,
} from './WelcomeNicknameModal';

export interface SidebarProps {
  isOpen: boolean;
  onClose?: () => void;
  nickname?: string;
  onProfileClick?: () => void;
}

const TOTAL_CHALLENGES_PER_LAB = 3;
const PLAYER_PROFILE_STORAGE_KEY = 'dsa_player_profile_v1';

const NAV_GROUPS = [
  {
    heading: 'Explore',
    links: [
      { label: 'Overview Hub', href: '/', icon: Compass },
      { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
      { label: 'Challenge Arena', href: '/challenges', icon: Swords },
      { label: 'Leaderboard', href: '/leaderboard', icon: Trophy },
      { label: 'Meet the Team', href: '/team', icon: Users },
    ],
  },
  {
    heading: 'Interactive Labs',
    links: [
      { label: 'Stack Garage', href: '/case-studies/stack-parking', icon: Car },
      { label: 'Queue Lane', href: '/case-studies/queue-parking', icon: Route },
      { label: 'Binary Tree', href: '/case-studies/binary-tree', icon: Binary },
      { label: 'Search Tree (BST)', href: '/case-studies/bst', icon: GitFork },
      { label: 'Towers of Hanoi', href: '/case-studies/hanoi', icon: Disc3 },
    ],
  },
];

const LATEST_LEARNED: {
  slug: string;
  kind: LabIllustrationKind;
  title: string;
  topic: string;
  tone: string;
}[] = [
  {
    slug: 'stack-parking',
    kind: 'stack',
    title: 'Stack Garage',
    topic: 'LIFO mechanics',
    tone: 'bg-accent-lavender',
  },
  {
    slug: 'bst',
    kind: 'bst',
    title: 'Search Tree / BST',
    topic: 'Fast lookup',
    tone: 'bg-accent-mint',
  },
  {
    slug: 'binary-tree',
    kind: 'tree',
    title: 'Binary Tree',
    topic: 'Tree traversal',
    tone: 'bg-accent-pink',
  },
];

interface PillIndicator {
  top: number;
  height: number;
  visible: boolean;
  animate: boolean;
}
// Added: replaces the hardcoded Maya Chen / Noah Kim / You rows with live data.
// Avatar colours are assigned by rank, since the API has no colour field.
const AVATAR_BGS = ['bg-accent-pink', 'bg-accent-lavender', 'bg-accent-yellow'];

// Fields we read from each row of GET /api/challenge-scores.
interface ChallengeScoreRow {
  playerName?: string;
  xpEarned?: number;
  isYou?: boolean;
}

// Shape of one rendered row in the Top Learners widget.
interface TopLearner {
  rank: string;
  name: string;
  initials: string;
  xp: string;
  bg: string;
  isYou: boolean;
}

interface StoredCompletionEntry {
  challengeId?: string;
  labSlug?: string;
}

function readStoredCompletions(): StoredCompletionEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(PLAYER_PROFILE_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return [];
    const record = parsed as Record<string, unknown>;
    const list =
      (Array.isArray(record.challengeCompletions) && record.challengeCompletions) ||
      (Array.isArray(record.completions) && record.completions) ||
      [];
    return list.filter((entry): entry is StoredCompletionEntry =>
      Boolean(entry && typeof entry === 'object')
    );
  } catch {
    return [];
  }
}

// Sums xpEarned per playerName (clientId is stripped by the API), sorts by total XP,
// keeps the top 3 and labels the current learner's row "You".
function toTopLearners(rows: ChallengeScoreRow[]): TopLearner[] {
  const totals = new Map<string, { xp: number; isYou: boolean }>();
  for (const row of rows) {
    const name = row.playerName?.trim();
    if (!name) continue;
    const entry = totals.get(name) ?? { xp: 0, isYou: false };
    entry.xp += typeof row.xpEarned === 'number' ? row.xpEarned : 0;
    entry.isYou = entry.isYou || row.isYou === true;
    totals.set(name, entry);
  }
  return [...totals.entries()]
    .sort(([, a], [, b]) => b.xp - a.xp)
    .slice(0, 3)
    .map(([name, { xp, isYou }], i) => ({
      rank: String(i + 1),
      name: isYou ? 'You' : name,
      initials: name.slice(0, 2).toUpperCase(),
      xp: `${xp.toLocaleString('en-US')} XP`,
      bg: AVATAR_BGS[i % AVATAR_BGS.length],
      isYou,
    }));
}

export function Sidebar({
  isOpen,
  onClose,
  nickname,
  onProfileClick,
}: SidebarProps) {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const navRef = useRef<HTMLElement | null>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const hasMeasuredRef = useRef(false);

  const [activeIndicator, setActiveIndicator] = useState<PillIndicator>({
    top: 0,
    height: 42,
    visible: false,
    animate: false,
  });

  const [hoverIndicator, setHoverIndicator] = useState<PillIndicator>({
    top: 0,
    height: 42,
    visible: false,
    animate: false,
  });

  const isHydrated = useHydrated();
  const storedProfile = useSyncExternalStore(
    subscribeProfileStore,
    readStoredProfile,
    () => null
  );

  useEffect(() => {
    if (!isOpen) return;

    const updateActiveIndicator = (shouldAnimate: boolean) => {
      const activeEl = linkRefs.current[pathname];
      if (!activeEl) {
        setActiveIndicator((prev) => ({ ...prev, visible: false }));
        return;
      }

      setActiveIndicator({
        top: activeEl.offsetTop,
        height: activeEl.offsetHeight,
        visible: true,
        animate: shouldAnimate,
      });
    };

    updateActiveIndicator(hasMeasuredRef.current);
    hasMeasuredRef.current = true;

    const navEl = navRef.current;
    if (!navEl || typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(() => updateActiveIndicator(true));
    observer.observe(navEl);
    return () => observer.disconnect();
  }, [pathname, isCollapsed, isOpen]);

  if (!isOpen) return null;

  const activeName =
    nickname ?? (storedProfile?.onboarded ? storedProfile.playerName : undefined);
  const activeSeed = storedProfile?.avatarSeed ?? 'default-seed';

  const handleProfileAction = (mode: 'welcome' | 'rename') => {
    if (onProfileClick) {
      onProfileClick();
      return;
    }
    openNicknameModal(mode);
  };

  const handleLinkMouseEnter = (href: string) => {
    if (href === pathname) {
      setHoverIndicator((prev) => ({ ...prev, visible: false }));
      return;
    }

    const hoveredEl = linkRefs.current[href];
    if (!hoveredEl) return;

    setHoverIndicator((prev) => ({
      top: hoveredEl.offsetTop,
      height: hoveredEl.offsetHeight,
      visible: true,
      animate: prev.visible,
    }));
  };

  const handleNavMouseLeave = () => {
    setHoverIndicator((prev) => ({ ...prev, visible: false, animate: false }));
  };

  return (
    <>
      {/* Mobile Backdrop */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className="fixed inset-0 z-30 bg-black/50 transition-opacity duration-200 md:hidden"
      />

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex shrink-0 flex-col border-r-2 border-ink bg-surface pb-5 pt-7 font-sans text-primary shadow-brutal-lg transition-[width] duration-200 md:static md:min-h-full md:shadow-none ${
          isCollapsed ? 'w-20 px-3' : 'w-[225px] px-4'
        }`}
      >
        {/* Brand Header */}
        <div
          className={`flex items-center pb-6 ${
            isCollapsed ? 'justify-center' : 'justify-between px-2'
          }`}
        >
          <Link
            href="/"
            onClick={onClose}
            aria-label="KRBY.GO Home"
            className="min-w-0 shrink-0 rounded-lg font-display text-2xl font-bold leading-none tracking-tight text-primary transition hover:opacity-80 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
          >
            {isCollapsed ? (
              <>
                <span>K</span>
                <span className="text-accent-indigo">.</span>
              </>
            ) : (
              <>
                <span>KRBY</span>
                <span className="text-accent-indigo">.</span>
                <span>GO</span>
                <span className="text-accent-coral">.</span>
              </>
            )}
          </Link>

          {/* Desktop Collapse Button */}
          <button
            type="button"
            onClick={() => setIsCollapsed((prev) => !prev)}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-surface-muted text-primary shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-accent-yellow/40 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo md:flex"
          >
            {isCollapsed ? (
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>

          {/* Mobile Drawer Close Button */}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation menu"
              className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-ink bg-surface-muted text-primary shadow-brutal-sm transition hover:bg-accent-yellow/40 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo md:hidden"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Grouped Navigation Links */}
        <nav
          ref={navRef}
          onMouseLeave={handleNavMouseLeave}
          aria-label="Sidebar Navigation"
          className="relative flex flex-1 flex-col gap-5 overflow-y-auto pb-1 pr-1"
        >
          {/* Gliding Hover Highlight Pill */}
          <div
            aria-hidden="true"
            style={{
              transform: `translateY(${hoverIndicator.top}px)`,
              height: `${hoverIndicator.height}px`,
            }}
            className={`pointer-events-none absolute left-0 right-1 top-0 z-[1] rounded-full border-2 border-ink/25 bg-surface-muted/70 ${
              hoverIndicator.animate
                ? 'transition-[transform,height,opacity] duration-200 ease-out'
                : 'transition-opacity duration-150'
            } ${hoverIndicator.visible ? 'opacity-100' : 'opacity-0'}`}
          />

          {/* Gliding Active Pill */}
          <div
            aria-hidden="true"
            style={{
              transform: `translateY(${activeIndicator.top}px)`,
              height: `${activeIndicator.height}px`,
            }}
            className={`pointer-events-none absolute left-0 right-1 top-0 z-[2] rounded-full border-2 border-ink bg-surface-muted shadow-brutal-sm ${
              activeIndicator.animate
                ? 'transition-[transform,height,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
                : ''
            } ${activeIndicator.visible ? 'opacity-100' : 'opacity-0'}`}
          />

          {NAV_GROUPS.map((group, groupIdx) => (
            <div
              key={group.heading}
              className={`flex flex-col gap-1.5 ${
                isCollapsed && groupIdx > 0 ? 'border-t-2 border-ink/15 pt-3' : ''
              }`}
            >
              {!isCollapsed && (
                <p className="px-3 font-mono text-xs font-bold tracking-wider text-secondary uppercase">
                  {group.heading}
                </p>
              )}
              {group.links.map(({ label, href, icon: Icon }) => {
                const isActive = pathname === href;
                return (
                  <Link
                    key={href}
                    ref={(el) => {
                      linkRefs.current[href] = el;
                    }}
                    href={href}
                    onClick={onClose}
                    onMouseEnter={() => handleLinkMouseEnter(href)}
                    title={isCollapsed ? label : undefined}
                    aria-label={isCollapsed ? label : undefined}
                    aria-current={isActive ? 'page' : undefined}
                    className={`group relative z-10 flex min-h-[42px] items-center rounded-full border-2 border-transparent py-2 font-subheading text-sm font-semibold leading-5 text-primary transition-colors duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo ${
                      isCollapsed ? 'justify-center px-0' : 'gap-2.5 px-3'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 stroke-[2.2] transition-transform duration-200 ${
                        isActive
                          ? 'scale-105 text-primary'
                          : 'text-secondary group-hover:scale-110 group-hover:text-primary'
                      }`}
                      aria-hidden="true"
                    />
                    {!isCollapsed && (
                      <span className="truncate transition-transform duration-200 group-hover:translate-x-0.5">
                        {label}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Bottom Profile Pill & Theme Toggle */}
        <div className="mt-auto space-y-2.5 pt-4">
          {!isHydrated ? (
            <div
              aria-busy="true"
              className="h-14 w-full animate-pulse rounded-2xl border-2 border-ink/30 bg-surface-muted"
            >
              <span className="sr-only">Loading profile</span>
            </div>
          ) : activeName ? (
            isCollapsed ? (
              <button
                type="button"
                onClick={() => handleProfileAction('rename')}
                aria-label={`Player ${activeName} — Edit nickname`}
                title={`${activeName} (Edit nickname)`}
                className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-ink bg-canvas shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-surface-muted/70 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
              >
                <AvatarBadge seed={activeSeed} name={activeName} size="sm" />
              </button>
            ) : (
              <div className="flex min-h-[54px] items-center justify-between gap-2 rounded-2xl border-2 border-ink bg-canvas px-2.5 py-1.5 shadow-brutal-sm transition hover:bg-surface-muted/50">
                <div className="flex min-w-0 items-center gap-2.5">
                  <AvatarBadge seed={activeSeed} name={activeName} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate font-subheading text-sm font-bold leading-5 text-primary">
                      {activeName}
                    </p>
                    <p className="truncate font-sans text-xs text-secondary">
                      Player profile
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleProfileAction('rename')}
                  aria-label="Edit nickname"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-surface text-primary transition hover:-translate-y-0.5 hover:bg-accent-yellow hover:text-on-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )
          ) : (
            <button
              type="button"
              onClick={() => handleProfileAction('welcome')}
              aria-label="Choose a nickname"
              className={`group flex min-h-[54px] w-full items-center rounded-2xl border-2 border-ink bg-canvas text-left text-primary shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-surface-muted/70 active:translate-x-0 active:translate-y-0 active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo ${
                isCollapsed ? 'justify-center px-0' : 'gap-2.5 px-2.5 py-1.5'
              }`}
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-accent-lime text-on-accent transition-transform duration-200 group-hover:scale-105">
                <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
              </span>
              {!isCollapsed && (
                <div className="min-w-0 flex-1">
                  <span className="block truncate font-subheading text-sm font-bold text-primary">
                    Choose a nickname
                  </span>
                  <span className="block truncate font-sans text-xs text-secondary">
                    Set up your player profile
                  </span>
                </div>
              )}
            </button>
          )}

          <ThemeToggle collapsed={isCollapsed} />
        </div>
      </aside>
    </>
  );
}

function RightRail({
  playerName,
  avatarSeed,
}: {
  playerName: string;
  avatarSeed: string;
}) {
  // Added: live top learners. Empty until the fetch succeeds, which shows the empty state.
  const [topLearners, setTopLearners] = useState<TopLearner[]>([]);
  const [completions, setCompletions] = useState<StoredCompletionEntry[]>([]);
  // fetchWithClientId(url, clientId, init) takes the client id as its 2nd argument.
  const { clientId } = useLearnerProgress().profile;

  useEffect(() => {
    const syncCompletions = () => {
      setCompletions(readStoredCompletions());
    };
    syncCompletions();
    const unsubscribe = subscribeProfileStore(syncCompletions);
    window.addEventListener('storage', syncCompletions);
    return () => {
      unsubscribe();
      window.removeEventListener('storage', syncCompletions);
    };
  }, [clientId]);

  const progressBySlug = useMemo(() => {
    const counts = new Map<string, Set<string>>();

    for (const c of completions) {
      const slug =
        c.labSlug?.trim() ||
        c.challengeId
          ?.replace(/-(beginner|intermediate|advanced|boss)-\d+$/, '')
          .replace(/-\d+$/, '');
      if (!slug) continue;
      if (!counts.has(slug)) counts.set(slug, new Set());
      counts.get(slug)!.add(c.challengeId ?? `${slug}-${counts.get(slug)!.size + 1}`);
    }

    return (slug: string) => {
      const done = counts.get(slug)?.size ?? 0;
      return Math.min(100, Math.round((done / TOTAL_CHALLENGES_PER_LAB) * 100));
    };
  }, [completions]);

  const hanoiProgress = progressBySlug('hanoi');

  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        const res = await fetchWithClientId('/api/challenge-scores', clientId, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const rows: unknown = await res.json();
        setTopLearners(toTopLearners(Array.isArray(rows) ? rows : []));
      } catch {
        // Network or server error: keep showing the empty state.
      }
    })();
    return () => controller.abort();
  }, [clientId]);

  return (
    <aside
      aria-label="Player Progress & Top Learners"
      className="hidden w-[310px] shrink-0 flex-col gap-6 border-l-2 border-ink bg-surface px-5 py-6 xl:flex"
    >
      {/* Profile Header */}
      <div className="flex items-center gap-3 rounded-2xl p-1.5 transition hover:bg-surface-muted/60">
        <AvatarBadge seed={avatarSeed} name={playerName} size="md" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-display text-sm font-bold text-primary">
            {playerName}
          </h2>
          <p className="truncate font-sans text-xs text-secondary">
            Keep the momentum going
          </p>
        </div>
        <span
          aria-label="Online"
          className="h-2.5 w-2.5 shrink-0 rounded-full border border-ink bg-[#62da83]"
        />
      </div>

      {/* Latest Learned */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h3 className="font-display text-lg font-bold text-primary">
            Latest Learned
          </h3>
          <Link
            href="/"
            className="rounded-md px-1.5 py-0.5 font-mono text-[10px] font-medium text-primary underline transition hover:bg-surface-muted hover:text-accent-indigo"
          >
            See all
          </Link>
        </div>

        {/* Featured Latest Card */}
        <Link
          href="/case-studies/hanoi"
          className="group block overflow-hidden rounded-2xl border-[2.5px] border-ink bg-surface-muted shadow-brutal-md transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-surface hover:shadow-brutal-lg"
        >
          <div className="relative h-32 border-b-2 border-ink bg-accent-coral">
            <span className="absolute left-2.5 top-2.5 z-10 rounded-full border border-ink bg-accent-pink px-2.5 py-0.5 font-mono text-[10px] font-bold text-on-accent shadow-brutal-sm">
              Featured
            </span>
            <LabIllustration kind="hanoi" />
          </div>
          <div className="space-y-2 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-bold text-primary transition-colors group-hover:text-accent-indigo">
                  Towers of Hanoi
                </p>
                <p className="truncate font-sans text-xs text-secondary">
                  Recursion · Part 04
                </p>
              </div>
              <span className="font-mono text-xs font-bold text-primary">
                {hanoiProgress}%
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full border border-ink bg-surface">
              <div
                className="h-full bg-accent-indigo transition-all"
                style={{ width: `${hanoiProgress}%` }}
              />
            </div>
          </div>
        </Link>

        {/* Compact Latest List */}
        <div className="space-y-2">
          {LATEST_LEARNED.map((item) => {
            const progress = progressBySlug(item.slug);
            return (
              <Link
                key={item.slug}
                href={`/case-studies/${item.slug}`}
                className="group flex items-center gap-2.5 rounded-xl border-2 border-ink bg-canvas p-1.5 transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-surface-muted/80 hover:shadow-brutal-sm"
              >
                <div
                  className={`h-12 w-16 shrink-0 overflow-hidden rounded-lg border border-ink ${item.tone}`}
                >
                  <LabIllustration
                    kind={item.kind}
                    className="h-full w-full scale-125 transition-transform duration-200 group-hover:scale-135"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-subheading text-xs font-bold text-primary transition-colors group-hover:text-accent-indigo">
                    {item.title}
                  </p>
                  <p className="truncate font-sans text-[11px] text-secondary">
                    {item.topic}
                  </p>
                  <div className="mt-1 flex items-center gap-1.5">
                    <div className="h-1 flex-1 overflow-hidden rounded-full border border-ink bg-surface">
                      <div
                        className="h-full bg-accent-yellow transition-all"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <span className="font-mono text-[10px] font-bold text-primary">
                      {progress}%
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Top Learners */}
      <section className="space-y-2">
        <div className="flex items-baseline justify-between">
          <h3 className="font-display text-lg font-bold text-primary">
            Top Learners
          </h3>
          <Link
            href="/leaderboard"
            className="rounded-md px-1.5 py-0.5 font-mono text-[10px] font-medium text-primary underline transition hover:bg-surface-muted hover:text-accent-indigo"
          >
            See all
          </Link>
        </div>

        {/* Empty state when the database returns no scores (or the request failed) */}
        {topLearners.length === 0 ? (
          <p className="px-1 py-3 font-sans text-xs text-secondary">No ranked learners yet</p>
        ) : (
        <div className="divide-y divide-ink/15">
          {topLearners.map((row) => (
            <div
              key={row.rank}
              className={`flex h-9 items-center gap-2 rounded-xl text-xs transition ${
                row.isYou
                  ? 'mt-1.5 border-2 border-ink bg-accent-lime px-2 text-on-accent hover:brightness-95'
                  : 'px-2 text-primary hover:bg-surface-muted/75'
              }`}
            >
              <span className="w-3 font-mono text-[10px] font-bold">{row.rank}</span>
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-ink font-mono text-[8px] font-bold text-on-accent ${row.bg}`}
              >
                {row.initials}
              </span>
              <span className="min-w-0 flex-1 truncate font-subheading font-semibold">
                {row.name}
              </span>
              <code className="font-mono text-[10px] font-bold">{row.xp}</code>
            </div>
          ))}
        </div>
        )}
      </section>
    </aside>
  );
}

const DESKTOP_MEDIA_QUERY = '(min-width: 768px)';

function subscribeDesktop(callback: () => void) {
  const mediaQuery = window.matchMedia(DESKTOP_MEDIA_QUERY);
  mediaQuery.addEventListener('change', callback);
  return () => mediaQuery.removeEventListener('change', callback);
}

function getDesktopSnapshot() {
  return window.matchMedia(DESKTOP_MEDIA_QUERY).matches;
}

function getDesktopServerSnapshot() {
  return true;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isDesktop = useSyncExternalStore(
    subscribeDesktop,
    getDesktopSnapshot,
    getDesktopServerSnapshot
  );
  const storedProfile = useSyncExternalStore(
    subscribeProfileStore,
    readStoredProfile,
    () => null
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const isOpen = isDesktop ? true : mobileOpen;
  const isOverviewHub = pathname === '/';
  const isTeamPage = pathname === '/team';
  const hideRightRail = isOverviewHub || isTeamPage;
  // Changed: was a hardcoded 'Alex Singh' fallback.
  const displayName = storedProfile?.playerName ?? 'Guest Learner';
  const displaySeed = storedProfile?.avatarSeed ?? 'default-seed';

  const handleSearchSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const q = searchQuery.trim().toLowerCase();
    if (!q) return;
    if (q.includes('stack')) router.push('/case-studies/stack-parking');
    else if (q.includes('queue')) router.push('/case-studies/queue-parking');
    else if (q.includes('bst') || q.includes('search')) router.push('/case-studies/bst');
    else if (q.includes('tree')) router.push('/case-studies/binary-tree');
    else if (q.includes('hanoi')) router.push('/case-studies/hanoi');
    else if (q.includes('leader')) router.push('/leaderboard');
    else if (q.includes('team')) router.push('/team');
    else router.push('/challenges');
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-backdrop px-0 py-0 md:px-6 md:py-7 lg:px-10">
      <style>{`
        @keyframes tabContentEnter {
          from {
            opacity: 0;
            transform: translateY(8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .tab-content-transition {
          animation: tabContentEnter 260ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        @media (prefers-reduced-motion: reduce) {
          .tab-content-transition {
            animation: none;
          }
        }
      `}</style>

      {/* Decorative Backdrop Shapes */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -left-36 top-[18%] hidden h-28 w-[460px] rotate-[14deg] rounded-full bg-accent-yellow opacity-90 md:block"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -right-40 bottom-[2%] hidden h-20 w-[390px] -rotate-[26deg] rounded-full border-[24px] border-accent-yellow opacity-90 md:block"
      />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-[1470px] flex-col bg-canvas md:min-h-[calc(100vh-5.5rem)] md:flex-row md:overflow-hidden md:rounded-[34px] md:border-[3px] md:border-ink md:shadow-brutal-xl">
        {/* Mobile Header */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b-[3px] border-ink bg-surface px-4 md:hidden">
          <Link
            href="/"
            className="font-display text-xl font-bold text-primary transition hover:opacity-80 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
          >
            <span>KRBY</span>
                <span className="text-accent-indigo">.</span>
                <span>GO</span>
                <span className="text-accent-coral">.</span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border-2 border-ink bg-surface-muted text-primary shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-accent-yellow/40 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        <Sidebar isOpen={isOpen} onClose={() => setMobileOpen(false)} />

        <main className="min-w-0 flex-1 overflow-y-auto p-4 md:p-7">
          {!hideRightRail && (
            <div className="mb-6 flex items-center gap-3">
              <Link
                href="/"
                aria-label="Back to Overview Hub"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-surface text-primary shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-accent-yellow/40"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </Link>
              <form
                onSubmit={handleSearchSubmit}
                className="flex h-10 flex-1 items-center rounded-full border-2 border-ink bg-surface px-4 transition hover:bg-surface-muted/50 focus-within:bg-canvas focus-within:shadow-brutal-sm"
              >
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search anything"
                  aria-label="Search labs and challenges"
                  className="w-full bg-transparent font-sans text-xs text-primary outline-none placeholder:text-secondary"
                />
                <Search className="h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
              </form>
            </div>
          )}

          <div key={pathname} className="tab-content-transition flex min-h-full flex-col">
            {children}
          </div>
        </main>

        {!hideRightRail && (
          <RightRail playerName={displayName} avatarSeed={displaySeed} />
        )}
      </div>

      <footer className="relative z-10 mt-4 hidden text-center text-xs font-medium tracking-normal text-secondary [font-family:var(--font-jakarta),sans-serif] md:block">
        {"\u00A9 2026 KRBY.GO. All rights reserved."}
      </footer>

      <WelcomeNicknameModal />
    </div>
  );
}