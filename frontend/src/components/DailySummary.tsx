import { useLayoutEffect, useRef, type ReactNode } from "react";
import type { DailySummary } from "../types";
import { formatMl, formatSleepParts } from "../dates";
import { useLang } from "../i18n";

/**
 * 🔍 Shrinks its text just enough to stay on one line (never below `minPx`),
 * so huge totals like "99999 毫升" stay fully readable instead of being
 * clipped or wrapped mid-number.
 */
function FitText({
  children,
  className,
  minPx,
}: {
  children: ReactNode;
  className: string;
  minPx: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.fontSize = "";
    const base = parseFloat(getComputedStyle(el).fontSize);
    let size = base;
    while (el.scrollWidth > el.clientWidth && size > minPx) {
      size -= 0.5;
      el.style.fontSize = `${size}px`;
    }
  });
  return (
    <div ref={ref} className={className} style={{ whiteSpace: "nowrap" }}>
      {children}
    </div>
  );
}

/**
 * 🧷 Compact "today at a glance" cards for the sticky top band: milk
 * (total + breast/formula split), sleep, and diaper/shower/supplement counts.
 * Emojis only — no text labels; full names live in the title tooltips.
 */
export function DailySummaryCard({ daily }: { daily: DailySummary }) {
  const { lang, t } = useLang();
  const sleep = formatSleepParts(daily.sleepHours, lang);
  return (
    <div className="band-summary">
      <div className="sum-card" title={t("summary.milk")}>
        <FitText className="sum-value" minPx={9}>
          🥛 {formatMl(daily.totalMl, lang)}
        </FitText>
        <FitText className="sum-sub" minPx={8.5}>
          🤱 {daily.breastMl} · 🍼 {daily.formulaMl}
        </FitText>
      </div>
      <div className="sum-card" title={t("summary.sleep")}>
        {/* Hours and minutes on separate lines keep the tile narrow. */}
        <div className="sum-value sum-sleep">
          <span>😴 {sleep.h}</span>
          {sleep.m ? <span>{sleep.m}</span> : null}
        </div>
      </div>
      <div className="sum-card" title={daily.supplements.join(", ")}>
        <div className="sum-value sum-counts">
          <span>💧{daily.peeCount}</span>
          <span>💩{daily.poopCount}</span>
          <span>🚿{daily.showerCount}</span>
          <span>💊{daily.supplements.length}</span>
        </div>
      </div>
    </div>
  );
}