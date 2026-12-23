import { wardsOf } from '@/lib/wards';

export function GET(request: Request) {
  const wards = wardsOf(new URL(request.url).searchParams.get('tinh') ?? '');
  return Response.json(wards, { status: wards.length ? 200 : 404, headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=604800' } });
}
