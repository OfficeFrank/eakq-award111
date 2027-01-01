export class KickAuthError extends Error { code: string; constructor(code: string); }
export function exchangeKickCode(config: { clientId: string; clientSecret: string; redirectUri: string },
  pending: { verifier: string; username: string }, code: string): Promise<{ id: string; username: string; displayName: string; avatar: string | null }>;
