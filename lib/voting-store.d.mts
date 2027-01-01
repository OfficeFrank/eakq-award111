import type { Pool } from 'pg';
export class VoteError extends Error { status: number; constructor(message: string, status?: number); }
export function saveVerifiedAccount(pool: Pool, profile: { id: string; username: string; displayName?: string; avatar: string | null }): Promise<string>;
export type VerifiedSession = { username: string; displayName: string; avatar: string | null; voted: string[]; choices: { slug: string; name: string }[] };
export function readVerifiedSession(pool: Pool, userId: string): Promise<VerifiedSession | null>;
export function castVerifiedVotes(pool: Pool, userId: string, choices: { slug: string; nomineeId: string }[], hashIp: (slug: string) => string,
  guard: { ipHash: string; deviceHash: string }): Promise<void>;
