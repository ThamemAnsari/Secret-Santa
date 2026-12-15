export const DEC_DAYS = Array.from({ length: 25 }, (_, i) => i + 1);

export function formatDayKey(day: number): string {
  return `12-${String(day).padStart(2, '0')}`;
}

export function parseDayNumber(dateKey: string): number | null {
  const match = /^12-(\d{2})$/.exec(dateKey);
  if (!match) return null;
  const num = Number(match[1]);
  return num >= 1 && num <= 25 ? num : null;
}

export function formatDayLabel(day: number): string {
  return `Dec ${day}`;
}

export function getTodayDecDay(): number | null {
  const now = new Date();
  if (now.getMonth() === 11) {
    const d = now.getDate();
    if (d >= 1 && d <= 25) return d;
  }
  return null;
}
