'use client';

import React, { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Binary,
  Car,
  Compass,
  Disc3,
  GitFork,
  LayoutDashboard,
  Menu,
  Route,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';

export interface SidebarProps {
  isOpen: boolean;
  onClose?: () => void;
}

const HUB_LINKS = [
  { label: 'Overview Hub', href: '/', icon: Compass },
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Challenge Arena', href: '/challenges', icon: Swords },
  { label: 'Leaderboard', href: '/leaderboard', icon: Trophy },
];

const LAB_LINKS = [
  { label: 'Stack Garage', href: '/case-studies/stack-parking', icon: Car },
  { label: 'Queue Lane', href: '/case-studies/queue-parking', icon: Route },
  { label: 'Binary Tree', href: '/case-studies/binary-tree', icon: Binary },
  { label: 'Search Tree (BST)', href: '/case-studies/bst', icon: GitFork },
  { label: 'Towers of Hanoi', href: '/case-studies/hanoi', icon: Disc3 },
];

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();

  if (!isOpen) return null;

  return (
    <>
      <div
        onClick={onClose}
        aria-hidden="true"
        className="fixed inset-0 z-30 bg-black/50 md:hidden"
      />

      <aside className="fixed inset-y-0 left-0 z-40 flex w-[250px] shrink-0 flex-col border-r-[3px] border-ink bg-surface font-sans text-primary shadow-brutal-lg md:static md:min-h-screen md:shadow-none">
        <div className="flex items-center justify-between border-b-[3px] border-ink px-5 py-4">
          <Link
            href="/"
            onClick={onClose}
            className="font-display text-xl font-bold tracking-tight text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
          >
            DSA.LAB
          </Link>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation menu"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border-2 border-ink bg-surface-muted text-primary shadow-brutal-sm transition active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo md:hidden"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>

        <nav aria-label="Sidebar Navigation" className="flex-1 space-y-5 overflow-y-auto p-4">
          <div>
            <p className="mb-2 px-1 font-mono text-xs font-bold tracking-wider text-secondary uppercase">
              Platform
            </p>
            <div className="space-y-2">
              {HUB_LINKS.map(({ label, href, icon: Icon }) => {
                const isActive = pathname === href;
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={onClose}
                    className={`flex min-h-[44px] items-center gap-3 rounded-xl border-2 border-ink px-3 py-2 text-sm font-semibold shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo ${
                      isActive
                        ? 'bg-accent-lime text-on-accent'
                        : 'bg-surface text-primary hover:bg-surface-muted'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="border-t-2 border-ink pt-4">
            <p className="mb-2 px-1 font-mono text-xs font-bold tracking-wider text-secondary uppercase">
              Data Structures
            </p>
            <div className="space-y-2">
              {LAB_LINKS.map(({ label, href, icon: Icon }) => {
                const isActive = pathname === href;
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={onClose}
                    className={`flex min-h-[44px] items-center gap-3 rounded-xl border-2 border-ink px-3 py-2 text-sm font-semibold shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo ${
                      isActive
                        ? 'bg-accent-lime text-on-accent'
                        : 'bg-surface text-primary hover:bg-surface-muted'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </nav>

        <div className="border-t-[3px] border-ink p-4">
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
    <div className="flex min-h-screen flex-col md:flex-row">
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b-[3px] border-ink bg-surface px-4 md:hidden">
        <Link
          href="/"
          className="font-display text-xl font-bold tracking-tight text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
        >
          DSA.LAB
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation menu"
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border-2 border-ink bg-accent-lime text-on-accent shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>

      <Sidebar isOpen={isOpen} onClose={() => setMobileOpen(false)} />

      <main className="min-w-0 flex-1 p-4 md:p-6">{children}</main>
    </div>
  );
}