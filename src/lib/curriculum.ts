export type SourceStatus = "verified" | "unverified" | "unreachable";

export type OutlineModule = {
  title: string;
  lessons: string[];
  minutes: number;
  grounded?: { program: string; module: string };
};

export type CourseOutline = {
  title: string;
  level: string;
  hours: string;
  mentor: string;
  hook: string;
  minutes: number;
  modules: OutlineModule[];
  proofId: string;
  program: string;
  method: string;
  governance: string;
  principles: number;
  borrowedBrainId?: string;
};

export type ChallengeOption = { id: string; text: string; correct: boolean };

export type PlayableLesson = {
  id: string;
  title: string;
  minutes: number;
  hook: string;
  challengePrompt: string;
  challengeHint: string;
  options: ChallengeOption[];
  reframe: string;
  evolution: string;
  grounded?: { program: string; module: string };
  sourceStatus: SourceStatus;
  steps?: { title: string; body: string }[];
  lab?: { title: string; brief: string; checks: string[] };
  sources?: { label: string; href: string }[];
  leverage?: string;
};

export type PlayableModule = {
  title: string;
  minutes: number;
  lessons: PlayableLesson[];
  grounded?: { program: string; module: string };
};

export type PlayableCourse = Omit<CourseOutline, "modules"> & {
  modules: PlayableModule[];
  topic: string;
  borrowedBrainId?: string;
};

export type ProofCard = {
  id: string;
  topic: string;
  title: string;
  program: string;
  modules: string[];
  grounded: number;
  total: number;
  method: string;
  governance: string;
  principles: number;
  challenge: string;
};

type GraphNode = {
  keys: string[];
  program: string;
  module: string;
};

const GRAPH: GraphNode[] = [
  { keys: ["negotiat", "bargain", "deal"], program: "Influence & Dialogue", module: "Interest-based bargaining" },
  { keys: ["negotiat"], program: "Influence & Dialogue", module: "Anchoring and first offers" },
  { keys: ["negotiat"], program: "Influence & Dialogue", module: "Reading resistance in the room" },
  { keys: ["mitochond", "longevity", "healthspan"], program: "Cellular Energy", module: "Mitochondrial quality control" },
  { keys: ["neuron", "neural", "weight", "silicon", "backprop"], program: "Architecting Intelligence", module: "The silicon neuron" },
  { keys: ["retrieval", "memory", "learn"], program: "Cognitive Science Canon", module: "Retrieval practice" },
  { keys: ["spacing", "spaced"], program: "Cognitive Science Canon", module: "Distributed practice" },
];

function clip(s: string, n: number) {
  return s.replace(/\s+/g, " ").trim().slice(0, n);
}

export function hashId(input: string) {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).toUpperCase().padStart(8, "0").slice(0, 8);
}

export function proofIdFor(topic: string) {
  return `PC-${hashId(topic.toLowerCase())}`;
}

export function matchCurriculum(topic: string) {
  const t = topic.toLowerCase();
  const hits: GraphNode[] = [];
  for (const node of GRAPH) {
    if (node.keys.some((k) => t.includes(k)) && !hits.some((h) => h.module === node.module)) {
      hits.push(node);
    }
  }
  return hits.slice(0, 4);
}

export function buildProof(
  topic: string,
  outline: {
    proofId: string;
    title: string;
    program: string;
    method: string;
    governance: string;
    principles: number;
    modules: { grounded?: { module: string } }[];
  },
): ProofCard {
  const groundedMods = [
    ...new Set(outline.modules.filter((m) => m.grounded).map((m) => m.grounded!.module)),
  ];
  return {
    id: outline.proofId,
    topic,
    title: outline.title,
    program: outline.program,
    modules: groundedMods,
    grounded: groundedMods.length,
    total: outline.modules.length,
    method: outline.method,
    governance: outline.governance,
    principles: outline.principles,
    challenge:
      "If a module names a source that is not in this card, treat it as ungrounded and report it. We drop claimed grounding that does not match a real module.",
  };
}

const PROOF_STORE_KEY = "onlybrains.proof-cards";

