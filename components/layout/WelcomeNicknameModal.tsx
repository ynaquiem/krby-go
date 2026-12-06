'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import { Shuffle, Sparkles } from 'lucide-react';
import { AvatarBadge } from '@/components/ui/AvatarBadge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/ToastProvider';
import {
  makeAvatarSeed,
  makeClientId,
  makeGuestName,
  PLAYER_NAME_MAX,
  PLAYER_NAME_MIN,
  validatePlayerName,
} from '@/core/dsa/playerProfile';

export const PROFILE_STORAGE_KEY = 'dsa-lab:player-profile';
export const ONBOARDING_DISMISSED_KEY = 'dsa-lab:onboarding-dismissed';
export const OPEN_NICKNAME_MODAL_EVENT = 'dsa:open-nickname-modal';
export const PROFILE_UPDATED_EVENT = 'dsa:profile-updated';
export const ONBOARDING_COMPLETE_EVENT = 'dsa:onboarding-complete';

export interface StoredPlayerProfile {
  clientId: string;
  playerName: string;
  avatarSeed: string;
  onboarded: boolean;
}

const MODAL_MAX_CHARS = 20;

let cachedRaw: string | null = null;
let cachedParsed: StoredPlayerProfile | null = null;

export function readStoredProfile(): StoredPlayerProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    cachedParsed = raw ? (JSON.parse(raw) as StoredPlayerProfile) : null;
    return cachedParsed;
  } catch {
    return null;
  }
}

export function subscribeProfileStore(callback: () => void): () => void {
  const handler = () => callback();
  window.addEventListener('storage', handler);
  window.addEventListener(PROFILE_UPDATED_EVENT, handler);
  return () => {
    window.removeEventListener('storage', handler);
    window.removeEventListener(PROFILE_UPDATED_EVENT, handler);
  };
}

function subscribeHydration(): () => void {
  return () => {};
}

export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribeHydration,
    () => true,
    () => false
  );
}

export function openNicknameModal(mode: 'welcome' | 'rename' = 'rename') {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent(OPEN_NICKNAME_MODAL_EVENT, { detail: { mode } })
  );
}

