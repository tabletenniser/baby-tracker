import { useCallback, useEffect, useState } from "react";
import {
  deleteElimination,
  deleteFeeding,
  deleteNote,
  deleteShower,
  deleteSleep,
  deleteSupplement,
  getTimeline,
} from "../api";
import { formatHours, formatMins, formatMl, shortDate, timeOf, todayStr } from "../dates";
import { supplementLabel, useLang } from "../i18n";
import type {
  Elimination,
  ElimType,
  Feeding,
  FeedingType,
  LogInitial,
  Note,
  Shower,
  Sleep,
  Supplement,
  TimelineData,
} from "../types";
import { DailySummaryCard } from "./DailySummary";
import { DayCutoffControl } from "./DayCutoffControl";
import { EliminationForm } from "./EliminationForm";
import { FeedingForm } from "./FeedingForm";
import { FeedingTrend } from "./FeedingTrend";
import { LastActivityBar } from "./LastActivityBar";
import { LogForm } from "./LogForm";
import { NextFeedingBanner } from "./NextFeedingBanner";
import { MilkCurve } from "./MilkCurve";
import { SleepCurve } from "./SleepCurve";
import { Modal } from "./Modal";
import { NoteForm } from "./NoteForm";
import { SleepForm } from "./SleepForm";
import { ShowerForm } from "./ShowerForm";
import { SupplementForm } from "./SupplementForm";

type Kind = "feeding" | "sleep" | "elimination" | "supplement" | "shower" | "note";
type ModalKind = Kind | "log" | null;
type Cat = "breast" | "bottle" | "sleep" | "pee" | "poop" | "shower" | "supplement" | "note";
type T = (key: string, vars?: Record<string, string | number>) => string;

const FILTER_CATS: { cat: Cat; emoji: string; labelKey: string }[] = [
  { cat: "breast", emoji: "🤱", labelKey: "add.breast" },
  { cat: "bottle", emoji: "🍼", labelKey: "add.bottle" },
  { cat: "sleep", emoji: "😴", labelKey: "add.sleep" },
  { cat: "pee", emoji: "💧", labelKey: "add.pee" },
  { cat: "poop", emoji: "💩", labelKey: "add.poop" },
  { cat: "shower", emoji: "🚿", labelKey: "add.shower" },
  { cat: "supplement", emoji: "💊", labelKey: "add.supplement" },
  { cat: "note", emoji: "📝", labelKey: "add.note" },
];

interface Item {
  key: string;
  sortTime: string;
  displayTime: string;
  icon: string;
  title: string;
  detail?: string;
  overnight?: boolean;
  kind: Kind;
  cat: Cat;
  id: string;
}

