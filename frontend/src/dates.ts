export function todayStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Local datetime for a <input type="datetime-local"> (YYYY-MM-DDTHH:MM). */
export function toLocalDateTime(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const WEEKDAYS_ZH = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

type Lang = "en" | "zh";

/** "X ml" rounded. */
export function formatMl(n: number, lang: Lang = "en"): string {
  const v = Math.round(n);
  return lang === "zh" ? `${v} 毫升` : `${v} ml`;
}

export function nowDateTimeLocal(): string {
  const d = new Date();
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const h = String(d.getHours()).padStart(2, "0");
  const mi = String(d.getMinutes()).padStart(2, "0");
  return `${y}-${mo}-${day}T${h}:${mi}`;
}

export function addDays(dateStr: string, delta: number): string {
  const d = new Date(dateStr + "T00:00:00");
  d.setDate(d.getDate() + delta);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * Default datetime for a form targeting `date`:
 * - viewing calendar today → the real current moment, always (never shifted
 *   to tomorrow just because the time is before the day cutoff)
 * - other days → that day at the current time (convenient for backfilling)
 *
 * Cutoff handling for backfills: a "day" runs from `cutoff` to the next
 * day's cutoff, so a pre-cutoff time (e.g. 1:30am with a 3am cutoff) on
 * calendar date D belongs to day D−1. To keep a backfilled entry on the
 * viewed day D, default to D+1 at that time. Day *attribution* itself is
 * decided by the backend (day_for); this only picks a sensible start value.
 */
export function defaultDateTime(date: string, cutoff = "00:00"): string {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, "0");
  const mi = String(now.getMinutes()).padStart(2, "0");
  const currentHM = `${h}:${mi}`;
  if (date === todayStr()) return `${date}T${currentHM}`;
  const nextDate = currentHM < cutoff ? addDays(date, 1) : date;
  return `${nextDate}T${currentHM}`;
}

/**
 * The cutoff-aware "today": the day currently in progress, mirroring the
 * backend's day_for(). A day D spans [D+cutoff, D+1+cutoff), so before the
 * cutoff the current day is still yesterday's calendar date.
 * `overrides` maps YYYY-MM-DD → HH:MM per-day cutoffs (fall back to global).
 */
export function cutoffAwareToday(
  globalCutoff = "00:00",
  overrides: Record<string, string> = {}
): string {
  const now = new Date();
  const hm = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const cutoffFor = (d: string) => overrides[d] ?? globalCutoff ?? "00:00";
  const d0 = todayStr();
  if (hm >= cutoffFor(d0)) return d0;
  const prev = addDays(d0, -1);
  return hm < cutoffFor(prev) ? prev : d0;
}

/** Exact age: "X days old" for young babies, else "X months Y days old" (EN) / 中文. */
export function ageLabel(birthday: string, lang: Lang = "en"): string {
  const b = new Date(birthday + "T00:00:00");
  const now = new Date();
  let months = (now.getFullYear() - b.getFullYear()) * 12 + (now.getMonth() - b.getMonth());
  let days = now.getDate() - b.getDate();
  if (days < 0) {
    months -= 1;
    const prevMonth = new Date(now.getFullYear(), now.getMonth(), 0);
    days += prevMonth.getDate();
  }
  if (lang === "zh") {
    if (months < 1) return `${days}天`;
    if (days === 0) return `${months}个月`;
    return `${months}个月${days}天`;
  }
  if (months < 1) return `${days} days old`;
  if (days === 0) return `${months} months old`;
  return `${months} months ${days} days old`;
}

/** "17:30" or "09:05" from an ISO datetime string. */
export function timeOf(iso: string): string {
  return iso.slice(11, 16);
}

/** "HH:MM AM/PM" from an ISO datetime string. */
export function time12(iso: string): string {
  const [hStr, m] = iso.slice(11, 16).split(":");
  let h = parseInt(hStr, 10);
  const suffix = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${h}:${m} ${suffix}`;
}

/** "Xh Ym" from hours (float), EN or 中文. */
export function formatHours(hours: number, lang: Lang = "en"): string {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  if (lang === "zh") {
    if (h === 0) return `${m}分钟`;
    if (m === 0) return `${h}小时`;
    return `${h}小时${m}分`;
  }
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

/**
 * Sleep duration split into hour and minute parts so the summary tile can
 * put them on two lines instead of one long overflow-prone string.
 * `m` is null when there are no whole hours or no leftover minutes.
 */
export function formatSleepParts(hours: number, lang: Lang = "en"): { h: string; m: string | null } {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  if (lang === "zh") {
    if (h === 0) return { h: `${m}分钟`, m: null };
    if (m === 0) return { h: `${h}小时`, m: null };
    return { h: `${h}小时`, m: `${m}分` };
  }
  if (h === 0) return { h: `${m}m`, m: null };
  if (m === 0) return { h: `${h}h`, m: null };
  return { h: `${h}h`, m: `${m}m` };
}

/** "Xm" (or "Xh Ym") from whole minutes, EN or 中文. */
export function formatMins(mins: number, lang: Lang = "en"): string {
  const m = Math.round(mins);
  if (lang === "zh") {
    if (m < 60) return `${m}分钟`;
    const h = Math.floor(m / 60);
    const r = m % 60;
    return r === 0 ? `${h}小时` : `${h}小时${r}分`;
  }
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r === 0 ? `${h}h` : `${h}h ${r}m`;
}

/**
 * Relative "ago" label from an ISO datetime: "45m ago", "2h 15m ago",
 * "1d ago" (EN) or "45分钟前", "2小时15分前", "1天前" (中文).
 * Pass a ticking `nowMs` to keep labels fresh as time passes.
 */
export function formatAgo(iso: string, lang: Lang, nowMs: number = Date.now()): string {
  const mins = Math.max(0, Math.round((nowMs - new Date(iso).getTime()) / 60_000));
  const zh = lang === "zh";
  if (mins < 1) return zh ? "刚刚" : "just now";
  if (mins < 60) return zh ? `${mins}分钟前` : `${mins}m ago`;
  const hours = mins / 60;
  if (hours < 24) return zh ? `${hours.toFixed(1)}小时前` : `${hours.toFixed(1)}h ago`;
  const days = hours / 24;
  return zh ? `${days.toFixed(1)}天前` : `${days.toFixed(1)}d ago`;
}

/** Convert an hour-of-day (0-24 float) to "HH:MM". */
export function hourToTime(hour: number): string {
  const h = Math.floor(hour);
  const m = Math.round((hour - h) * 60);
  return `${String(h % 24).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Short weekday + day, e.g. "Mon, Nov 9" (EN) / "11月9日 周一" (中文). */
export function shortDate(dateStr: string, lang: Lang = "en"): string {
  const d = new Date(dateStr + "T00:00:00");
  const wd = d.getDay();
  if (lang === "zh") return `${d.getMonth() + 1}月${d.getDate()}日 ${WEEKDAYS_ZH[wd]}`;
  return `${WEEKDAYS_EN[wd]}, ${MONTHS_EN[d.getMonth()]} ${d.getDate()}`;
}

/** "Nov 9" (EN) / "11月9日" (中文) from a YYYY-MM-DD string. */
export function prettyDate(dateStr: string, lang: Lang = "en"): string {
  const d = new Date(dateStr + "T00:00:00");
  if (lang === "zh") return `${d.getMonth() + 1}月${d.getDate()}日`;
  return `${MONTHS_EN[d.getMonth()]} ${d.getDate()}`;
}
