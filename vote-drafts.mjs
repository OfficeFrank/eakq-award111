export const MAX_VOTE_CHOICES = 8;

export function parseVoteDrafts(raw) {
  try {
    const data = JSON.parse(raw || '{}');
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
    return Object.fromEntries(Object.entries(data).filter(([slug, value]) =>
      slug && value && typeof value.id === 'string' && typeof value.name === 'string'
    ).slice(0, MAX_VOTE_CHOICES));
  } catch { return {}; }
}

export function updateVoteDraft(drafts, slug, choice) {
  if (!choice) {
    const next = { ...drafts };
    delete next[slug];
    return next;
  }
  if (!drafts[slug] && Object.keys(drafts).length >= MAX_VOTE_CHOICES) return drafts;
  return { ...drafts, [slug]: choice };
}