function buildItems(data: TimelineData, t: T, lang: "en" | "zh"): Item[] {
  const items: Item[] = [];
  for (const f of data.feedings) {
    const detail =
      f.type === "breast"
        ? f.breastMl > 0
          ? `${t("item.total")} ${formatMl(f.breastMl, lang)}${
              f.leftMl > 0 ? ` · ${t("item.left")} ${formatMl(f.leftMl, lang)}${f.leftMinutes ? ` (${formatMins(f.leftMinutes, lang)})` : ""}` : ""
            }${f.rightMl > 0 ? ` · ${t("item.right")} ${formatMl(f.rightMl, lang)}${f.rightMinutes ? ` (${formatMins(f.rightMinutes, lang)})` : ""}` : ""}`
          : t("item.beforeOnly")
        : `${t("item.formula")} ${formatMl(f.formulaMl, lang)}${
            f.breastMl > 0 ? ` · ${t("item.breastMl")} ${formatMl(f.breastMl, lang)}` : ""
          }`;
    items.push({
      key: `f-${f.id}`,
      sortTime: f.datetime,
      displayTime: timeOf(f.datetime),
      icon: f.type === "breast" ? "🤱" : "🍼",
      title: f.type === "breast" ? t("item.breast") : t("item.bottle"),
      detail,
      kind: "feeding",
      cat: f.type === "breast" ? "breast" : "bottle",
      id: f.id,
    });
  }
  for (const s of data.sleeps) {
    const overnight = !!s.overnight;
    items.push({
      key: `s-${s.id}`,
      sortTime: overnight ? s.end : s.start,
      displayTime: timeOf(overnight ? s.end : s.start),
      icon: "😴",
      title: overnight ? t("item.sleptUntil") : t("item.sleep"),
      detail: overnight
        ? `${formatHours(s.dayHours ?? s.hours, lang)} · ${t("item.fromPrevNight", {
            t: timeOf(s.start),
          })}`
        : `${formatHours(s.hours, lang)} · ${timeOf(s.start)} → ${timeOf(s.end)}`,
      overnight,
      kind: "sleep",
      cat: "sleep",
      id: s.id,
    });
  }
  for (const e of data.eliminations) {
    let detail: string | undefined;
    if (e.type === "poop") {
      const parts: string[] = [];
      if (e.size) parts.push(`${t("item.size")} ${e.size}`);
      if (e.watery != null) {
        const wateryLabel =
          e.watery === 1 ? t("elim.formed") : e.watery === 3 ? t("elim.wateryLevel") : t("elim.middle");
        parts.push(`${t("item.watery")}: ${wateryLabel}`);
      }
      detail = parts.join(" · ") || undefined;
    }
    items.push({
      key: `e-${e.id}`,
      sortTime: e.datetime,
      displayTime: timeOf(e.datetime),
      icon: e.type === "pee" ? "💧" : "💩",
      title: e.type === "pee" ? t("item.pee") : t("item.poop"),
      detail,
      kind: "elimination",
      cat: e.type === "pee" ? "pee" : "poop",
      id: e.id,
    });
  }
  for (const s of data.supplements) {
    items.push({
      key: `supp-${s.id}`,
      sortTime: s.datetime,
      displayTime: timeOf(s.datetime),
      icon: "💊",
      title: supplementLabel(s.name, t),
      kind: "supplement",
      cat: "supplement",
      id: s.id,
    });
  }
  for (const s of data.showers) {
    items.push({
      key: `shower-${s.id}`,
      sortTime: s.datetime,
      displayTime: timeOf(s.datetime),
      icon: "🚿",
      title: t("item.shower"),
      kind: "shower",
      cat: "shower",
      id: s.id,
    });
  }
  for (const n of data.notes) {
    items.push({
      key: `note-${n.id}`,
      sortTime: n.datetime,
      displayTime: timeOf(n.datetime),
      icon: "📝",
      title: t("item.note"),
      detail: n.text,
      kind: "note",
      cat: "note",
      id: n.id,
    });
  }
  items.sort((a, b) => a.sortTime.localeCompare(b.sortTime));
  return items;
}

/** A group of events that share the same timestamp, shown as one row. */
interface Group {
  key: string;
  sortTime: string;
  displayTime: string;
  items: Item[];
}

function buildGroups(items: Item[]): Group[] {
  const groups: Group[] = [];
  for (const it of items) {
    const last = groups[groups.length - 1];
    if (last && last.sortTime === it.sortTime) {
      last.items.push(it);
    } else {
      groups.push({ key: it.sortTime, sortTime: it.sortTime, displayTime: it.displayTime, items: [it] });
    }
  }
  return groups;
}

/** Collect the records at one timestamp to pre-populate the "log at a time" form. */
function buildLogInitial(group: Group, data: TimelineData): LogInitial {
  const init: LogInitial = { datetime: group.sortTime };
  for (const item of group.items) {
    if (item.kind === "feeding") {
      const f = data.feedings.find((x) => x.id === item.id);
      if (!f) continue;
      if (f.type === "breast") init.breast = f;
      else init.bottle = f;
    } else if (item.kind === "sleep") {
      init.sleep = data.sleeps.find((x) => x.id === item.id) ?? null;
    } else if (item.kind === "elimination") {
      const e = data.eliminations.find((x) => x.id === item.id);
      if (!e) continue;
      if (e.type === "pee") init.pee = true;
      else init.poop = e;
    } else if (item.kind === "supplement") {
      const s = data.supplements.find((x) => x.id === item.id);
      if (s) init.supplements = [...(init.supplements ?? []), s.name];
    } else if (item.kind === "shower") {
      init.shower = true;
    } else if (item.kind === "note") {
      const n = data.notes.find((x) => x.id === item.id);
      if (n) init.note = n.text;
    }
  }
  init.deleteIds = {
    feedings: group.items.filter((i) => i.kind === "feeding").map((i) => i.id),
    sleeps: group.items.filter((i) => i.kind === "sleep").map((i) => i.id),
    eliminations: group.items.filter((i) => i.kind === "elimination").map((i) => i.id),
    supplements: group.items.filter((i) => i.kind === "supplement").map((i) => i.id),
    showers: group.items.filter((i) => i.kind === "shower").map((i) => i.id),
    notes: group.items.filter((i) => i.kind === "note").map((i) => i.id),
  };
  return init;
}

