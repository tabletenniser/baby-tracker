import { useEffect, useState } from "react";
import { getLastActivity } from "../api";
import { formatAgo } from "../dates";
import { useLang } from "../i18n";
import type { LastActivity } from "../types";

const ITEMS: { key: keyof LastActivity; emoji: string; labelKey: string }[] = [
  { key: "breast", emoji: "🤱", labelKey: "last.breast" },
  { key: "bottle", emoji: "🍼", labelKey: "last.bottle" },
  { key: "poop", emoji: "💩", labelKey: "last.poop" },
  { key: "shower", emoji: "🚿", labelKey: "last.shower" },
  { key: "waking", emoji: "😴", labelKey: "last.waking" },
];

/**
 * 🕐 "Last activity" strip at the top of the timeline: when the baby last
 * breast-fed, bottle-fed, pooped, had a shower, and woke up — as live
 * "... ago" labels.
 * Refetches when `refreshKey` changes (after logs change) and re-renders
 * every minute so the labels stay fresh.
 */
export function LastActivityBar({ refreshKey }: { refreshKey?: string }) {
  const { t, lang } = useLang();
  const [data, setData] = useState<LastActivity | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let cancelled = false;
    getLastActivity()
      .then((d) => {
        if (!cancelled) setData(d);
      })
      .catch(console.error);
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  // Re-render every minute so the "ago" labels stay current.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  if (!data) return null;
  // Nothing logged at all yet — don't show an empty strip.
  if (!ITEMS.some(({ key }) => data[key])) return null;

  return (
    <div className="last-activity">
      {ITEMS.map(({ key, emoji, labelKey }) => {
        const iso = data[key];
        return (
          <div className="la-chip" key={key}>
            <span className="la-emoji">{emoji}</span>
            <span className="la-text">
              <span className="la-label">{t(labelKey)}</span>
              <span className="la-ago">{iso ? formatAgo(iso, lang, now) : "—"}</span>
            </span>
          </div>
        );
      })}
    </div>
  );
}