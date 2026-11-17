import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/server/db';
import { logBatchSchema, logQuerySchema } from '@/server/validators';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Malformed JSON body' }, { status: 400 });
  }

  const parsed = logBatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const entries = Array.isArray(parsed.data) ? parsed.data : [parsed.data];

  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      { error: 'Database unavailable', fallback: true },
      { status: 503 }
    );
  }

  try {
    if (entries.length === 1) {
      const created = await db.simulationLog.create({
        data: entries[0],
      });
      return NextResponse.json(created, { status: 201 });
    }

    const result = await db.simulationLog.createMany({
      data: entries,
    });
    return NextResponse.json({ count: result.count, entries }, { status: 201 });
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
  const caseStudyParam = req.nextUrl.searchParams.get('caseStudy') ?? undefined;
  const parsedQuery = logQuerySchema.safeParse({ caseStudy: caseStudyParam });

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

  try {
    const logs = await db.simulationLog.findMany({
      where: parsedQuery.data.caseStudy
        ? { caseStudy: parsedQuery.data.caseStudy }
        : undefined,
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return NextResponse.json(logs, { status: 200 });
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