interface Props {
  date: string;
  refreshSignal?: number;
}

export function TimelineView({ date, refreshSignal }: Props) {
  const { lang, t } = useLang();
  const [data, setData] = useState<TimelineData | null>(null);
  const [modal, setModal] = useState<ModalKind>(null);
  const [editFeeding, setEditFeeding] = useState<Feeding | null>(null);
  const [editSleep, setEditSleep] = useState<Sleep | null>(null);
  const [editElim, setEditElim] = useState<Elimination | null>(null);
  const [editSupp, setEditSupp] = useState<Supplement | null>(null);
  const [editShower, setEditShower] = useState<Shower | null>(null);
  const [editNote, setEditNote] = useState<Note | null>(null);
  const [editLog, setEditLog] = useState<LogInitial | null>(null);
  const [logFormKey, setLogFormKey] = useState(0);
  const [addType, setAddType] = useState<FeedingType | ElimType | null>(null);
  const [hiddenCats, setHiddenCats] = useState<Set<Cat>>(new Set());
  // Bumped after every log change so the last-activity strip refetches.
  const [activityKey, setActivityKey] = useState(0);

  function toggleCat(cat: Cat) {
    setHiddenCats((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  }

  const refresh = useCallback(async () => {
    try {
      setData(await getTimeline(date));
      setActivityKey((k) => k + 1);
    } catch (e) {
      console.error(e);
    }
  }, [date]);

  // On day change: clear immediately (no stale flash), close modals, refetch with a guard.
  useEffect(() => {
    let cancelled = false;
    setData(null);
    setModal(null);
    setEditFeeding(null);
    setEditSleep(null);
    setEditElim(null);
    setEditSupp(null);
    setEditShower(null);
    setEditNote(null);
    setEditLog(null);
    setAddType(null);
    (async () => {
      try {
        const d = await getTimeline(date);
        if (!cancelled) setData(d);
      } catch (e) {
        console.error(e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [date, refreshSignal]);

  function openAdd(kind: Kind | "log", addType?: FeedingType | ElimType) {
    setEditFeeding(null);
    setEditSleep(null);
    setEditElim(null);
    setEditSupp(null);
    setEditShower(null);
    setEditNote(null);
    setEditLog(null);
    setAddType(addType ?? null);
    if (kind === "log") setLogFormKey((k) => k + 1);
    setModal(kind);
  }

  function openEdit(group: Group) {
    if (!data) return;
    // Multiple events at one timestamp: edit them together via the "log at a time" form.
    if (group.items.length > 1) {
      setEditLog(buildLogInitial(group, data));
      setLogFormKey((k) => k + 1);
      setModal("log");
      return;
    }
    const item = group.items[0];
    setEditLog(null);
    if (item.kind === "feeding") setEditFeeding(data.feedings.find((f) => f.id === item.id) ?? null);
    else if (item.kind === "sleep") setEditSleep(data.sleeps.find((s) => s.id === item.id) ?? null);
    else if (item.kind === "elimination")
      setEditElim(data.eliminations.find((e) => e.id === item.id) ?? null);
    else if (item.kind === "shower")
      setEditShower(data.showers.find((s) => s.id === item.id) ?? null);
    else if (item.kind === "note")
      setEditNote(data.notes.find((n) => n.id === item.id) ?? null);
    else setEditSupp(data.supplements.find((s) => s.id === item.id) ?? null);
    setModal(item.kind);
  }

  function closeModal() {
    setModal(null);
    setEditFeeding(null);
    setEditSleep(null);
    setEditElim(null);
    setEditSupp(null);
    setEditShower(null);
    setEditNote(null);
    setEditLog(null);
    setAddType(null);
  }

  async function handleDelete(group: Group) {
    if (!confirm(t("common.confirmDelete"))) return;
    try {
      for (const item of group.items) {
        if (item.kind === "feeding") await deleteFeeding(item.id);
        else if (item.kind === "sleep") await deleteSleep(item.id);
        else if (item.kind === "elimination") await deleteElimination(item.id);
        else if (item.kind === "shower") await deleteShower(item.id);
        else if (item.kind === "note") await deleteNote(item.id);
        else await deleteSupplement(item.id);
      }
      await refresh();
    } catch (e) {
      alert(String(e));
    }
  }

  const items = data ? buildItems(data, t, lang) : [];
  const groups = buildGroups(items);
  // Filter individual events within each group; drop groups with no visible events.
  const visibleGroups = groups
    .map((g) => ({ ...g, items: g.items.filter((it) => !hiddenCats.has(it.cat)) }))
    .filter((g) => g.items.length > 0);

  return (
    <>
      <LastActivityBar refreshKey={`${refreshSignal ?? 0}-${activityKey}`} />
      <NextFeedingBanner date={date} />
      {data && <DailySummaryCard daily={data.daily} />}

      <div className="add-sticky">
      <div className="add-bar">
        <button className="btn add-btn" onClick={() => openAdd("feeding", "breast")}>
          <span className="add-emoji">🤱</span>
          <span className="add-label">{t("add.breast")}</span>
        </button>
        <button className="btn add-btn" onClick={() => openAdd("feeding", "bottle")}>
          <span className="add-emoji">🍼</span>
          <span className="add-label">{t("add.bottle")}</span>
        </button>
        <button className="btn add-btn" onClick={() => openAdd("sleep")}>
          <span className="add-emoji">😴</span>
          <span className="add-label">{t("add.sleep")}</span>
        </button>
        <button className="btn add-btn" onClick={() => openAdd("elimination", "pee")}>
          <span className="add-emoji">💧</span>
          <span className="add-label">{t("add.pee")}</span>
        </button>
        <button className="btn add-btn" onClick={() => openAdd("elimination", "poop")}>
          <span className="add-emoji">💩</span>
          <span className="add-label">{t("add.poop")}</span>
        </button>
        <button className="btn add-btn" onClick={() => openAdd("shower")}>
          <span className="add-emoji">🚿</span>
          <span className="add-label">{t("add.shower")}</span>
        </button>
        <button className="btn add-btn" onClick={() => openAdd("supplement")}>
          <span className="add-emoji">💊</span>
          <span className="add-label">{t("add.supplement")}</span>
        </button>
        <button className="btn add-btn" onClick={() => openAdd("note")}>
          <span className="add-emoji">📝</span>
          <span className="add-label">{t("add.note")}</span>
        </button>
      </div>

      <button className="btn log-btn" onClick={() => openAdd("log")}>
        ⏱️ {t("add.log")}
      </button>
      </div>

      <div className="filter-bar">
        <span className="filter-label">{t("filter.title")}</span>
        {FILTER_CATS.map(({ cat, emoji, labelKey }) => {
          const hidden = hiddenCats.has(cat);
          return (
            <button
              key={cat}
              className={`filter-chip${hidden ? "" : " active"}`}
              onClick={() => toggleCat(cat)}
              aria-pressed={!hidden}
            >
              <span className="filter-emoji">{emoji}</span>
              <span>{t(labelKey)}</span>
            </button>
          );
        })}
      </div>

      <section className="card">
        <div className="timeline-head">
          <h2 className="card-title">
            {date === todayStr() ? t("timeline.today") : shortDate(date, lang)}
          </h2>
          {data && (
            <DayCutoffControl date={date} currentCutoff={data.cutoff} onChanged={refresh} />
          )}
        </div>
        <div className="timeline">
          {visibleGroups.length === 0 && (
            <div className="empty">
              {hiddenCats.size > 0 ? t("filter.noneShown") : t("item.noActivity")}
            </div>
          )}
          {visibleGroups.map((g) => (
            <div
              className={`timeline-item group${g.items.some((i) => i.overnight) ? " overnight" : ""}`}
              key={g.key}
            >
              <div className="timeline-time">{g.displayTime}</div>
              <div className="timeline-events">
                {g.items.map((it) => (
                  <div className="timeline-event" key={it.key}>
                    <div className="timeline-icon">{it.icon}</div>
                    <div className="timeline-main">
                      <div className="timeline-title">{it.title}</div>
                      {it.detail && <div className="timeline-detail">{it.detail}</div>}
                    </div>
                  </div>
                ))}
              </div>
              <div className="list-actions">
                <button className="btn ghost sm" onClick={() => openEdit(g)}>
                  {t("item.edit")}
                </button>
                <button className="btn ghost sm danger" onClick={() => handleDelete(g)}>
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <MilkCurve date={date} />

      <SleepCurve date={date} />

      <FeedingTrend date={date} />

      {modal === "feeding" && (
        <Modal title={editFeeding ? t("feeding.edit") : t("feeding.add")} onClose={closeModal}>
          <FeedingForm
            key={editFeeding?.id ?? "new"}
            date={date}
            cutoff={data?.cutoff}
            initial={editFeeding}
            initialType={addType as FeedingType | undefined}
            onSubmit={async () => {
              closeModal();
              await refresh();
            }}
            onSaved={refresh}
            onCancel={closeModal}
          />
        </Modal>
      )}
      {modal === "sleep" && (
        <Modal title={editSleep ? t("sleep.edit") : t("sleep.add")} onClose={closeModal}>
          <SleepForm
            key={editSleep?.id ?? "new"}
            date={date}
            cutoff={data?.cutoff}
            initial={editSleep}
            onSubmit={async () => {
              closeModal();
              await refresh();
            }}
            onCancel={closeModal}
          />
        </Modal>
      )}
      {modal === "elimination" && (
        <Modal title={editElim ? t("elim.edit") : t("elim.add")} onClose={closeModal}>
          <EliminationForm
            key={editElim?.id ?? "new"}
            date={date}
            cutoff={data?.cutoff}
            initial={editElim}
            initialType={addType as ElimType | undefined}
            onSubmit={async () => {
              closeModal();
              await refresh();
            }}
            onCancel={closeModal}
          />
        </Modal>
      )}
      {modal === "supplement" && (
        <Modal title={editSupp ? t("supp.edit") : t("supp.add")} onClose={closeModal}>
          <SupplementForm
            key={editSupp?.id ?? "new"}
            date={date}
            cutoff={data?.cutoff}
            initial={editSupp}
            onSubmit={async () => {
              closeModal();
              await refresh();
            }}
            onCancel={closeModal}
          />
        </Modal>
      )}
      {modal === "shower" && (
        <Modal title={editShower ? t("shower.edit") : t("shower.add")} onClose={closeModal}>
          <ShowerForm
            key={editShower?.id ?? "new"}
            date={date}
            cutoff={data?.cutoff}
            initial={editShower}
            onSubmit={async () => {
              closeModal();
              await refresh();
            }}
            onCancel={closeModal}
          />
        </Modal>
      )}
      {modal === "note" && (
        <Modal title={editNote ? t("note.edit") : t("note.add")} onClose={closeModal}>
          <NoteForm
            key={editNote?.id ?? "new"}
            date={date}
            cutoff={data?.cutoff}
            initial={editNote}
            onSubmit={async () => {
              closeModal();
              await refresh();
            }}
            onCancel={closeModal}
          />
        </Modal>
      )}
      {modal === "log" && (
        <Modal title={t("log.title")} onClose={closeModal}>
          <LogForm
            key={logFormKey}
            date={date}
            cutoff={data?.cutoff}
            initial={editLog}
            onSubmit={async () => {
              closeModal();
              await refresh();
            }}
            onSaved={refresh}
            onCancel={closeModal}
          />
        </Modal>
      )}
    </>
  );
}
