export type AxisKey = "clarity" | "agency" | "risk" | "timeHorizon" | "regularity";

export type Vitals = {
  sleep: number;
  nutrition: number;
  stress: number;
  exercise: number;
  focus: number;
};

export type Milestone = {
  id: string;
  title: string;
  date: string;
  strand: string;
  decay: number;
  entropy: number;
  note: string;
};

export type Aha = {
  id: string;
  at: string;
  level: number;
  trigger: string;
  insight: string;
};

export type Isotope = {
  id: string;
  label: string;
  from: string;
};

export type Simulation = {
  id: string;
  goal: string;
  at: string;
  axes: Record<AxisKey, number>;
  personality: { label: string; dominant: AxisKey };
  milestones: Milestone[];
  isotopes: Isotope[];
};

export type LightconeState = {
  vitals: Vitals;
  simulations: Simulation[];
  ahas: Aha[];
  activeId: string | null;
};

const KEY = "onlybrains.lightcone";

export const AXES: { key: AxisKey; label: string }[] = [
  { key: "clarity", label: "Clarity" },
  { key: "agency", label: "Agency" },
  { key: "risk", label: "Risk" },
  { key: "timeHorizon", label: "Time horizon" },
  { key: "regularity", label: "Regularity" },
];

export const DEFAULT_VITALS: Vitals = {
  sleep: 70,
  nutrition: 62,
  stress: 40,
  exercise: 55,
  focus: 68,
};

const empty: LightconeState = {
  vitals: DEFAULT_VITALS,
  simulations: [],
  ahas: [],
  activeId: null,
};

export function readLightcone(): LightconeState {
  if (typeof window === "undefined") return empty;
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as LightconeState;
    return {
      vitals: { ...DEFAULT_VITALS, ...parsed.vitals },
      simulations: Array.isArray(parsed.simulations) ? parsed.simulations : [],
      ahas: Array.isArray(parsed.ahas) ? parsed.ahas : [],
      activeId: parsed.activeId ?? parsed.simulations[0]?.id ?? null,
    };
  } catch {
    return empty;
  }
}

export function writeLightcone(state: LightconeState) {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
}

function clip(s: string, n: number) {
  return s.replace(/\s+/g, " ").trim().slice(0, n);
}

function addDays(base: Date, days: number) {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function simulateGoal(goal: string, vitals: Vitals): Simulation {
  const text = clip(goal, 120) || "an unnamed future";
  const now = new Date();
  const load = Math.round((vitals.stress + (100 - vitals.focus) + (100 - vitals.sleep)) / 3);
  const fuel = Math.round((vitals.focus + vitals.sleep + vitals.exercise) / 3);
  const axes: Record<AxisKey, number> = {
    clarity: clamp(38 + Math.round(fuel * 0.35) - Math.round(text.length % 7)),
    agency: clamp(44 + Math.round(vitals.exercise * 0.28) + (/\bceo|found|build|ship\b/i.test(text) ? 12 : 0)),
    risk: clamp(22 + Math.round(load * 0.4) + (/\brisk|fail|bet\b/i.test(text) ? 10 : 0)),
    timeHorizon: clamp(30 + Math.round(vitals.sleep * 0.2) + (/\byear|decade|long\b/i.test(text) ? 18 : 8)),
    regularity: clamp(28 + Math.round(vitals.nutrition * 0.25) + Math.round(vitals.exercise * 0.15)),
  };
  const dominant = (Object.entries(axes) as [AxisKey, number][]).sort((a, b) => b[1] - a[1])[0]![0];
  const personality =
    dominant === "agency"
      ? "Strategic explorer"
      : dominant === "clarity"
        ? "Pattern reader"
        : dominant === "risk"
          ? "Constraint cartographer"
          : dominant === "timeHorizon"
            ? "Long-clock mind"
            : "Practice architect";

  const beats = [
    { title: `Name the constraint in ${text}`, strand: "Clarity", days: 14, note: "What would make this future refuse you." },
    { title: "First proof you can show", strand: "Agency", days: 28, note: "A thing that exists, not a plan." },
    { title: "Required skill, not a vibe", strand: "Knowledge", days: 45, note: "One module you cannot skip." },
    { title: "Give the risk a date", strand: "Risk", days: 60, note: "The loss you can actually name." },
    { title: "Sleep and fuel as protocol", strand: "Health", days: 75, note: "The body that has to carry the cone." },
  ];

  return {
    id: `lc-${now.getTime().toString(36)}`,
    goal: text,
    at: now.toISOString(),
    axes,
    personality: { label: personality, dominant },
    milestones: beats.map((b, i) => ({
      id: `m-${now.getTime()}-${i}`,
      title: b.title,
      date: addDays(now, b.days),
      strand: b.strand,
      decay: clamp(8 + load * 0.2 + i * 4),
      entropy: clamp(10 + (100 - fuel) * 0.25 + i * 6),
      note: b.note,
    })),
    isotopes: [
      { id: "iso-dna", label: "Cognitive DNA", from: "Your living blueprint feeds the cone." },
      { id: "iso-goal", label: "This goal", from: text },
      { id: "iso-vitals", label: "Session vitals", from: "Sleep, fuel, stress, motion, focus — you set these. Not a sensor." },
    ],
  };
}

export function addAha(trigger: string, insight: string, level: number): Aha {
  return {
    id: `aha-${Date.now().toString(36)}`,
    at: new Date().toISOString().slice(0, 10),
    level: clamp(level, 1, 10),
    trigger: clip(trigger, 140),
    insight: clip(insight, 180),
  };
}

function clamp(n: number, lo = 8, hi = 96) {
  return Math.max(lo, Math.min(hi, Math.round(n)));
}
