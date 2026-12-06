import { useEffect, useState } from "react";
import { getNextFeeding, setNextFeeding } from "../api";
import { formatMins, shortDate, timeOf, toLocalDateTime, todayStr } from "../dates";
import { useLang } from "../i18n";

/** Suggested time for a new next-feeding entry: 2.75 hours from now. */
function defaultNext(): string {
  return toLocalDateTime(new Date(Date.now() + 2.75 * 60 * 60 * 1000));
}

/**
 * 🐄 "Next feeding time" banner shown at the top of today's timeline.
 * Lets a caretaker set when the next feed is expected and shows a live
 * countdown ("in 45m" / "45 分钟后") that turns red when it's overdue.
 */
export function NextFeedingBanner({ date }: { date: string }) {
  const { t, lang } = useLang();
  const [value, setValue] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const isToday = date === todayStr();

  // Load the stored value once (today view only).
  useEffect(() => {
    if (!isToday) return;
    let cancelled = false;
    getNextFeeding()
      .then((r) => {
        if (!cancelled) {
          setValue(r.datetime);
          setLoaded(true);
        }
      })
      .catch(console.error);
    return () => {
      cancelled = true;
    };
  }, [isToday]);

  // Refresh the countdown every 30 seconds.
  useEffect(() => {
    if (!isToday || !value) return;
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, [isToday, value]);

  async function save(next: string | null) {
    setSaving(true);
    try {
      const r = await setNextFeeding(next);
      setValue(r.datetime);
      setEditing(false);
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  }

  if (!isToday || !loaded) return null;

  if (editing) {
    return (
      <div className="next-feeding">
        <span className="nf-emoji">🐄</span>
        <label className="nf-label" htmlFor="nf-input">
          {t("nextfeeding.time")}
        </label>
        <input
          id="nf-input"
          type="datetime-local"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button
          className="btn primary sm"
          onClick={() => draft && save(draft)}
          disabled={saving || !draft}
        >
          {t("common.save")}
        </button>
        <button className="btn ghost sm" onClick={() => setEditing(false)} disabled={saving}>
          {t("common.cancel")}
        </button>
      </div>
    );
  }

  if (!value) {
    return (
      <button
        className="next-feeding nf-set"
        onClick={() => {
          setDraft(defaultNext());
          setEditing(true);
        }}
      >
        <span className="nf-emoji">🐄</span>
        {t("nextfeeding.set")}
      </button>
    );
  }

  const diffMin = Math.round((new Date(value).getTime() - now) / 60_000);
  const overdue = diffMin < 0;
  const sameDay = value.slice(0, 10) === todayStr();
  return (
    <div className={`next-feeding${overdue ? " overdue" : ""}`}>
      <span className="nf-emoji">🐄</span>
      <span className="nf-label">{t("nextfeeding.label")}</span>
      <span className="nf-time">
        {sameDay ? timeOf(value) : `${shortDate(value.slice(0, 10), lang)} ${timeOf(value)}`}
      </span>
      <span className="nf-count">
        {overdue
          ? t("nextfeeding.overdue", { m: formatMins(-diffMin, lang) })
          : t("nextfeeding.in", { m: formatMins(diffMin, lang) })}
      </span>
      <span className="nf-actions">
        <button
          className="btn ghost sm"
          aria-label={t("nextfeeding.edit")}
          title={t("nextfeeding.edit")}
          onClick={() => {
            // Edit also starts from the suggested time (now + 2.75h), same as
            // the initial set — the stored value is only a reference, not the
            // pre-fill.
            setDraft(defaultNext());
            setEditing(true);
          }}
        >
          ✏️
        </button>
        <button
          className="btn ghost sm"
          aria-label={t("nextfeeding.clear")}
          title={t("nextfeeding.clear")}
          onClick={() => save(null)}
        >
          ✕
        </button>
      </span>
    </div>
  );
}