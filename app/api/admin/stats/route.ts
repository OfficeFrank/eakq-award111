import { AdminError, requireAdmin } from '@/lib/admin';
import { readAdminStats } from '@/lib/admin-stats';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
  const headers = { 'Cache-Control': 'no-store' };
  try {
    await requireAdmin();
    const before = new URL(request.url).searchParams.get('before');
    return Response.json(await readAdminStats(before), { headers });
  } catch (error) {
    return Response.json({ error: error instanceof AdminError ? error.message : 'تعذر تحميل إحصاءات التصويت.' },
      { status: error instanceof AdminError ? error.status : 503, headers });
  }
}
