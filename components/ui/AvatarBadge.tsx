'use client';

import React from 'react';
import { avatarFromSeed } from '@/core/dsa/playerProfile';

export interface AvatarBadgeProps {
  seed: string;
  name?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarBadgeProps['size']>, string> = {
  sm: 'h-7 w-7 text-xs',
  md: 'h-9 w-9 text-sm',
  lg: 'h-12 w-12 text-base',
};

const VARIANT_STYLES: Array<{ bg: string; fg: string }> = [
  { bg: 'var(--accent-yellow)', fg: 'var(--text-on-accent)' },
  { bg: 'var(--accent-indigo)', fg: 'var(--text-on-indigo, #ffffff)' },
  { bg: 'var(--accent-mint)', fg: 'var(--text-on-accent)' },
  { bg: 'var(--accent-coral)', fg: 'var(--text-on-accent)' },
  { bg: 'var(--accent-lavender)', fg: 'var(--text-on-accent)' },
];

export function AvatarBadge({
  seed,
  name = '',
  size = 'md',
  className = '',
}: AvatarBadgeProps) {
  const { initials, variantIndex } = avatarFromSeed(seed, name);
  const palette = VARIANT_STYLES[variantIndex % VARIANT_STYLES.length] ?? VARIANT_STYLES[0];
  const label = name ? `${name} avatar` : 'Player avatar';

  return (
    <span
      role="img"
      aria-label={label}
      style={{ backgroundColor: palette.bg, color: palette.fg }}
      className={`inline-flex shrink-0 select-none items-center justify-center rounded-full border-2 border-[var(--border-ink)] font-heading font-bold shadow-[2px_2px_0px_var(--border-ink)] ${SIZE_CLASSES[size]} ${className}`}
    >
      {initials}
    </span>
  );
}

export default AvatarBadge;
