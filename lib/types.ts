export type VotingStatus = 'not_started' | 'open' | 'closed' | 'announced';

export type Category = {
  slug: string;
  name: string;
  symbol: string;
  description: string;
  status: VotingStatus;
  nomineeCount: number;
  shieldImage: string | null;
  shieldModel: string | null;
};

export type Nominee = {
  id: string;
  categorySlug: string;
  kickId: string;
  username: string;
  displayName: string;
  avatar: string | null;
  profileUrl: string;
  discord?: string | null;
  discordId?: string | null;
  kickVerified?: boolean;
  description: string;
  votes: number | null;
};

export type SiteSettings = {
  heading: string;
  subtitle: string;
  description: string;
  footer: string;
  slogan: string;
  publicStatistics: boolean;
  awardDate: string | null;
  resultsAnnouncementAt: string | null;
  logoUrl: string | null;
};

export type Winner = { categorySlug: string; nomineeId: string };

export type SiteData = {
  categories: Category[];
  nominees: Nominee[];
  winners: Winner[];
  settings: SiteSettings;
  unavailable: boolean;
};
