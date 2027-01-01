'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { MAX_VOTE_CHOICES, parseVoteDrafts, updateVoteDraft, type VoteChoice, type VoteDrafts } from '@/lib/vote-drafts.mjs';

const STORAGE_KEY = 'eakq:vote-drafts:v1';
type DraftContext = {
  drafts: VoteDrafts;
  choose: (slug: string, choice: VoteChoice | null) => boolean;
};
const Context = createContext<DraftContext | null>(null);

export function VoteDraftsProvider({ children, categorySlugs }: { children: React.ReactNode; categorySlugs: string[] }) {
  const [drafts, setDrafts] = useState<VoteDrafts>({});
  const current = useRef<VoteDrafts>({});
  const slugsKey = JSON.stringify(categorySlugs);
  useEffect(() => {
    const allowed = new Set<string>(JSON.parse(slugsKey));
    const load = () => {
      let next: VoteDrafts = {};
      try {
        next = Object.fromEntries(Object.entries(parseVoteDrafts(localStorage.getItem(STORAGE_KEY)))
          .filter(([slug]) => allowed.has(slug)));
      } catch { /* Storage may be unavailable in this browser. */ }
      current.current = next;
      setDrafts(next);
    };
    load();
    const sync = (event: StorageEvent) => { if (event.key === STORAGE_KEY || event.key === null) load(); };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [slugsKey]);
  const choose = useCallback((slug: string, choice: VoteChoice | null) => {
    const previous = current.current;
    const next = updateVoteDraft(previous, slug, choice);
    if (next === previous && choice && !previous[slug] && Object.keys(previous).length >= MAX_VOTE_CHOICES) return false;
    current.current = next;
    setDrafts(next);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* Keep the current session usable. */ }
    return true;
  }, []);
  return <Context.Provider value={{ drafts, choose }}>{children}</Context.Provider>;
}

export function useVoteDrafts() {
  const context = useContext(Context);
  if (!context) throw new Error('VoteDraftsProvider is required');
  return context;
}
