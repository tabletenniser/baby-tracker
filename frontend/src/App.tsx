import { useEffect, useRef, useState } from "react";
import { getBaby, getDayCutoff, getUpdatedAt } from "./api";
import { addDays, ageLabel, cutoffAwareToday, todayStr } from "./dates";
import type { DayCutoffData } from "./types";
import { useLang } from "./i18n";
import { getUrlParam, setUrlParam } from "./url";
import type { Baby } from "./types";
import { InsightsView } from "./components/InsightsView";
import { DataModal } from "./components/DataModal";
import { ProfileModal } from "./components/ProfileModal";
import { SetupScreen } from "./components/SetupScreen";
import { TimelineView } from "./components/TimelineView";

type Tab = "timeline" | "insights";

export default function App() {
  const { lang, setLang, t } = useLang();
  const [baby, setBaby] = useState<Baby | null>(null);
  const [dayCutoff, setDayCutoff] = useState<DayCutoffData | null>(null);
  const [loading, setLoading] = useState(true);
  // Capture whether a shared ?date= link was present at first render — the
  // date-sync effect below writes ?date= into the URL, so re-reading it
  // later would wrongly look like a shared link.
  const [hasUrlDate] = useState(() => !!getUrlParam("date"));
  const [date, setDate] = useState(() => {
    const d = getUrlParam("date");
    return d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : todayStr();
  });
  const [tab, setTab] = useState<Tab>(() => {
    const t = getUrlParam("tab");
    return t === "insights" ? "insights" : "timeline";
  });
  const [showProfile, setShowProfile] = useState(false);
  const [showData, setShowData] = useState(false);
  const [refreshSignal, setRefreshSignal] = useState(0);
  const topbarRef = useRef<HTMLElement>(null);

  // 🔄 Poll the server for remote changes so several open clients stay in
  // sync: when another device writes, bump refreshSignal to refetch the views.
  const signalRef = useRef(refreshSignal);
  signalRef.current = refreshSignal;
  const lastSeenRef = useRef<number | null>(null);
  const ownBumpRef = useRef(0);
  useEffect(() => {
    const id = setInterval(async () => {
      try {
        const { updatedAt } = await getUpdatedAt();
        if (lastSeenRef.current === null) {
          lastSeenRef.current = updatedAt;
          return;
        }
        if (updatedAt === lastSeenRef.current) return;
        lastSeenRef.current = updatedAt;
        if (ownBumpRef.current !== signalRef.current) {
          // Our own change already triggered a refetch; just remember the stamp.
          ownBumpRef.current = signalRef.current;
          return;
        }
        setRefreshSignal((s) => s + 1);
      } catch {
        // Server unreachable (restarting, offline): retry on the next tick.
      }
    }, 10_000);
    return () => clearInterval(id);
  }, []);

  // Expose the topbar height as a CSS var so the timeline's add-bar can
  // stick directly below it (the topbar wraps to two rows on narrow screens).
  const ready = !loading && !!baby && !!baby.birthday;
  useEffect(() => {
    const el = topbarRef.current;
    if (!el) return;
    const update = () =>
      document.documentElement.style.setProperty("--topbar-h", `${el.offsetHeight}px`);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ready]);

  // Keep the current view in the URL so it can be copied/shared.
  useEffect(() => {
    setUrlParam("tab", tab);
  }, [tab]);
  useEffect(() => {
    setUrlParam("date", date);
  }, [date]);

  useEffect(() => {
    Promise.all([
      getBaby(),
      getDayCutoff().catch(() => null), // cutoff only tunes the initial day
    ])
      .then(([b, dc]) => {
        setBaby(b);
        setDayCutoff(dc);
        // No shared ?date= link: open the day currently in progress
        // (cutoff-aware — before the day start, that's still yesterday).
        if (!hasUrlDate) {
          setDate(cutoffAwareToday(b.dayCutoff ?? "00:00", dc?.overrides ?? {}));
        }
      })
      .catch((e) => console.error(e))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading">{t("app.loading")}</div>;
  if (!baby || !baby.birthday) {
    return (
      <SetupScreen
        onDone={() =>
          getBaby()
            .then(setBaby)
            .catch((e) => console.error(e))
        }
      />
    );
  }

  const sexBadge = baby.sex === "female" ? "♀" : baby.sex === "male" ? "♂" : "";
  const name = baby.name?.trim() || t("app.title");

  return (
    <div className="app">
      <header className="topbar" ref={topbarRef}>
        <div className="topbar-left">
          <span className="topbar-emoji">🍼</span>
          <div>
            <h1>{name}</h1>
            <button className="age-link" onClick={() => setShowProfile(true)}>
              {ageLabel(baby.birthday, lang)}
              {sexBadge ? ` · ${sexBadge}` : ""}
            </button>
          </div>
        </div>
        <div className="date-nav">
          <button
            className="btn icon"
            onClick={() => setDate(addDays(date, -1))}
            aria-label={t("nav.prev")}
          >
            ‹
          </button>
          <input
            type="date"
            className="date-input"
            value={date}
            max={cutoffAwareToday(baby.dayCutoff ?? "00:00", dayCutoff?.overrides ?? {})}
            onChange={(e) => e.target.value && setDate(e.target.value)}
          />
          <button
            className="btn icon"
            onClick={() => setDate(addDays(date, 1))}
            aria-label={t("nav.next")}
          >
            ›
          </button>
          <button
            className={`btn today-btn${date === cutoffAwareToday(baby.dayCutoff ?? "00:00", dayCutoff?.overrides ?? {}) ? " active" : ""}`}
            onClick={() => setDate(cutoffAwareToday(baby.dayCutoff ?? "00:00", dayCutoff?.overrides ?? {}))}
            aria-label={t("nav.today")}
          >
            {t("nav.today")}
          </button>
        </div>
        <button
          className="btn icon data-toggle"
          onClick={() => setShowData(true)}
          aria-label={t("data.title")}
          title={t("data.title")}
        >
          📥
        </button>
        <button
          className="lang-toggle"
          onClick={() => setLang(lang === "en" ? "zh" : "en")}
          aria-label="language"
        >
          {lang === "en" ? "中文" : "EN"}
        </button>
      </header>

      <nav className="tabs">
        <button
          className={tab === "timeline" ? "active" : ""}
          onClick={() => setTab("timeline")}
        >
          {t("tab.timeline")}
        </button>
        <button
          className={tab === "insights" ? "active" : ""}
          onClick={() => setTab("insights")}
        >
          {t("tab.insights")}
        </button>
      </nav>

      <main className="content">
        {tab === "timeline" ? (
          <TimelineView
            date={date}
            refreshSignal={refreshSignal}
            currentDay={cutoffAwareToday(baby.dayCutoff ?? "00:00", dayCutoff?.overrides ?? {})}
          />
        ) : (
          <InsightsView refreshSignal={refreshSignal} birthday={baby.birthday} />
        )}
      </main>

      {showProfile && (
        <ProfileModal
          baby={baby}
          onClose={() => setShowProfile(false)}
          onSaved={(b) => {
            setBaby(b);
            setShowProfile(false);
            setRefreshSignal((s) => s + 1);
          }}
        />
      )}

      {showData && (
        <DataModal
          onClose={() => setShowData(false)}
          onImported={() => setRefreshSignal((s) => s + 1)}
        />
      )}
    </div>
  );
}
