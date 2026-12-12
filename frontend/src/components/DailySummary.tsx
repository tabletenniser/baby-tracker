import type { DailySummary } from "../types";
import { formatHours, formatMl } from "../dates";
import { useLang } from "../i18n";

/**
 * 🧷 Compact "today at a glance" cards for the sticky top band: milk
 * (total + breast/formula split), sleep, and diaper/shower/supplement counts.
 */
export function DailySummaryCard({ daily }: { daily: DailySummary }) {
  const { lang, t } = useLang();
  return (
    <div className="band-summary">
      <div className="sum-card">
        <div className="sum-value">{formatMl(daily.totalMl, lang)}</div>
        <div className="sum-sub">
          🤱 {daily.breastMl} · 🍼 {daily.formulaMl}
        </div>
        <div className="sum-label">{t("summary.milk")}</div>
      </div>
      <div className="sum-card">
        <div className="sum-value">{formatHours(daily.sleepHours, lang)}</div>
        <div className="sum-label">{t("summary.sleep")}</div>
      </div>
      <div className="sum-card" title={daily.supplements.join(", ")}>
        <div className="sum-value sum-counts">
          <span>💧{daily.peeCount}</span>
          <span>💩{daily.poopCount}</span>
          <span>🚿{daily.showerCount}</span>
          <span>💊{daily.supplements.length}</span>
        </div>
        <div className="sum-label">{t("summary.care")}</div>
      </div>
    </div>
  );
}