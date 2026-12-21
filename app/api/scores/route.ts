import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/server/db';
import { upsertHanoiScore } from '@/server/upsertPersonalBest';
import { scoreQuerySchema, scoreSchema } from '@/server/validators';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BODY_BYTES = 20_000;

function stripClientId<T extends { clientId?: string }>(row: T) {
  const { clientId: _omitted, ...publicFields } = row;
  void _omitted;
  return publicFields;
}

export async function POST(req: NextRequest) {
  const rawLength = Number(req.headers.get('content-length') ?? '0');
  if (Number.isFinite(rawLength) && rawLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: 'Payload too large' }, { status: 413 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Malformed JSON body' }, { status: 400 });
  }

  const parsed = scoreSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid payload', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { diskCount, movesUsed, durationSeconds } = parsed.data;
  const minMoves = 2 ** diskCount - 1;
  const minSeconds = Math.ceil(minMoves * 0.15);

  if (movesUsed < minMoves) {
    return NextResponse.json(
      { error: 'Impossible move count for this disk configuration' },
      { status: 400 }
    );
  }

  if (durationSeconds < minSeconds) {
    return NextResponse.json(
      { error: 'Submission completed unrealistically fast' },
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
    const result = await upsertHanoiScore({
      ...parsed.data,
      optimalMoves: minMoves,
    });
    const statusCode = result.status === 'created' ? 201 : 200;
    return NextResponse.json(
      { status: result.status, score: stripClientId(result.score) },
      { status: statusCode }
    );
  } catch (err) {
    console.error('[POST /api/scores] DB error:', err);
    return NextResponse.json(
      { error: 'Database unavailable', fallback: true },
      { status: 503 }
    );
  }
}

export async function GET(req: NextRequest) {
  const diskCountParam = req.nextUrl.searchParams.get('diskCount') ?? undefined;
  const parsedQuery = scoreQuerySchema.safeParse({
    diskCount: diskCountParam || undefined,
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
    const scores = await db.hanoiScore.findMany({
      where: parsedQuery.data.diskCount
        ? { diskCount: parsedQuery.data.diskCount }
        : undefined,
      orderBy: [{ movesUsed: 'asc' }, { durationSeconds: 'asc' }],
      take: 10,
    });
    const sanitized = scores.map((row) => ({
      ...stripClientId(row),
      isYou: Boolean(requesterClientId && row.clientId === requesterClientId),
    }));
    return NextResponse.json(sanitized, { status: 200 });
  } catch (err) {
    console.error('[GET /api/scores] DB error:', err);
    return NextResponse.json(
      { error: 'Database unavailable', fallback: true },
      { status: 503 }
    );
  }
}