import type { Nominee, VotingStatus } from './types';
export const votingStatuses: string[];
export type LocalRoster = {
  accounts: { id: string; kickId: string; username: string; displayName: string; avatar: string | null; profileUrl: string; assignments: Record<string, string> }[];
  statuses: Record<string, VotingStatus>;
};
export function readLocalRoster(): Promise<LocalRoster>;
export function localRosterNominees(roster: LocalRoster): Nominee[];
