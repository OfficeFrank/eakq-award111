export function normalizeCountdown(value: unknown): string | null;
export function countdownParts(target: string | null, now: number): {
  days: number; hours: number; minutes: number; seconds: number; finished: boolean;
} | null;
