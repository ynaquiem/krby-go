import { NextRequest, NextResponse } from 'next/server';

const MAX_BODY_BYTES = 20_000;

const ALLOWED_ORIGINS = new Set([
  'https://krby-go.vercel.app',
  ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
  ...(process.env.NODE_ENV !== 'production'
    ? ['http://localhost:3000', 'http://127.0.0.1:3000']
    : []),
]);

export function checkPostGuards(req: NextRequest): NextResponse | null {
  // 1. Cross-origin / CSRF check (blocks when an Origin header is sent from another domain)
  const origin = req.headers.get('origin');
  if (origin && !ALLOWED_ORIGINS.has(origin)) {
    return NextResponse.json({ error: 'Forbidden origin' }, { status: 403 });
  }

  // 2. Payload size guard (prevents oversized JSON spam)
  const rawLength = Number(req.headers.get('content-length') ?? '0');
  if (Number.isFinite(rawLength) && rawLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: 'Payload too large' }, { status: 413 });
  }

  return null;
}