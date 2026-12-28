import { formatLocalDate, translate } from '../i18n';

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return formatLocalDate(date, 'short');
}

export function formatTimeAgo(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';

  const minutes = Math.floor((now.getTime() - date.getTime()) / 60000);
  if (minutes < 1) return translate('time.justNow');
  if (minutes < 60) return translate('time.minutes', { number: minutes });

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return translate('time.hours', { number: hours });

  const days = Math.floor(hours / 24);
  if (days === 1) return translate('time.yesterday');
  if (days < 7) return translate('time.days', { number: days });

  return formatDate(iso);
}

const DAYS = [
  'time.sunday',
  'time.monday',
  'time.tuesday',
  'time.wednesday',
  'time.thursday',
  'time.friday',
  'time.saturday',
] as const;

/** Geeft de dag en het dagdeel, zoals "Vrijdagavond" of "Vendredi soir". */
export function formatDayPart(date: Date = new Date()): string {
  const hour = date.getHours();
  const day = translate(DAYS[date.getDay()] ?? 'time.sunday');
  if (hour < 6) return translate('time.night', { day });
  if (hour < 12) return translate('time.morning', { day });
  if (hour < 18) return translate('time.afternoon', { day });
  return translate('time.evening', { day });
}
