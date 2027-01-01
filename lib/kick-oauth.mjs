export class KickAuthError extends Error {
  constructor(code) { super(code); this.code = code; }
}

export async function exchangeKickCode(config, pending, code, fetcher = fetch) {
  const tokenResponse = await fetcher('https://id.kick.com/oauth/token', {
    method: 'POST', body: new URLSearchParams({ grant_type: 'authorization_code', code,
      client_id: config.clientId, client_secret: config.clientSecret, redirect_uri: config.redirectUri,
      code_verifier: pending.verifier }), cache: 'no-store', signal: AbortSignal.timeout(15000)
  });
  if (!tokenResponse.ok) throw new KickAuthError('failed');
  const token = await tokenResponse.json();
  if (typeof token.access_token !== 'string' || !token.access_token) throw new KickAuthError('failed');
  const profileResponse = await fetcher('https://api.kick.com/public/v1/users', {
    headers: { Authorization: 'Bearer ' + token.access_token }, cache: 'no-store', signal: AbortSignal.timeout(15000)
  });
  if (!profileResponse.ok) throw new KickAuthError('failed');
  const body = await profileResponse.json();
  const profile = body.data?.[0];
  if (!profile || !Number.isSafeInteger(profile.user_id) || profile.user_id <= 0) throw new KickAuthError('failed');
  let username = typeof profile.name === 'string' ? profile.name : '';
  if (username.toLowerCase() !== pending.username.toLowerCase()) {
    const channelResponse = await fetcher('https://api.kick.com/public/v1/channels', {
      headers: { Authorization: 'Bearer ' + token.access_token }, cache: 'no-store', signal: AbortSignal.timeout(15000)
    });
    if (!channelResponse.ok) throw new KickAuthError('failed');
    const channels = await channelResponse.json();
    const channel = channels.data?.find(c => String(c.broadcaster_user_id) === String(profile.user_id));
    username = typeof channel?.slug === 'string' ? channel.slug : '';
  }
  const comparable = value => value.toLowerCase().replace(/_/g, '-');
  if (!/^[a-zA-Z0-9_-]{1,25}$/.test(username) || comparable(username) !== comparable(pending.username)) throw new KickAuthError('mismatch');
  return { id: String(profile.user_id), username,
    displayName: typeof profile.name === 'string' ? profile.name.slice(0, 100) : username,
    avatar: typeof profile.profile_picture === 'string' && profile.profile_picture.startsWith('https://') ? profile.profile_picture : null };
}