export function WelcomeNicknameModal() {
  const pathname = usePathname();
  const isHydrated = useHydrated();
  const profile = useSyncExternalStore(
    subscribeProfileStore,
    readStoredProfile,
    () => null
  );
  const { showToast } = useToast();

  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<'welcome' | 'rename'>('welcome');
  const [draftName, setDraftName] = useState('');
  const [draftSeed, setDraftSeed] = useState(() => makeAvatarSeed());
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);

  const isTargetRoute =
    pathname?.startsWith('/case-studies') || pathname === '/challenges';

  // Auto-open once per tab on /case-studies/* or /challenges when not yet onboarded
  useEffect(() => {
    if (!isHydrated || !isTargetRoute) return;
    if (profile?.onboarded) return;

    const alreadyDismissed =
      window.sessionStorage.getItem(ONBOARDING_DISMISSED_KEY) === '1';
    if (alreadyDismissed) return;

    const frame = window.requestAnimationFrame(() => {
      setMode('welcome');
      setDraftName(profile?.playerName ?? '');
      setDraftSeed(profile?.avatarSeed ?? makeAvatarSeed());
      setError(null);
      setTouched(false);
      setIsOpen(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [isHydrated, isTargetRoute, profile]);

  // Listen for manual open requests (Sidebar pill or ChallengeStatusBanner "Edit name")
  useEffect(() => {
    const handleOpen = (event: Event) => {
      const detail = (event as CustomEvent<{ mode?: 'welcome' | 'rename' }>).detail;
      const current = readStoredProfile();
      setMode(detail?.mode ?? (current?.onboarded ? 'rename' : 'welcome'));
      setDraftName(current?.playerName ?? '');
      setDraftSeed(current?.avatarSeed ?? makeAvatarSeed());
      setError(null);
      setTouched(false);
      setIsOpen(true);
    };

    window.addEventListener(OPEN_NICKNAME_MODAL_EVENT, handleOpen);
    return () => window.removeEventListener(OPEN_NICKNAME_MODAL_EVENT, handleOpen);
  }, []);

  if (!isHydrated) return null;

  const validateDraft = (value: string): string | null => {
    const trimmed = value.replace(/\s+/g, ' ').trim();
    if (trimmed.length > MODAL_MAX_CHARS) {
      return `Use at most ${MODAL_MAX_CHARS} characters.`;
    }
    const check = validatePlayerName(value);
    return check.ok ? null : check.error;
  };

  const handleClose = () => {
    if (mode === 'welcome') {
      window.sessionStorage.setItem(ONBOARDING_DISMISSED_KEY, '1');
    }
    setIsOpen(false);
  };

  const handleContinueAsGuest = () => {
    const guestName = makeGuestName();
    const nextProfile: StoredPlayerProfile = {
      clientId: profile?.clientId ?? makeClientId(),
      playerName: guestName,
      avatarSeed: draftSeed,
      onboarded: true,
    };
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(nextProfile));
    window.sessionStorage.setItem(ONBOARDING_DISMISSED_KEY, '1');
    window.dispatchEvent(new Event(PROFILE_UPDATED_EVENT));
    window.dispatchEvent(
      new CustomEvent(ONBOARDING_COMPLETE_EVENT, { detail: nextProfile })
    );
    showToast(`Playing as ${guestName}`, 'info');
    setIsOpen(false);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setTouched(true);
    const validationError = validateDraft(draftName);
    if (validationError) {
      setError(validationError);
      return;
    }

    const check = validatePlayerName(draftName);
    if (!check.ok) {
      setError(check.error);
      return;
    }

    const nextProfile: StoredPlayerProfile = {
      clientId: profile?.clientId ?? makeClientId(),
      playerName: check.name,
      avatarSeed: draftSeed,
      onboarded: true,
    };

    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(nextProfile));
    window.sessionStorage.setItem(ONBOARDING_DISMISSED_KEY, '1');
    window.dispatchEvent(new Event(PROFILE_UPDATED_EVENT));
    window.dispatchEvent(
      new CustomEvent(ONBOARDING_COMPLETE_EVENT, { detail: nextProfile })
    );

    // NOTIF-06 toast feedback
    showToast(
      mode === 'rename'
        ? `Nickname updated to ${check.name}!`
        : `Welcome to DSA.LAB, ${check.name}!`,
      'success'
    );
    setIsOpen(false);
  };

  const previewName = draftName.trim() || 'AlgoExplorer #01';
  const charCount = draftName.trim().length;
  const maxAllowed = Math.min(PLAYER_NAME_MAX, MODAL_MAX_CHARS);

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={mode === 'rename' ? 'Edit Player Nickname' : 'Welcome to DSA.LAB!'}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <p className="font-sans text-sm text-secondary">
          {mode === 'rename'
            ? 'Update your leaderboard display name and reroll your deterministic avatar badge.'
            : 'Pick a player nickname for challenge runs, saved trees, and the Hall of Fame leaderboard.'}
        </p>

        {/* Live AvatarBadge Preview */}
        <div className="flex items-center justify-between gap-4 rounded-2xl border-2 border-ink bg-surface p-4 shadow-brutal-sm">
          <div className="flex min-w-0 items-center gap-3">
            <AvatarBadge seed={draftSeed} name={previewName} size="md" />
            <div className="min-w-0">
              <p className="truncate font-subheading text-base font-bold text-primary">
                {previewName}
              </p>
              <p className="font-mono text-xs text-secondary">
                Deterministic badge \u2022 Seed #{draftSeed.slice(0, 6)}
              </p>
            </div>
          </div>

          <Button
            type="button"
            size="sm"
            variant="surface"
            onClick={() => setDraftSeed(makeAvatarSeed())}
            leftIcon={<Shuffle className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            Reroll
          </Button>
        </div>

        {/* Nickname Input + Counter */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="player-nickname-input"
              className="font-subheading text-sm font-bold text-primary"
            >
              Player Nickname
            </label>
            <span
              className={`font-mono text-xs font-bold ${
                charCount > maxAllowed ? 'text-accent-coral' : 'text-secondary'
              }`}
            >
              {charCount}/{maxAllowed}
            </span>
          </div>

          <input
            id="player-nickname-input"
            type="text"
            autoFocus
            maxLength={maxAllowed}
            value={draftName}
            placeholder="e.g. BinaryWizard"
            onChange={(e) => {
              const next = e.target.value;
              setDraftName(next);
              if (touched) setError(validateDraft(next));
            }}
            onBlur={() => {
              setTouched(true);
              setError(validateDraft(draftName));
            }}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'nickname-error' : 'nickname-hint'}
            className="min-h-[44px] w-full rounded-xl border-2 border-ink bg-surface px-3.5 font-sans text-sm font-medium text-primary placeholder:text-secondary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
          />

          {error ? (
            <p id="nickname-error" role="alert" className="font-mono text-xs font-bold text-accent-coral">
              {error}
            </p>
          ) : (
            <p id="nickname-hint" className="font-mono text-xs text-secondary">
              {PLAYER_NAME_MIN}–{maxAllowed} characters. Letters, numbers, spaces, and . _ - # allowed.
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-end gap-2 border-t-2 border-ink/15 pt-4">
          {mode === 'welcome' && (
            <Button type="button" variant="ghost" onClick={handleContinueAsGuest}>
              Continue as Guest
            </Button>
          )}
          <Button
            type="submit"
            variant="primary" className="bg-[var(--accent-lime)] text-[var(--text-on-accent)]"
            leftIcon={<Sparkles className="h-4 w-4" aria-hidden="true" />}
          >
            {mode === 'rename' ? 'Save Nickname' : 'Start Exploring'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}