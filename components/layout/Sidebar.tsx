'use client';

import React, { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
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
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import { AvatarBadge } from '@/components/ui/AvatarBadge';
import { ThemeToggle } from './ThemeToggle';
import {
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

const NAV_LINKS = [
  { label: 'Overview Hub', href: '/', icon: Compass },
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Challenge Arena', href: '/challenges', icon: Swords },
  { label: 'Leaderboard', href: '/leaderboard', icon: Trophy },
  { label: 'Stack Garage', href: '/case-studies/stack-parking', icon: Car },
  { label: 'Queue Lane', href: '/case-studies/queue-parking', icon: Route },
  { label: 'Binary Tree', href: '/case-studies/binary-tree', icon: Binary },
  { label: 'Search Tree (BST)', href: '/case-studies/bst', icon: GitFork },
  { label: 'Towers of Hanoi', href: '/case-studies/hanoi', icon: Disc3 },
];

export function Sidebar({
  isOpen,
  onClose,
  nickname,
  onProfileClick,
}: SidebarProps) {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const isHydrated = useHydrated();
  const storedProfile = useSyncExternalStore(
    subscribeProfileStore,
    readStoredProfile,
    () => null
  );

  if (!isOpen) return null;

  const activeName = nickname ?? (storedProfile?.onboarded ? storedProfile.playerName : undefined);
  const activeSeed = storedProfile?.avatarSeed ?? 'default-seed';

  const handleProfileAction = (mode: 'welcome' | 'rename') => {
    if (onProfileClick) {
      onProfileClick();
      return;
    }
    openNicknameModal(mode);
  };

  return (
    <>
      {/* Mobile Backdrop */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className="fixed inset-0 z-30 bg-black/50 md:hidden"
      />

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex shrink-0 flex-col border-r-[2px] border-ink bg-surface pb-5 pt-7 font-sans text-primary shadow-brutal-lg transition-[width] duration-200 md:static md:min-h-full md:shadow-none ${
          isCollapsed ? 'w-20 px-3' : 'w-60 px-5'
        }`}
      >
        {/* Brand Header */}
        <div
          className={`flex items-center pb-4 ${
            isCollapsed ? 'justify-center' : 'justify-between px-2'
          }`}
        >
          <Link
            href="/"
            onClick={onClose}
            aria-label="DSA.LAB Home"
            className="font-display text-2xl font-bold leading-6 tracking-tight text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
          >
            {isCollapsed ? (
              <>
                <span>D</span>
                <span className="text-indigo-500">.</span>
              </>
            ) : (
              <>
                <span>DSA</span>
                <span className="text-indigo-500">.</span>
                <span>LAB</span>
                <span className="text-red-400">.</span>
              </>
            )}
          </Link>

          {/* Desktop Collapse Button */}
          <button
            type="button"
            onClick={() => setIsCollapsed((prev) => !prev)}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden h-8 w-8 items-center justify-center rounded-full border-2 border-ink bg-surface-muted text-primary shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo md:flex"
          >
            {isCollapsed ? (
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          {/* Mobile Drawer Close Button */}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation menu"
              className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-ink bg-surface-muted text-primary shadow-brutal-sm transition active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo md:hidden"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Profile Pill Under Logo (Desktop Expanded, Desktop Collapsed, & Mobile Drawer) */}
        <div className="pb-5">
          {!isHydrated ? (
            <div
              aria-busy="true"
              className="h-12 w-full animate-pulse rounded-2xl border-2 border-ink/30 bg-surface-muted"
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
                className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-ink bg-surface-muted shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
              >
                <AvatarBadge seed={activeSeed} name={activeName} size="sm" />
              </button>
            ) : (
              <div className="flex min-h-[48px] items-center justify-between gap-2 rounded-2xl border-2 border-ink bg-surface-muted px-2.5 py-1.5 shadow-brutal-sm">
                <div className="flex min-w-0 items-center gap-2.5">
                  <AvatarBadge seed={activeSeed} name={activeName} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate font-subheading text-xs font-bold leading-4 text-primary">
                      {activeName}
                    </p>
                    <p className="truncate font-mono text-[10px] text-secondary">
                      Player active
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleProfileAction('rename')}
                  aria-label="Edit nickname"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-surface text-primary transition hover:bg-accent-yellow hover:text-on-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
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
              className={`group flex min-h-[48px] w-full items-center rounded-2xl border-2 border-ink bg-accent-lime text-left text-on-accent shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0 active:translate-y-0 active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo ${
                isCollapsed ? 'justify-center px-0' : 'gap-2.5 px-2.5 py-1.5'
              }`}
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-surface text-primary">
                <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
              </span>
              {!isCollapsed && (
                <span className="min-w-0 flex-1 truncate font-subheading text-xs font-bold">
                  Choose a nickname
                </span>
              )}
            </button>
          )}
        </div>

        {/* Unified Navigation Links */}
        <nav
          aria-label="Sidebar Navigation"
          className="flex flex-1 flex-col gap-1 overflow-y-auto"
        >
          {NAV_LINKS.map(({ label, href, icon: Icon }) => {
            const isActive = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                onClick={onClose}
                title={isCollapsed ? label : undefined}
                aria-label={isCollapsed ? label : undefined}
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-10 items-center rounded-full border-[1.6px] py-2 font-subheading text-xs font-semibold leading-5 text-primary transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo ${
                  isCollapsed ? 'justify-center px-0' : 'gap-2.5 px-3'
                } ${
                  isActive
                    ? 'border-ink bg-surface-muted shadow-brutal-sm'
                    : 'border-transparent hover:bg-surface-muted/60'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0 stroke-[1.75]" aria-hidden="true" />
                {!isCollapsed && <span className="truncate">{label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Theme Toggle */}
        <div className="mt-auto pt-4">
          <ThemeToggle />
        </div>
      </aside>
    </>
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
  const isDesktop = useSyncExternalStore(
    subscribeDesktop,
    getDesktopSnapshot,
    getDesktopServerSnapshot
  );
  const [mobileOpen, setMobileOpen] = useState(false);

  const isOpen = isDesktop ? true : mobileOpen;

  return (
    <div className="mx-auto flex min-h-screen max-w-[1680px] flex-col bg-canvas md:my-5 md:min-h-[calc(100vh-2.5rem)] md:w-[calc(100%-2.5rem)] md:flex-row md:overflow-hidden md:rounded-[28px] md:border-[3px] md:border-ink md:shadow-brutal-xl">
      {/* Mobile Header */}
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b-[3px] border-ink bg-surface px-4 md:hidden">
        <Link
          href="/"
          className="font-display text-xl font-bold text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
        >
          <span>DSA</span>
          <span className="text-indigo-500">.</span>
          <span>LAB</span>
          <span className="text-red-400">.</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation menu"
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border-2 border-ink bg-surface-muted text-primary shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>

      <Sidebar isOpen={isOpen} onClose={() => setMobileOpen(false)} />

      <main className="min-w-0 flex-1 p-4 md:p-6">{children}</main>
    </div>
  );
}