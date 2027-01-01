import type { Category, VotingStatus } from './types';

export const statusLabels: Record<VotingStatus, string> = {
  not_started: 'لم يبدأ التصويت',
  open: 'التصويت مفتوح',
  closed: 'التصويت مغلق',
  announced: 'أُعلنت النتائج'
};

const symbols = new Set(['mod','art','active-mod','discord','luck','personality','viewer','rival','discord-engagement']);
export function shieldArt(category: Category) {
  return category.shieldImage || (symbols.has(category.symbol)
    ? `/art/awards/${category.symbol}.png` : '/art/mod.svg');
}

export function shieldModel(category: Category) {
  return category.shieldModel || (!category.shieldImage && symbols.has(category.symbol)
    ? `/art/awards/${category.symbol}.glb` : null);
}
