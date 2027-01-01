import test from 'node:test';
import assert from 'node:assert/strict';
import { exchangeKickCode, KickAuthError } from '../lib/kick-oauth.mjs';

test('OAuth exchanges the PKCE code and uses the authorized Kick identity', async () => {
  const config = { clientId: 'test-id', clientSecret: 'test-secret', redirectUri: 'https://example.test/auth/kick/callback' };
  const pending = { verifier: 'test-verifier', username: 'Example' };
  const calls = [];
  const fetcher = async (url, options) => {
    calls.push([url, options]);
    return Response.json(calls.length === 1 ? { access_token: 'test-token' } :
      { data: [{ user_id: 123, name: 'example', profile_picture: 'https://example.test/avatar.png' }] });
  };
  assert.deepEqual(await exchangeKickCode(config, pending, 'test-code', fetcher),
    { id: '123', username: 'example', displayName: 'example', avatar: 'https://example.test/avatar.png' });
  assert.equal(calls[0][0], 'https://id.kick.com/oauth/token');
  assert.equal(calls[0][1].body.get('code_verifier'), 'test-verifier');
  assert.equal(calls[0][1].body.get('redirect_uri'), config.redirectUri);
  assert.equal(calls[1][1].headers.Authorization, 'Bearer test-token');
  await assert.rejects(exchangeKickCode(config, { ...pending, username: 'other' }, 'test-code', fetcherForMismatch),
    error => error instanceof KickAuthError && error.code === 'mismatch');
  async function fetcherForMismatch(url) {
    if (url.includes('/oauth/token')) return Response.json({ access_token: 'test-token' });
    if (url.endsWith('/channels')) return Response.json({ data: [{ broadcaster_user_id: 123, slug: 'example' }] });
    return Response.json({ data: [{ user_id: 123, name: 'Example Name' }] });
  }
  const channelProfile = await exchangeKickCode(config, pending, 'test-code', fetcherForMismatch);
  assert.equal(channelProfile.username, 'example');
  assert.equal(channelProfile.displayName, 'Example Name');
});
