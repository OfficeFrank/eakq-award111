export function normalizeCountdown(value) {
  if (value === null || value === '') return null;
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d{1,3})?)?(?:Z|[+-]\d\d:\d\d)$/.test(value)) {
    throw new Error('أدخل موعدًا صالحًا مع المنطقة الزمنية.');
  }
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) throw new Error('الموعد غير صالح.');
  return date.toISOString();
}

export function countdownParts(target, now) {
  if (!target || !Number.isFinite(Date.parse(target))) return null;
  const seconds = Math.max(0, Math.ceil((Date.parse(target) - now) / 1000));
  return {
    days: Math.floor(seconds / 86400),
    hours: Math.floor(seconds / 3600) % 24,
    minutes: Math.floor(seconds / 60) % 60,
    seconds: seconds % 60,
    finished: seconds === 0
  };
}
