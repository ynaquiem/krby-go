import { NextRequest, NextResponse } from 'next/server';
import { CHALLENGE_CATALOG } from '@/core/dsa/challengeGrader';
import { toCaseStudyType } from '@/lib/submitChallengeScore';
import { db } from '@/server/db';
import { checkPostGuards } from '@/server/security';
import { upsertChallengeScore } from '@/server/upsertPersonalBest';
import {
  challengeScoreQuerySchema,
  challengeScoreSchema,
} from '@/server/validators';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function stripClientId<T extends { clientId?: string }>(row: T) {
  const { clientId: _omitted, ...publicFields } = row;
  void _omitted;
  return publicFields;
}

export async function POST(req: NextRequest) {
  const guardError = checkPostGuards(req);
  if (guardError) return guardError;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Malformed JSON body' }, { status: 400 });
  }

  const parsed = challengeScoreSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid payload', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const spec = CHALLENGE_CATALOG.find((c) => c.id === parsed.data.challengeId);
  if (!spec) {
    return NextResponse.json(
      { error: 'Unknown challengeId', details: { challengeId: parsed.data.challengeId } },
      { status: 400 }
    );
  }

  if (
    toCaseStudyType(spec.caseStudy) !== parsed.data.caseStudy ||
    spec.title !== parsed.data.challengeTitle ||
    spec.difficulty !== parsed.data.difficulty
  ) {
    return NextResponse.json(
      { error: 'Challenge metadata does not match catalog' },
      { status: 400 }
    );
  }

  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      { error: 'Database unavailable', fallback: true },
      { status: 503 }
    );
  }

  try {
    const result = await upsertChallengeScore({
      ...parsed.data,
      xpEarned: spec.xpReward,
      movesUsed: parsed.data.movesUsed ?? null,
    });
    const statusCode = result.status === 'created' ? 201 : 200;
    return NextResponse.json(
      { status: result.status, score: stripClientId(result.score) },
      { status: statusCode }
    );
  } catch (err) {
    console.error('[POST /api/challenge-scores] DB error:', err);
    return NextResponse.json(
      { error: 'Database unavailable', fallback: true },
      { status: 503 }
    );
  }
}

export async function GET(req: NextRequest) {
  const caseStudyParam = req.nextUrl.searchParams.get('caseStudy') ?? undefined;
  const challengeIdParam = req.nextUrl.searchParams.get('challengeId') ?? undefined;
  const difficultyParam = req.nextUrl.searchParams.get('difficulty') ?? undefined;
  const limitParam = req.nextUrl.searchParams.get('limit') ?? undefined;

  const parsedQuery = challengeScoreQuerySchema.safeParse({
    caseStudy: caseStudyParam || undefined,
    challengeId: challengeIdParam || undefined,
    difficulty: difficultyParam || undefined,
    limit: limitParam || undefined,
  });

  if (!parsedQuery.success) {
    return NextResponse.json(
      { error: 'Invalid query parameters', details: parsedQuery.error.flatten() },
      { status: 400 }
    );
  }

  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      { error: 'Database unavailable', fallback: true },
      { status: 503 }
    );
  }

  const requesterClientId = req.headers.get('x-client-id')?.trim() ?? '';

  try {
    const rows = await db.challengeScore.findMany({
      where: {
        ...(parsedQuery.data.caseStudy ? { caseStudy: parsedQuery.data.caseStudy } : {}),
        ...(parsedQuery.data.challengeId
          ? { challengeId: parsedQuery.data.challengeId }
          : {}),
        ...(parsedQuery.data.difficulty
          ? { difficulty: parsedQuery.data.difficulty }
          : {}),
      },
      orderBy: [
        { xpEarned: 'desc' },
        { durationSeconds: 'asc' },
        { createdAt: 'desc' },
      ],
      take: parsedQuery.data.limit,
    });
    const sanitized = rows.map((row) => ({
      ...stripClientId(row),
      isYou: Boolean(requesterClientId && row.clientId === requesterClientId),
    }));
    return NextResponse.json(sanitized, { status: 200 });
  } catch (err) {
    console.error('[GET /api/challenge-scores] DB error:', err);
    return NextResponse.json(
      { error: 'Database unavailable', fallback: true },
      { status: 503 }
    );
  }
}