import { NextResponse } from 'next/server';
import { clearKickSession } from '@/lib/auth';
export async function POST() { await clearKickSession(); return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } }); }