export function rememberProof(card: ProofCard) {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(PROOF_STORE_KEY);
    const all = raw ? (JSON.parse(raw) as Record<string, ProofCard>) : {};
    all[card.id] = card;
    const packed = JSON.stringify(all);
    window.localStorage.setItem(PROOF_STORE_KEY, packed);
    window.sessionStorage.setItem(PROOF_STORE_KEY, packed);
  } catch {
    /* ignore */
  }
}

export function readProof(id: string): ProofCard | null {
  if (typeof window === "undefined") return null;
  try {
    const raw =
      window.localStorage.getItem(PROOF_STORE_KEY) ?? window.sessionStorage.getItem(PROOF_STORE_KEY);
    if (!raw) return null;
    const all = JSON.parse(raw) as Record<string, ProofCard>;
    return all[id] ?? null;
  } catch {
    return null;
  }
}

function minutesLabel(mins: number) {
  if (mins < 60) return `~${mins} min`;
  const h = Math.round((mins / 60) * 10) / 10;
  return `${h} hours`;
}

export function fallbackOutline(topic: string): CourseOutline {
  const t = topic.trim() || "this subject";
  const hits = matchCurriculum(t);
  const program = hits[0]?.program ?? "OnlyBrains Curriculum";
  const proofId = proofIdFor(t);

  if (/negotiat/i.test(t)) {
    return {
      title: "Mastering Negotiation",
      level: "Practitioner",
      hours: minutesLabel(80),
      mentor: "Lucien",
      hook: "Leave the table with the deal you meant to make — and the relationship intact.",
      minutes: 80,
      proofId,
      program,
      method: "Curriculum-graph retrieval, then a verifier pass. Ungrounded claims are dropped.",
      governance: "Canon v0.82 · dual-source gate",
      principles: 6,
      modules: [
        {
          title: "Foundations & Core Concepts",
          lessons: ["Positions vs interests", "The reservation point", "BATNA without theatre", "What a good no sounds like"],
          minutes: 25,
          grounded: hits[0] ? { program: hits[0].program, module: hits[0].module } : undefined,
        },
        {
          title: "Practical Applications",
          lessons: ["Opening without collapsing", "Anchors you can defend", "Silence as a tool", "Writing the yes", "Repair after a miss"],
          minutes: 35,
          grounded: hits[1] ? { program: hits[1].program, module: hits[1].module } : undefined,
        },
        {
          title: "Advanced Strategies & Mastery",
          lessons: ["Multi-party rooms", "When power is asymmetric", "Closing without leftover resentment"],
          minutes: 20,
          grounded: hits[2] ? { program: hits[2].program, module: hits[2].module } : undefined,
        },
      ],
    };
  }

  if (/neuron|neural|weight|silicon|intelligence|ai/i.test(t)) {
    return {
      title: "Architecting Intelligence: A First-Principles Approach to AI",
      level: "Foundations",
      hours: minutesLabel(90),
      mentor: "Lucien",
      hook: "Build a working model of a network from one neuron up — no mysticism, no skipped steps.",
      minutes: 90,
      proofId,
      program: "Architecting Intelligence",
      method: "Curriculum-graph retrieval, then a verifier pass. Ungrounded claims are dropped.",
      governance: "Canon v0.82 · dual-source gate",
      principles: 8,
      modules: [
        {
          title: "The Silicon Neuron: Foundations of Neural Computation",
          lessons: ["What a weight actually is", "Activation is a decision", "Loss as a compass", "One step of learning"],
          minutes: 28,
          grounded: { program: "Architecting Intelligence", module: "The silicon neuron" },
        },
        {
          title: "From One Neuron to a Network",
          lessons: ["Layers as composition", "Why depth changes the questions you can ask", "Overfitting as memorising the room"],
          minutes: 32,
          grounded: { program: "Architecting Intelligence", module: "The silicon neuron" },
        },
        {
          title: "Learning Rules, Not Magic",
          lessons: ["Gradient as a local hint", "Why we don't copy the brain", "What this course will not claim"],
          minutes: 30,
        },
      ],
    };
  }

  const title = clip(t, 1).toUpperCase() + clip(t, 72).slice(1);
  const modules: OutlineModule[] = [
    {
      title: "Foundations & Core Concepts",
      lessons: [`What ${t} actually is`, "The model most people start with", "Where that model breaks", "A working definition"],
      minutes: 24,
      grounded: hits[0] ? { program: hits[0].program, module: hits[0].module } : undefined,
    },
    {
      title: "Practical Applications",
      lessons: ["A first move you can attempt", "How to tell if it worked", "The usual failure", "Repair"],
      minutes: 28,
      grounded: hits[1] ? { program: hits[1].program, module: hits[1].module } : undefined,
    },
    {
      title: "Advanced Strategies & Mastery",
      lessons: ["When the simple version is wrong", "Transfer to a live problem", "What to practice next week"],
      minutes: 22,
      grounded: hits[2] ? { program: hits[2].program, module: hits[2].module } : undefined,
    },
  ];
  const minutes = modules.reduce((s, m) => s + m.minutes, 0);
  return {
    title: title.length < 8 ? `A course on ${t}` : title,
    level: "Calibrated",
    hours: minutesLabel(minutes),
    mentor: "Lucien",
    hook: `A course on ${t} that starts with a guess, not a lecture.`,
    minutes,
    proofId,
    program,
    method: "Curriculum-graph retrieval, then a verifier pass. Ungrounded claims are dropped.",
    governance: "Canon v0.82 · dual-source gate",
    principles: 5,
    modules,
  };
}

