const pad = (n: number) => String(n).padStart(2, "0");
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "10:05", local time, 24-hour. */
export function formatClock(iso: string): string {
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Coarse: "45 s", "8 min", "1 h 25 min". */
export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  if (s < 60) return `${s} s`;
  if (s < 3600) return `${Math.floor(s / 60)} min`;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return m ? `${h} h ${m} min` : `${h} h`;
}

/** Exact below an hour: "11 min 40 s". */
export function formatDurationExact(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  if (s < 60 || s >= 3600) return formatDuration(s);
  const rest = s % 60;
  return rest ? `${Math.floor(s / 60)} min ${rest} s` : `${s / 60} min`;
}

const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** "08:21" today, "Yesterday 16:12", else "28 Nov". */
export function formatWhen(iso: string, now: Date): string {
  const d = new Date(iso);
  const days = Math.round((dayStart(now) - dayStart(d)) / 86_400_000);
  if (days === 0) return formatClock(iso);
  if (days === 1) return `Yesterday ${formatClock(iso)}`;
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function secondsUntil(iso: string | null, now: Date): number | null {
  if (!iso) return null;
  return Math.round((new Date(iso).getTime() - now.getTime()) / 1000);
}

export function secondsSince(iso: string, now: Date): number {
  return Math.round((now.getTime() - new Date(iso).getTime()) / 1000);
}
