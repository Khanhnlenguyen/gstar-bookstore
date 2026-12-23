import type { NextRequest } from 'next/server';
import { suggestBooks } from '@/lib/queries';

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get('q')?.slice(0, 80) ?? '';
  return Response.json(await suggestBooks(q), { headers: { 'Cache-Control': 'public, max-age=30' } });
}