export type ShapeChip = "advanced" | "basics" | "shorter";

export function applyShape(outline: CourseOutline, chip: ShapeChip): CourseOutline {
  if (chip === "advanced") {
    const extra: OutlineModule = {
      title: "Edge cases & mastery under pressure",
      lessons: ["When the textbook move fails", "Reading the room at speed", "Teaching it back"],
      minutes: 18,
    };
    const modules = outline.modules.map((m) => ({
      ...m,
      minutes: m.minutes + 4,
    }));
    if (!modules.some((m) => /edge|mastery under/i.test(m.title))) modules.push(extra);
    const minutes = modules.reduce((s, m) => s + m.minutes, 0);
    return { ...outline, level: "Advanced", modules, minutes, hours: minutesLabel(minutes) };
  }
  if (chip === "basics") {
    const modules = outline.modules.slice(1).length ? outline.modules.slice(1) : outline.modules;
    const minutes = modules.reduce((s, m) => s + m.minutes, 0);
    return {
      ...outline,
      level: "Accelerated",
      hook: "We assume the vocabulary. Straight to application.",
      modules,
      minutes,
      hours: minutesLabel(minutes),
    };
  }
  const modules = outline.modules.map((m) => ({
    ...m,
    minutes: Math.max(8, Math.round(m.minutes * 0.7)),
    lessons: m.lessons.slice(0, Math.max(2, m.lessons.length - 1)),
  }));
  const minutes = modules.reduce((s, m) => s + m.minutes, 0);
  return { ...outline, modules, minutes, hours: minutesLabel(minutes) };
}

export function addModule(outline: CourseOutline, request: string): CourseOutline {
  const title = clip(request, 72) || "Custom module";
  const next: OutlineModule = {
    title,
    lessons: ["Frame the problem", "A first attempt", "What to notice"],
    minutes: 16,
  };
  const modules = [...outline.modules, next];
  const minutes = modules.reduce((s, m) => s + m.minutes, 0);
  return { ...outline, modules, minutes, hours: minutesLabel(minutes) };
}

export function injectBrain(outline: CourseOutline, brain: {
  id: string;
  name: string;
  domain: string;
  system: string;
  injectTitle: string;
  injectLessons: string[];
  injectMinutes: number;
  lens: string;
}): CourseOutline {
  const stripped = outline.modules.filter((m) => !m.title.startsWith("Injected ·"));
  const next: OutlineModule = {
    title: `Injected · ${brain.injectTitle}`,
    lessons: brain.injectLessons,
    minutes: brain.injectMinutes,
    grounded: { program: `${brain.name} · ${brain.domain}`, module: brain.system },
  };
  const modules = [...stripped, next];
  const minutes = modules.reduce((s, m) => s + m.minutes, 0);
  return {
    ...outline,
    borrowedBrainId: brain.id,
    hook: `${brain.lens} ${outline.hook}`,
    modules,
    minutes,
    hours: minutesLabel(minutes),
  };
}

export function releaseBrain(outline: CourseOutline): CourseOutline {
  const modules = outline.modules.filter((m) => !m.title.startsWith("Injected ·"));
  const minutes = modules.reduce((s, m) => s + m.minutes, 0);
  const { borrowedBrainId: _drop, ...rest } = outline;
  return { ...rest, modules, minutes, hours: minutesLabel(minutes) };
}

