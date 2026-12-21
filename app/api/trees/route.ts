import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/server/db';
import { checkPostGuards } from '@/server/security';
import { propagateRename } from '@/server/upsertPersonalBest';
import { treeQuerySchema, treeSchema } from '@/server/validators';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_TREES_PER_CLIENT = 30;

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

  const parsed = treeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid payload', details: parsed.error.flatten() },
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
    const existing = await db.savedTree.findMany({
      where: { clientId: parsed.data.clientId },
      select: { id: true },
      take: MAX_TREES_PER_CLIENT,
    });
    if (existing.length >= MAX_TREES_PER_CLIENT) {
      return NextResponse.json(
        { error: `Maximum of ${MAX_TREES_PER_CLIENT} saved trees reached` },
        { status: 429 }
      );
    }

    const created = await db.savedTree.create({
      data: parsed.data,
    });
    await propagateRename(parsed.data.clientId, parsed.data.playerName);
    return NextResponse.json(
      { status: 'created', score: stripClientId(created) },
      { status: 201 }
    );
  } catch (err) {
    console.error('[POST /api/trees] DB error:', err);
    return NextResponse.json(
      { error: 'Database unavailable', fallback: true },
      { status: 503 }
    );
  }
}

export async function GET(req: NextRequest) {
  const treeTypeParam = req.nextUrl.searchParams.get('treeType') ?? undefined;
  const parsedQuery = treeQuerySchema.safeParse({ treeType: treeTypeParam });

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
    const trees = await db.savedTree.findMany({
      where: parsedQuery.data.treeType
        ? { treeType: parsedQuery.data.treeType }
        : undefined,
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    const sanitized = trees.map((row) => ({
      ...stripClientId(row),
      isYou: Boolean(requesterClientId && row.clientId === requesterClientId),
    }));
    return NextResponse.json(sanitized, { status: 200 });
  } catch (err) {
    console.error('[GET /api/trees] DB error:', err);
    return NextResponse.json(
      { error: 'Database unavailable', fallback: true },
      { status: 503 }
    );
  }
}