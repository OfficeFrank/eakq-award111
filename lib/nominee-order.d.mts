export function orderNominees<T extends { id: string; categorySlug: string }>(nominees: T[], orders: Record<string, unknown>): T[];
export function saveNomineeOrder(pool: { query: (...args: any[]) => Promise<any> }, slug: unknown, ids: unknown): Promise<void>;