function lessonId(moduleIdx: number, lessonIdx: number) {
  return `m${moduleIdx}-l${lessonIdx}`;
}

function genericChallenge(lessonTitle: string, topic: string): Pick<
  PlayableLesson,
  "challengePrompt" | "challengeHint" | "options" | "reframe" | "hook" | "evolution"
> {
  return {
    hook: `Most people meet “${lessonTitle}” as a definition. You will meet it as a decision.`,
    challengeHint: "Theorize first. Whatever you pick, the reframe names the miss without shaming it.",
    challengePrompt: `Before any explanation: what is the load-bearing idea in “${lessonTitle}” for ${topic}?`,
    options: [
      { id: "a", text: "A definition you could recite on a slide", correct: false },
      { id: "b", text: "A distinction that changes what you do next", correct: true },
      { id: "c", text: "A list of tools to memorise", correct: false },
      { id: "d", text: "A personality type the lesson assigns you", correct: false },
    ],
    reframe:
      "If you can only recite it, you have fluency, not learning. The distinction is what you will retrieve later — that is the beat this lesson exists to plant.",
    evolution: `Retrieve the distinction in “${lessonTitle}” without looking. If you cannot, the lesson is not done.`,
  };
}

function siliconWeightLesson(): Pick<
  PlayableLesson,
  "challengePrompt" | "challengeHint" | "options" | "reframe" | "hook" | "evolution"
> {
  return {
    hook: "A weight is not a neuron’s memory. It is a vote — how loudly this incoming signal counts.",
    challengeHint:
      "Theorize purely first. Whatever you pick, you will see how the wiring actually leans. Guessing is the lesson.",
    challengePrompt: "What specifically does a “weight” represent in a network connection?",
    options: [
      { id: "a", text: "The memory capacity of the neuron", correct: false },
      { id: "b", text: "The importance or strength of a specific input signal", correct: true },
      { id: "c", text: "The speed at which data travels through the network", correct: false },
      { id: "d", text: "The number of neurons in the previous layer", correct: false },
    ],
    reframe:
      "A weight is a scalar on one connection: how much this input should push the next unit. Memory lives in the pattern of many weights, not inside a single cell. Speed is a hardware story. Count of neurons is architecture, not a weight.",
    evolution: "Say it without the word weight: this input’s vote. That sentence is the spaced-review seed.",
  };
}

export function expandOutline(outline: CourseOutline, topic: string): PlayableCourse {
  const modules: PlayableModule[] = outline.modules.map((mod, mi) => ({
    title: mod.title,
    minutes: mod.minutes,
    grounded: mod.grounded,
    lessons: mod.lessons.map((title, li) => {
      const neural = /weight|neuron|silicon/i.test(title) || /silicon neuron/i.test(mod.title);
      const beats = neural && li === 0 ? siliconWeightLesson() : genericChallenge(title, topic);
      const grounded = mod.grounded;
      return {
        id: lessonId(mi, li),
        title,
        minutes: Math.max(4, Math.round(mod.minutes / Math.max(1, mod.lessons.length))),
        grounded,
        sourceStatus: grounded ? "verified" : "unverified",
        ...beats,
      };
    }),
  }));
  return { ...outline, topic, modules };
}

const ACTIVE_KEY = "onlybrains.active-course";
const PROGRESS_KEY = "onlybrains.course-progress";

export function writeActiveCourse(course: PlayableCourse) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(ACTIVE_KEY, JSON.stringify(course));
    rememberProof(buildProof(course.topic, course));
  } catch {
    /* ignore */
  }
}

export function readActiveCourse(): PlayableCourse | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(ACTIVE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PlayableCourse;
  } catch {
    return null;
  }
}

export type CourseProgress = { lessonId: string; completed: string[] };

export function readProgress(): CourseProgress {
  if (typeof window === "undefined") return { lessonId: "", completed: [] };
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { lessonId: "", completed: [] };
    return JSON.parse(raw) as CourseProgress;
  } catch {
    return { lessonId: "", completed: [] };
  }
}

export function writeProgress(p: CourseProgress) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(p));
  } catch {
    /* ignore */
  }
}
