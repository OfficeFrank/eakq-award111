import { NextResponse } from 'next/server';
import { Pool } from 'pg';
import { readOAuthState, setKickSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';
const globalPool = globalThis as typeof globalThis & { eakqAuthPool?: Pool };
function pool() { return globalPool.eakqAuthPool ??= new Pool({ connectionString: process.env.DATABASE_URL }); }
export async function GET(request: Request) {
  const base = process.env.APP_URL || new URL(request.url).origin;
  const fail = (reason: string) => NextResponse.redirect(new URL(`/auth/kick?error=${reason}`, base));
  const url = new URL(request.url); const code = url.searchParams.get('code'); const state = url.searchParams.get('state');
  if (url.searchParams.has('error')) return fail('cancelled');
  const saved = await readOAuthState();
  if (!code || !state || !saved || saved.state !== state) return fail('invalid_state');
  const clientId = process.env.KICK_CLIENT_ID; const clientSecret = process.env.KICK_CLIENT_SECRET;
  if (!clientId || !clientSecret || !process.env.DATABASE_URL) return fail('not_configured');
  const redirectUri = `${base}/api/auth/kick/callback`;
  try {
    const tokenResponse = await fetch('https://id.kick.com/oauth/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ code, client_id: clientId, client_secret: clientSecret, redirect_uri: redirectUri,
        grant_type: 'authorization_code', code_verifier: saved.verifier }), cache: 'no-store' });
    if (!tokenResponse.ok) return fail('token_exchange');
    const token = await tokenResponse.json() as { access_token?: string };
    if (!token.access_token) return fail('token_exchange');
    const profileResponse = await fetch('https://api.kick.com/public/v1/users', { headers: { Authorization: `Bearer ${token.access_token}` }, cache: 'no-store' });
    if (!profileResponse.ok) return fail('profile');
    const profile = await profileResponse.json() as { data?: Array<{ user_id?: number | string; name?: string; username?: string; profile_picture?: string }> };
    const user = profile.data?.[0];
    if (!user?.user_id || !user.username) return fail('profile');
    const kickId = String(user.user_id); const username = user.username;
    if (saved.expectedUsername && username.toLowerCase() !== saved.expectedUsername) return fail('username_mismatch');
    const displayName = user.name || username;
    const avatarUrl = user.profile_picture || null; const profileUrl = `https://kick.com/${encodeURIComponent(username)}`;
    const db = await pool().connect();
    try {
      await db.query('BEGIN');
      await db.query(`INSERT INTO kick_accounts (kick_id, username, display_name, avatar_url, profile_url)
        VALUES ($1,$2,$3,$4,$5) ON CONFLICT (kick_id) DO UPDATE SET username=EXCLUDED.username,
        display_name=EXCLUDED.display_name, avatar_url=EXCLUDED.avatar_url, profile_url=EXCLUDED.profile_url, updated_at=now()`,
        [kickId, username, displayName, avatarUrl, profileUrl]);
      await db.query('INSERT INTO users (kick_id) VALUES ($1) ON CONFLICT (kick_id) DO NOTHING', [kickId]);
      await db.query('COMMIT');
    } catch (error) { await db.query('ROLLBACK'); throw error; } finally { db.release(); }
    await setKickSession({ kickId, username, displayName, avatarUrl, exp: Date.now() + 30 * 24 * 60 * 60 * 1000 });
    return NextResponse.redirect(new URL('/vote/review?verified=1', base));
  } catch (error) { console.error('Kick OAuth callback failed', error); return fail('server'); }
}
