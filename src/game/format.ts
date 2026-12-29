export function formatMoney(value: number): string {
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(Math.round(value));
  if (abs === 0) return '£0';
  if (abs >= 1000) {
    const millions = Number((abs / 1000).toFixed(2));
    return `${sign}£${millions}M`;
  }
  return `${sign}£${abs}k`;
}

export function formatSignedMoney(value: number): string {
  if (value === 0) return '£0';
  return `${value > 0 ? '+' : '-'}${formatMoney(Math.abs(value))}`;
}

export function formatPercent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function pluralize(count: number, singular: string, plural?: string): string {
  return `${count} ${count === 1 ? singular : (plural ?? `${singular}s`)}`;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}
