import { cache } from 'react';
import { getPool } from './db';
import catalog from './catalog-data.json';
import type { Category, Nominee, SiteData, SiteSettings, VotingStatus } from './types';
import { readLocalCountdown } from './countdown-store.mjs';
import { readLocalRoster, localRosterNominees } from './nominee-roster.mjs';
import { orderNominees } from './nominee-order.mjs';

const defaultSettings: SiteSettings = {
  heading: 'eakq Awards',
  subtitle: 'جوائز مجتمع eakq',
  description: 'نحتفي بالمميزين، والقرار لكم لاختيار الأفضل.',
  footer: '© 2027 eakq Awards. All rights reserved.',
  slogan: 'الجوائز التي تصنع التميز',
  publicStatistics: false,
  awardDate: null,
  resultsAnnouncementAt: null,
  logoUrl: null
};

function initialData(unavailable = false): SiteData {
  return {
    categories: catalog.map(c => ({
      ...c, status: 'not_started', nomineeCount: 0, shieldImage: null, shieldModel: null
    })),
    nominees: [],
    winners: [],
    settings: { ...defaultSettings },
    unavailable
  };
}

export const getSiteData = cache(async (): Promise<SiteData> => {
  const pool = getPool();
  if (!pool) {
    const data = initialData();
    const [target, roster] = await Promise.all([readLocalCountdown(), readLocalRoster()]);
    data.settings.resultsAnnouncementAt = target;
    data.nominees = localRosterNominees(roster);
    data.categories = data.categories.map(c => ({
      ...c, status: roster.statuses[c.slug] || c.status,
      nomineeCount: data.nominees.filter(n => n.categorySlug === c.slug).length
    }));
    return data;
  }
  try {
    const [categories, nominees, winners, settings] = await Promise.all([
      pool.query(`SELECT c.*, count(n.id) FILTER (WHERE n.active) AS nominee_count
        FROM categories c LEFT JOIN nominees n ON n.category_id = c.id
        WHERE c.active GROUP BY c.id ORDER BY c.sort_order, c.id`),
      pool.query(`SELECT n.id, c.slug AS category_slug, n.description,
        k.kick_id, k.username, k.display_name, k.avatar_url, k.profile_url,
        (SELECT value FROM website_settings WHERE key = 'nomineeDiscord:' || k.kick_id) AS discord,
        count(v.id) AS vote_count, c.status
        FROM nominees n JOIN categories c ON c.id = n.category_id
        JOIN kick_accounts k ON k.kick_id = n.kick_id
        LEFT JOIN votes v ON v.nominee_id = n.id
        WHERE n.active AND c.active GROUP BY n.id, c.id, k.kick_id
        ORDER BY n.created_at, n.id`),
      pool.query(`SELECT c.slug AS category_slug, w.nominee_id FROM winners w
        JOIN categories c ON c.id = w.category_id
        JOIN nominees n ON n.id = w.nominee_id
        WHERE c.active AND n.active AND c.status = 'announced' AND w.published_at IS NOT NULL`),
      pool.query("SELECT key, value FROM website_settings WHERE key = ANY($1::text[]) OR key LIKE 'nomineeOrder:%'", [Object.keys(defaultSettings)])
    ]);
    const stored = Object.fromEntries(settings.rows.map(r => [r.key, r.value]));
    const effective: SiteSettings = {
      ...defaultSettings,
      ...Object.fromEntries(Object.entries(stored).filter(([key]) => key in defaultSettings))
    };
    return {
      categories: categories.rows.map(r => ({
        slug: r.slug, name: r.slug === 'personality' ? 'أكثر شخص ياخذ كليبات' : r.name,
        description: r.slug === 'personality' && r.description === 'فئة مرحة للحضور ذي الطابع الفكاهي الخاص.'
          ? 'للمشارك الذي يحصل على أكثر الكليبات من لحظات مجتمع eakq.' : r.description, symbol: r.symbol,
        status: r.status as VotingStatus, nomineeCount: Number(r.nominee_count),
        shieldImage: r.slug === 'personality' ? null : r.shield_image,
        shieldModel: r.slug === 'personality' ? null : r.shield_model
      } satisfies Category)),
      nominees: orderNominees(nominees.rows.map(r => ({
        id: String(r.id), categorySlug: r.category_slug, kickId: r.kick_id,
        username: r.username, displayName: r.display_name, avatar: r.avatar_url,
        profileUrl: r.profile_url, description: r.description,
        discord: typeof r.discord?.username === 'string' ? r.discord.username : null,
        discordId: typeof r.discord?.id === 'string' ? r.discord.id : null,
        kickVerified: !String(r.kick_id).startsWith('manual:'),
        votes: effective.publicStatistics && (r.status === 'open' || r.status === 'closed' || r.status === 'announced')
          ? Number(r.vote_count) : null
      } satisfies Nominee)), Object.fromEntries(settings.rows.filter(r => r.key.startsWith('nomineeOrder:'))
        .map(r => [r.key.slice('nomineeOrder:'.length), r.value]))),
      winners: winners.rows.map(r => ({ categorySlug: r.category_slug, nomineeId: String(r.nominee_id) })),
      settings: effective,
      unavailable: false
    };
  } catch (error) {
    console.error('Unable to load award content', error);
    return initialData(true);
  }
});

export { statusLabels } from './presentation';
