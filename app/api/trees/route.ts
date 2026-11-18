import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/server/db';
import { propagateRename } from '@/server/upsertPersonalBest';
import { treeQuerySchema, treeSchema } from '@/server/validators';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function stripClientId<T extends { clientId?: string }>(row: T) {
  const { clientId: _omitted, ...publicFields } = row;
  void _omitted;
  return publicFields;
}

export async function POST(req: NextRequest) {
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
    const created = await db.savedTree.create({
      data: parsed.data,
    });
    await propagateRename(parsed.data.clientId, parsed.data.playerName);
    return NextResponse.json(
      { status: 'created', score: stripClientId(created) },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error: 'Database unavailable',
        fallback: true,
        details: err instanceof Error ? err.message : undefined,
      },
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
    return NextResponse.json(
      {
        error: 'Database unavailable',
        fallback: true,
        details: err instanceof Error ? err.message : undefined,
      },
      { status: 503 }
    );
  }
}
