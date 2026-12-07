// Wall-clock time in the owner's timezone, independent of the server's own TZ (servers usually run in UTC).
import { getSetting } from './db.ts';

export function validTimeZone(tz: unknown): tz is string {
  if (typeof tz !== 'string' || !tz) return false;
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return true; } catch { return false; }
}

/** The owner's timezone: the `timezone` setting, else the server's TZ, else UTC. */
export function ownerTimeZone(): string {
  const s = getSetting<string | null>('timezone', null);
  if (validTimeZone(s)) return s;
  if (validTimeZone(process.env.TZ)) return process.env.TZ!;
  return 'UTC';
}

const fmts = new Map<string, Intl.DateTimeFormat>();
const fmt = (tz: string) => {
  let f = fmts.get(tz);
  if (!f) fmts.set(tz, f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric', weekday: 'short' }));
  return f;
};
const WD: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

export interface ZonedParts { y: number; mo: number; d: number; h: number; mi: number; s: number; weekday: number }

/** Calendar fields of `date` as seen on a clock in `tz` (month is 1-based, weekday 0 = Sunday). */
export function zonedParts(date: Date, tz: string): ZonedParts {
  const p: Record<string, string> = {};
  for (const x of fmt(tz).formatToParts(date)) p[x.type] = x.value;
  return { y: +p.year, mo: +p.month, d: +p.day, h: +p.hour % 24, mi: +p.minute, s: +p.second, weekday: WD[p.weekday] };
}

/** Offset of `tz` from UTC at `date`, in ms (positive east of UTC). */
function offsetAt(date: Date, tz: string): number {
  const z = zonedParts(date, tz);
  return Date.UTC(z.y, z.mo - 1, z.d, z.h, z.mi, z.s) - Math.floor(date.getTime() / 1000) * 1000;
}

/** The instant when a clock in `tz` reads y-mo-d h:mi (month 1-based; day may overflow, Date.UTC normalises it). */
export function zonedTime(y: number, mo: number, d: number, h: number, mi: number, tz: string): Date {
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  let t = guess - offsetAt(new Date(guess), tz);
  const t2 = guess - offsetAt(new Date(t), tz); // second pass settles DST changes between guess and result
  if (t2 !== t) t = t2;
  return new Date(t);
}

/** Midnight of `date`'s calendar day in `tz`. */
export function startOfZonedDay(date: Date, tz: string): Date {
  const z = zonedParts(date, tz);
  return zonedTime(z.y, z.mo, z.d, 0, 0, tz);
}
