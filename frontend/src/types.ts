export type Sex = "male" | "female";

export interface Baby {
  birthday: string | null;
  sex: Sex | null;
  name: string | null;
  dayCutoff: string | null; // HH:MM, when the day starts (for sleep attribution)
}

export interface DayCutoffData {
  global: string;
  overrides: Record<string, string>; // YYYY-MM-DD -> HH:MM
}

export type FeedingType = "breast" | "bottle";
export type Side = "left" | "right" | "na";

export interface WeightEntry {
  weight: number;
  side: Side;
  time?: string; // optional HH:MM when this weight was taken (per-breast duration)
}

export interface Feeding {
  id: string;
  datetime: string;
  type: FeedingType;
  weights: WeightEntry[];
  directBreastMl?: number | null; // breast entered directly in ml (no weights)
  bottleFormulaMl: number | null;
  bottleBreastMl: number | null;
  breastMl: number;
  leftMl: number;
  rightMl: number;
  formulaMl: number;
  leftMinutes?: number;
  rightMinutes?: number;
}

export interface FeedingInput {
  datetime: string;
  type: FeedingType;
  weights?: WeightEntry[];
  directBreastMl?: number | null; // breast entered directly in ml (no weights)
  bottleFormulaMl?: number | null;
  bottleBreastMl?: number | null;
}

export type SleepMode = "start_end" | "duration_end";

export interface Sleep {
  id: string;
  mode: SleepMode;
  startTime: string | null;
  endTime: string;
  durationHours: number | null;
  start: string;
  end: string;
  hours: number;
  overnight?: boolean;
  dayHours?: number;
}

export interface SleepInput {
  mode: SleepMode;
  startTime?: string | null;
  endTime: string;
  durationHours?: number | null;
}

export type ElimType = "pee" | "poop";
export type PoopSize = "S" | "M" | "L";

export interface Elimination {
  id: string;
  datetime: string;
  type: ElimType;
  size: PoopSize | null;
  watery: number | null;
}

export interface EliminationInput {
  datetime: string;
  type: ElimType;
  size?: PoopSize | null;
  watery?: number | null;
}

/** One request to log several events at the same timestamp. */
export interface LogRequest {
  datetime: string;
  breastMl?: number | null; // total (when the split is unknown)
  leftMl?: number | null;
  rightMl?: number | null;
  beforeWeight?: number | null;
  leftTime?: string | null;
  rightTime?: string | null;
  formulaMl?: number | null;
  bottleBreastMl?: number | null;
  sleepHours?: number | null;
  pee?: boolean;
  poop?: boolean;
  poopSize?: PoopSize | null;
  poopWatery?: number | null;
  shower?: boolean;
  note?: string; // free-form remark/note
  supplements?: string[];
}

export interface Supplement {
  id: string;
  name: string;
  datetime: string;
}

export interface Shower {
  id: string;
  datetime: string;
}

export interface Note {
  id: string;
  datetime: string;
  text: string;
}

/** Ids of the records created by a single "log at a time" save, grouped by kind. */
export interface LogCreatedIds {
  feedings: string[];
  sleeps: string[];
  eliminations: string[];
  supplements: string[];
  showers: string[];
  notes: string[];
}

/**
 * The events at one timestamp, used to pre-populate the "log at a time" form
 * when editing a merged timeline row. On save the old records (deleteIds) are
 * removed and the (possibly changed) set is re-created at `datetime`.
 */
export interface LogInitial {
  datetime: string;
  breast?: Feeding | null;
  bottle?: Feeding | null;
  sleep?: Sleep | null;
  pee?: boolean;
  poop?: Elimination | null;
  shower?: boolean;
  supplements?: string[];
  note?: string;
  deleteIds?: {
    feedings: string[];
    sleeps: string[];
    eliminations: string[];
    supplements: string[];
    showers: string[];
    notes: string[];
  };
}

export interface DailySummary {
  date: string;
  breastMl: number;
  formulaMl: number;
  totalMl: number;
  sleepHours: number;
  peeCount: number;
  poopCount: number;
  showerCount: number;
  supplements: string[];
  vitaminD: boolean;
}

/** Most recent timestamp per activity kind (any day), for the last-activity strip. */
export interface LastActivity {
  breast: string | null;
  bottle: string | null;
  poop: string | null;
  shower: string | null;
  waking: string | null;
}

export interface TimelineData {
  date: string;
  feedings: Feeding[];
  sleeps: Sleep[];
  eliminations: Elimination[];
  supplements: Supplement[];
  showers: Shower[];
  notes: Note[];
  daily: DailySummary;
  cutoff: string;
}

export interface CurvePoint {
  t: number; // hours since the day's cutoff (0..24)
  ml: number; // cumulative ml up to that time
}
export interface CurveEvent {
  t: number;
  ml: number;
  type: "supplement" | "poop";
}
export interface MilkCurveData {
  cutoff: string;
  today: CurvePoint[];
  compare: CurvePoint[] | null;
  compareDays: number;
  events: CurveEvent[];
}

export interface SleepCurvePoint {
  t: number; // hours since the day's cutoff (0..24)
  hours: number; // cumulative sleep hours up to that time
}
export interface SleepCurveEvent {
  t: number;
  hours: number;
}
export interface SleepCurveData {
  cutoff: string;
  today: SleepCurvePoint[];
  compare: SleepCurvePoint[] | null;
  compareDays: number;
  events: SleepCurveEvent[];
}

export interface MilkPoint {
  date: string;
  breast: number;
  formula: number;
  total: number;
  left: number;
  right: number;
}
export interface HourPoint {
  date: string;
  hours: number;
}
export interface CountPoint {
  date: string;
  count: number;
}
export interface Bedtime {
  avgStartHour: number | null;
  count: number;
}
export interface StatsData {
  milk: MilkPoint[];
  sleep: HourPoint[];
  poop: CountPoint[];
  pee: CountPoint[];
  bedtime: Bedtime;
}

export interface GrowthMeasurement {
  datetime: string;
  date: string;
  weightKg: number;
  ageDays: number;
  percentile: number;
}
export interface GrowthCurves {
  ageMonths: number[];
  p3: number[];
  p15: number[];
  p50: number[];
  p85: number[];
  p97: number[];
}
export interface GrowthLatest {
  weightKg: number;
  ageDays: number;
  percentile: number;
}
export interface SleepTodBin {
  hour: number; // 0-23 clock hour
  hours: number; // average hours of sleep in that hour, per day
}
export interface SleepTodData {
  days: number;
  bins: SleepTodBin[];
}

export interface GrowthData {
  sex: Sex | null;
  birthday: string | null;
  measurements: GrowthMeasurement[];
  curves: GrowthCurves | null;
  latest: GrowthLatest | null;
}
