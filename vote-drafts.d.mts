export type VoteChoice = { id: string; name: string };
export type VoteDrafts = Record<string, VoteChoice>;
export const MAX_VOTE_CHOICES: number;
export function parseVoteDrafts(raw: string | null): VoteDrafts;
export function updateVoteDraft(drafts: VoteDrafts, slug: string, choice: VoteChoice | null): VoteDrafts;
