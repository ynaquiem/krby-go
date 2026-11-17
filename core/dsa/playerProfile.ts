export const PLAYER_NAME_MIN = 2;
export const PLAYER_NAME_MAX = 24;

const NAME_PATTERN = /^[\p{L}\p{N}][\p{L}\p{N} _.#-]*$/u;
const GUEST_PATTERN = /^AlgoExplorer #\d{2}$/;

export type NameCheck =
  | { ok: true; name: string }
  | { ok: false; error: string };

export interface AvatarSeedOutput {
  variantIndex: number;
  initials: string;
}

export function normalizePlayerName(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

export function validatePlayerName(raw: string): NameCheck {
  const name = normalizePlayerName(raw);

  if (name.length < PLAYER_NAME_MIN) {
    return {
      ok: false,
      error: `Use at least ${PLAYER_NAME_MIN} characters.`,
    };
  }

  if (name.length > PLAYER_NAME_MAX) {
    return {
      ok: false,
      error: `Use at most ${PLAYER_NAME_MAX} characters.`,
    };
  }

  if (!NAME_PATTERN.test(name)) {
    return {
      ok: false,
      error: 'Use letters, numbers, spaces, and . _ - # only.',
    };
  }

  return { ok: true, name };
}

export function makeGuestName(rand: () => number = Math.random): string {
  return `AlgoExplorer #${Math.floor(10 + rand() * 90)}`;
}

export function makeAvatarSeed(rand: () => number = Math.random): string {
  let out = '';
  for (let i = 0; i < 8; i++) {
    out += Math.floor(rand() * 16).toString(16);
  }
  return out;
}

export function makeClientId(rand: () => number = Math.random): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(rand() * 16);
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

function fnv1a(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

export function avatarFromSeed(
  seed: string,
  playerName: string
): AvatarSeedOutput {
  const variantIndex = fnv1a(seed || 'seed');

  const initials = GUEST_PATTERN.test(playerName)
    ? 'AE'
    : playerName
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w.match(/[\p{L}\p{N}]/u)?.[0] ?? '')
        .join('')
        .toUpperCase() || '?';

  return { variantIndex, initials };
}