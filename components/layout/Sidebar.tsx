'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Binary,
  Car,
  Compass,
  Disc3,
  GitFork,
  LayoutDashboard,
  Route,
  Swords,
  Trophy,
} from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';

interface SidebarProps {
  isOpen: boolean;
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

export function Sidebar({ isOpen }: SidebarProps) {
  const pathname = usePathname();

  if (!isOpen) return null;

  return (
    <aside className="flex min-h-screen w-[250px] shrink-0 flex-col border-r-[3px] border-ink bg-surface font-sans text-primary">
      {/* Brand Header */}
      <div className="border-b-[3px] border-ink px-5 py-4">
        <Link
          href="/"
          className="font-display text-xl font-bold tracking-tight text-primary"
        >
          DSA.LAB
        </Link>
      </div>

      {/* Navigation Links */}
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
                  className={`flex min-h-[44px] items-center gap-3 rounded-xl border-2 border-ink px-3 py-2 text-sm font-semibold shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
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
                  className={`flex min-h-[44px] items-center gap-3 rounded-xl border-2 border-ink px-3 py-2 text-sm font-semibold shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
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

      {/* Theme Toggle Footer */}
      <div className="border-t-[3px] border-ink p-4">
        <ThemeToggle />
      </div>
    </aside>
  );
}