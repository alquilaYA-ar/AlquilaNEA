/** "hoy", "ayer", "hace 5 días", "hace 3 semanas", "hace 2 meses"… (en voseo neutro, para avisos). */
export function timeAgo(isoDate: string, now: Date = new Date()): string {
  const days = Math.floor((now.getTime() - new Date(isoDate).getTime()) / 86_400_000);
  if (days <= 0) return 'hoy';
  if (days === 1) return 'ayer';
  if (days < 7) return `hace ${days} días`;
  if (days < 30) {
    const weeks = Math.floor(days / 7);
    return weeks === 1 ? 'hace 1 semana' : `hace ${weeks} semanas`;
  }
  if (days < 365) {
    const months = Math.floor(days / 30);
    return months === 1 ? 'hace 1 mes' : `hace ${months} meses`;
  }
  const years = Math.floor(days / 365);
  return years === 1 ? 'hace 1 año' : `hace ${years} años`;
}

/** true si se publicó hace menos de `days` días. */
export function isRecent(isoDate: string, days = 7): boolean {
  return Date.now() - new Date(isoDate).getTime() < days * 86_400_000;
}
