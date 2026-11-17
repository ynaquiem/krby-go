import type {
  CaseStudySlug,
  ChallengeSpec,
  LearnerProfile,
  ScoreSubmissionResult,
  ScoreUpsertStatus,
} from '@/core/types/dsa.types';
import { fetchWithSlowDetection } from '@/lib/apiClient';

export type CaseStudyDbType =
  | 'STACK_PARKING'
  | 'QUEUE_PARKING'
  | 'BINARY_TREE'
  | 'BST'
  | 'TOWERS_OF_HANOI';

export const SLUG_TO_CASE_STUDY: Record<CaseStudySlug, CaseStudyDbType> = {
  'stack-parking': 'STACK_PARKING',
  'queue-parking': 'QUEUE_PARKING',
  'binary-tree': 'BINARY_TREE',
  bst: 'BST',
  hanoi: 'TOWERS_OF_HANOI',
};

export function toCaseStudyType(slug: CaseStudySlug): CaseStudyDbType {
  return SLUG_TO_CASE_STUDY[slug];
}

export interface QueuedChallengeScorePayload {
  clientId: string;
  playerName: string;
  challengeId: string;
  challengeTitle: string;
  caseStudy: CaseStudySlug;
  difficulty: ChallengeSpec['difficulty'];
  xpEarned: number;
  movesUsed: number | null;
  durationSeconds: number;
}

export async function resendChallengeScorePayload(
  payload: QueuedChallengeScorePayload
): Promise<ScoreSubmissionResult | null> {
  try {
    const res = await fetchWithSlowDetection('/api/challenge-scores', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        clientId: payload.clientId,
        playerName: payload.playerName,
        challengeId: payload.challengeId,
        challengeTitle: payload.challengeTitle,
        caseStudy: toCaseStudyType(payload.caseStudy),
        difficulty: payload.difficulty,
        xpEarned: payload.xpEarned,
        movesUsed: payload.movesUsed,
        durationSeconds: payload.durationSeconds,
      }),
    });

    if (res.status === 200 || res.status === 201) {
      const json = (await res.json().catch(() => ({}))) as { status?: ScoreUpsertStatus };
      return { status: json.status ?? 'created', queuedOffline: false };
    }
  } catch {
    // Still offline or timed out
  }
  return null;
}

export async function publishChallengeScore(params: {
  profile: Pick<LearnerProfile, 'clientId' | 'playerName'>;
  challenge: ChallengeSpec;
  movesUsed?: number | null;
  durationSeconds?: number;
  onQueue?: (payload: QueuedChallengeScorePayload) => void;
}): Promise<ScoreSubmissionResult> {
  const durationSeconds = Math.max(0, Math.round(params.durationSeconds ?? 15));
  const movesUsed =
    typeof params.movesUsed === 'number' && Number.isFinite(params.movesUsed)
      ? Math.max(0, Math.round(params.movesUsed))
      : null;

  const payload: QueuedChallengeScorePayload = {
    clientId: params.profile.clientId,
    playerName: params.profile.playerName,
    challengeId: params.challenge.id,
    challengeTitle: params.challenge.title,
    caseStudy: params.challenge.caseStudy,
    difficulty: params.challenge.difficulty,
    xpEarned: params.challenge.xpReward,
    movesUsed,
    durationSeconds,
  };

  const sent = await resendChallengeScorePayload(payload);
  if (sent) {
    return sent;
  }

  params.onQueue?.(payload);
  return { status: 'created', queuedOffline: true };
}
