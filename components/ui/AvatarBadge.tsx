import React from 'react';
import { avatarFromSeed } from '@/core/dsa/playerProfile';

export interface AvatarBadgeProps {
  seed: string;
  name: string;
  size?: 'sm' | 'md';
  label?: string;
}

type AvatarShape = 'circle' | 'square' | 'diamond';

const SHAPES: readonly AvatarShape[] = ['circle', 'square', 'diamond'];

const ACCENT_FILLS: readonly string[] = [
  'bg-accent-lime',
  'bg-accent-mint',
  'bg-accent-yellow',
  'bg-accent-sky',
  'bg-accent-lavender',
  'bg-accent-coral',
];

const SIZE_CLASSES: Record<'sm' | 'md', { box: string; diamondBox: string; text: string }> = {
  sm: {
    box: 'h-8 w-8',
    diamondBox: 'h-7 w-7',
    text: 'text-xs',
  },
  md: {
    box: 'h-10 w-10',
    diamondBox: 'h-9 w-9',
    text: 'text-sm',
  },
};

export function AvatarBadge({ seed, name, size = 'md', label }: AvatarBadgeProps) {
  const { variantIndex, initials } = avatarFromSeed(seed, name);

  const shape = SHAPES[variantIndex % SHAPES.length];
  const fillClass = ACCENT_FILLS[Math.floor(variantIndex / SHAPES.length) % ACCENT_FILLS.length];
  const sizing = SIZE_CLASSES[size];

  const isDecorative = !label;
  const a11yProps = isDecorative
    ? { 'aria-hidden': true as const }
    : { role: 'img' as const, 'aria-label': label };

  if (shape === 'diamond') {
    return (
      <span
        {...a11yProps}
        className={`relative inline-flex shrink-0 items-center justify-center ${sizing.box}`}
      >
        <span
          className={`flex rotate-45 items-center justify-center rounded-md border-2 border-ink shadow-brutal-sm ${fillClass} ${sizing.diamondBox}`}
        >
          <span
            className={`-rotate-45 select-none font-display font-extrabold leading-none tracking-tight text-on-accent ${sizing.text}`}
          >
            {initials}
          </span>
        </span>
      </span>
    );
  }

  const shapeRadiusClass = shape === 'circle' ? 'rounded-full' : 'rounded-xl';

  return (
    <span
      {...a11yProps}
      className={`inline-flex shrink-0 select-none items-center justify-center border-2 border-ink font-display font-extrabold leading-none tracking-tight text-on-accent shadow-brutal-sm ${shapeRadiusClass} ${fillClass} ${sizing.box} ${sizing.text}`}
    >
      {initials}
    </span>
  );
}