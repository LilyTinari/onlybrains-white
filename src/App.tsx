import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Compass,
  GraduationCap,
  House,
  Library,
  Sparkles,
  Users,
} from "lucide-react";
import { allBrains, type BorrowedBrain } from "./lib/bab";
import {
  applyShape,
  buildProof,
  expandOutline,
  fallbackOutline,
  injectBrain,
  readProof,
  rememberProof,
  type CourseOutline,
  type PlayableCourse,
  type PlayableLesson,
  type ProofCard,
  type ShapeChip,
} from "./lib/curriculum";
import { DEFAULT_VITALS, simulateGoal, type Simulation } from "./lib/lightcone";

type View = "home" | "course" | "library" | "study" | "specialists" | "goals" | "certificate" | "proof";

type Saved = { topic: string; outline: CourseOutline; at: string };

const LIBRARY = "onlybrains.white.library";
const SUBJECTS = ["Deep learning", "Negotiation", "Mitochondria", "Memory", "Calculus", "Python"];

const CATALOG = [
  { topic: "Deep learning", line: "What a weight actually does, before the vocabulary." },
  { topic: "Negotiation", line: "The distinction that changes the next offer." },
  { topic: "Mitochondria", line: "Energy, recovery, and what the cell would refuse." },
  { topic: "How memory works", line: "Why answering first beats rereading." },
  { topic: "Spaced practice", line: "When to come back, so it stays." },
  { topic: "Python", line: "A working course, even when the graph has no exact match." },
];

function readLibrary(): Saved[] {
  try {
    const raw = localStorage.getItem(LIBRARY);
    return raw ? (JSON.parse(raw) as Saved[]) : [];
  } catch {
    return [];
  }
}

function writeLibrary(rows: Saved[]) {
  localStorage.setItem(LIBRARY, JSON.stringify(rows.slice(0, 24)));
}

const NAV: { id: View; label: string; icon: typeof House }[] = [
  { id: "home", label: "Home", icon: House },
  { id: "course", label: "Course", icon: BookOpen },
  { id: "library", label: "My courses", icon: Library },
  { id: "study", label: "Study", icon: GraduationCap },
  { id: "specialists", label: "Specialists", icon: Users },
  { id: "goals", label: "Goals", icon: Compass },
];

export function App() {
  const [view, setView] = useState<View>("home");
  const [topic, setTopic] = useState("");
  const [saved, setSaved] = useState<Saved[]>([]);
  const [outline, setOutline] = useState<CourseOutline | null>(null);
  const [activeTopic, setActiveTopic] = useState("");
  const [playable, setPlayable] = useState<PlayableCourse | null>(null);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [done, setDone] = useState<string[]>([]);
  const [goal, setGoal] = useState("Ship a small product people can try");
  const [plan, setPlan] = useState<Simulation | null>(null);
  const [proof, setProof] = useState<ProofCard | null>(null);
  const [learner, setLearner] = useState("Learner");

  useEffect(() => {
    setSaved(readLibrary());
  }, []);

  const lessons = useMemo(() => {
    if (!playable) return [] as PlayableLesson[];
    return playable.modules.flatMap((m) => m.lessons);
  }, [playable]);
  const lesson = lessons[index];
  const finished = playable ? lessons.length > 0 && lessons.every((l) => done.includes(l.id)) : false;

  function openOutline(nextTopic: string, next: CourseOutline) {
    const card = buildProof(nextTopic, next);
    rememberProof(card);
    setProof(card);
    setOutline(next);
    setActiveTopic(nextTopic);
    setPlayable(null);
    setView("course");
    const row: Saved = { topic: nextTopic, outline: next, at: new Date().toISOString() };
    const nextRows = [row, ...readLibrary().filter((r) => r.topic.toLowerCase() !== nextTopic.toLowerCase())];
    writeLibrary(nextRows);
    setSaved(nextRows);
  }

  function generate(value = topic) {
    const clean = value.trim();
    if (!clean) return;
    setTopic(clean);
    openOutline(clean, fallbackOutline(clean));
  }

  function shape(chip: ShapeChip) {
    if (!outline) return;
    openOutline(activeTopic, applyShape(outline, chip));
  }

  function addSpecialist(brain: BorrowedBrain) {
    if (!outline) {
      setView("home");
      return;
    }
    openOutline(activeTopic, injectBrain(outline, brain));
  }

  function startStudy(source = outline, sourceTopic = activeTopic) {
    if (!source) return;
    const course = expandOutline(source, sourceTopic);
    setPlayable(course);
    setIndex(0);
    setPicked(null);
    setDone([]);
    setView("study");
  }

  function answer(id: string) {
    if (!lesson || picked) return;
    setPicked(id);
    if (!done.includes(lesson.id)) setDone((d) => [...d, lesson.id]);
  }

  return (
    <div className="shell">
      <aside className="side">
        <button className="brand" type="button" onClick={() => setView("home")}>
          <span className="mark">Ob</span>
          <span>
            <strong>OnlyBrains</strong>
          </span>
        </button>
        <nav className="nav" aria-label="Primary">
          {NAV.map((item) => {
            const Icon = item.icon;
            return (
              <button key={item.id} type="button" className={view === item.id ? "on" : ""} onClick={() => setView(item.id)}>
                <Icon size={16} />
                {item.label}
              </button>
            );
          })}
          <button type="button" className={view === "certificate" ? "on" : ""} onClick={() => setView("certificate")}>
            <GraduationCap size={16} />
            Certificate
          </button>
        </nav>
        <p className="side-note">A course you work through. Not a pasted answer.</p>
      </aside>
      <div className="main">
        <div className="top">
          <button className="ghost" type="button" onClick={() => setView("library")}>
            My courses
          </button>
          <button className="solid" type="button" onClick={() => setView("home")}>
            New course
          </button>
        </div>
        <main className={view === "home" ? "page wide" : "page"}>
          {view === "home" ? (
            <>
              <h1 className="hero-title">
                Deep learning,
                <br />
                for <em>any subject.</em>
              </h1>
              <p className="lede">
                Type a question or a whole topic. OnlyBrains builds the course, then makes you answer before it explains.
              </p>
              <form
                className="composer"
                onSubmit={(e) => {
                  e.preventDefault();
                  generate();
                }}
              >
                <input
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="What do you want to learn?"
                  aria-label="What do you want to learn?"
                />
                <div className="composer-bar">
                  <div className="subjects">
                    {SUBJECTS.map((s) => (
                      <button key={s} className="chip" type="button" onClick={() => generate(s)}>
                        {s}
                      </button>
                    ))}
                  </div>
                  <button className="solid" type="submit">
                    Build the course
                  </button>
                </div>
              </form>

              <section className="band">
                <div className="band-head">
                  <h2>Start a course</h2>
                  <p>Same engine as the rest of OnlyBrains. Open one, or type your own above.</p>
                </div>
                <div className="catalog">
                  {CATALOG.map((item) => {
                    const sample = fallbackOutline(item.topic);
                    const grounded = sample.modules.find((m) => m.grounded)?.grounded;
                    return (
                      <button key={item.topic} className="course-card" type="button" onClick={() => generate(item.topic)}>
                        <p className="kicker">{sample.level} · {sample.hours}</p>
                        <h3>{sample.title}</h3>
                        <p className="small muted">{item.line}</p>
                        <p className="small ground">{grounded ? `Grounded in ${grounded.program}` : "Built from your topic"}</p>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="band">
                <div className="band-head">
                  <h2>How a lesson goes deep</h2>
                  <p>The answer comes last. That is the whole difference.</p>
                </div>
                <div className="trio">
                  <article className="panel">
                    <p className="kicker">01</p>
                    <h3>The question</h3>
                    <p className="small muted">One idea from the lesson, asked before any explanation.</p>
                  </article>
                  <article className="panel">
                    <p className="kicker">02</p>
                    <h3>Your answer</h3>
                    <p className="small muted">You pick. A wrong guess is still the point. It shows the miss.</p>
                  </article>
                  <article className="panel">
                    <p className="kicker">03</p>
                    <h3>Then the source</h3>
                    <p className="small muted">The explanation, and a proof card when the lesson is grounded in a real module.</p>
                  </article>
                </div>
              </section>

              <section className="band">
                <div className="band-head">
                  <h2>Still OnlyBrains</h2>
                  <p>The course is the front door. The rest stays on the course.</p>
                </div>
                <div className="trio">
                  <button className="panel linkish" type="button" onClick={() => setView("specialists")}>
                    <p className="kicker">Specialists</p>
                    <h3>Add a point of view</h3>
                    <p className="small muted">A field, not a person. Drop it into the course, or take it off.</p>
                  </button>
                  <button className="panel linkish" type="button" onClick={() => setView("goals")}>
                    <p className="kicker">Goals</p>
                    <h3>Five dated steps</h3>
                    <p className="small muted">Name what you are aiming at. Get a short plan, not a speech.</p>
                  </button>
                  <button className="panel linkish" type="button" onClick={() => setView("library")}>
                    <p className="kicker">My courses</p>
                    <h3>Saved on this browser</h3>
                    <p className="small muted">Open one again. The outline, the proof card, and the lessons stay.</p>
                  </button>
                </div>
              </section>
            </>
          ) : null}

          {view === "course" && outline ? (
            <article className="panel">
              <p className="kicker">{outline.level} · {outline.hours}</p>
              <h2 className="section-title">{outline.title}</h2>
              <p className="muted">{outline.hook}</p>
              <div className="row" style={{ marginTop: 16 }}>
                <button className="chip" type="button" onClick={() => shape("shorter")}>Shorter lessons</button>
                <button className="chip" type="button" onClick={() => shape("basics")}>I know the basics</button>
                <button className="chip" type="button" onClick={() => shape("advanced")}>More advanced</button>
                <button className="solid" type="button" onClick={() => startStudy()}>
                  <Sparkles size={14} style={{ verticalAlign: "-2px", marginRight: 6 }} />
                  Start studying
                </button>
              </div>
              <div className="modules">
                {outline.modules.map((mod) => (
                  <section className="module" key={mod.title}>
                    <strong>{mod.title}</strong>
                    <span className="small muted"> · {mod.minutes} min</span>
                    {mod.grounded ? (
                      <p className="small muted" style={{ margin: "4px 0 0" }}>
                        Grounded in {mod.grounded.program} · {mod.grounded.module}
                      </p>
                    ) : null}
                    <ol>
                      {mod.lessons.map((lessonTitle) => (
                        <li key={lessonTitle}>{lessonTitle}</li>
                      ))}
                    </ol>
                  </section>
                ))}
              </div>
              <p className="small muted">
                Proof {outline.proofId}.{" "}
                <button
                  className="chip"
                  type="button"
                  onClick={() => {
                    setProof(readProof(outline.proofId) ?? buildProof(activeTopic, outline));
                    setView("proof");
                  }}
                >
                  Open the card
                </button>
              </p>
            </article>
          ) : null}
          {view === "course" && !outline ? <Empty onHome={() => setView("home")} /> : null}

          {view === "library" ? (
            <>
              <h2 className="section-title">My courses</h2>
              <p className="muted">Saved in this browser. Open one to study it again.</p>
              <div className="grid" style={{ marginTop: 18 }}>
                {saved.length === 0 ? <p className="muted">No courses yet.</p> : null}
                {saved.map((row) => (
                  <button
                    className="card"
                    type="button"
                    key={row.at + row.topic}
                    onClick={() => openOutline(row.topic, row.outline)}
                  >
                    <p className="kicker">{row.outline.level}</p>
                    <h3>{row.outline.title}</h3>
                    <p className="small muted">{row.topic}</p>
                  </button>
                ))}
              </div>
            </>
          ) : null}

          {view === "study" && lesson && playable ? (
            <article className="panel">
              <p className="kicker">
                Lesson {index + 1} of {lessons.length} · {lesson.minutes} min · {lesson.sourceStatus}
              </p>
              <h2 className="section-title">{lesson.title}</h2>
              <p>{lesson.hook}</p>
              <p>
                <strong>{lesson.challengePrompt}</strong>
              </p>
              <div className="options">
                {lesson.options.map((option) => {
                  const show = picked !== null;
                  const cls = show && option.correct ? "option good" : show && picked === option.id ? "option bad" : "option";
                  return (
                    <button key={option.id} className={cls} type="button" onClick={() => answer(option.id)}>
                      {option.text}
                    </button>
                  );
                })}
              </div>
              {picked ? <p className="small">{lesson.reframe}</p> : <p className="small muted">{lesson.challengeHint}</p>}
              <div className="row" style={{ marginTop: 16 }}>
                <button className="ghost" type="button" disabled={index === 0} onClick={() => { setIndex((n) => n - 1); setPicked(null); }}>
                  Back
                </button>
                {index < lessons.length - 1 ? (
                  <button className="solid" type="button" disabled={!picked} onClick={() => { setIndex((n) => n + 1); setPicked(null); }}>
                    Next lesson
                  </button>
                ) : (
                  <button className="solid" type="button" disabled={!finished} onClick={() => setView("certificate")}>
                    Get the certificate
                  </button>
                )}
              </div>
            </article>
          ) : null}
          {view === "study" && !lesson ? (
            <Empty onHome={() => (outline ? startStudy() : setView("home"))} label={outline ? "Start this course" : "Build a course"} />
          ) : null}

          {view === "specialists" ? (
            <>
              <h2 className="section-title">Add a specialist</h2>
              <p className="muted">Pick a point of view. It is added to the course you are building. It is not a person.</p>
              <div className="grid" style={{ marginTop: 18 }}>
                {allBrains().map((brain) => (
                  <button
                    key={brain.id}
                    className={outline?.borrowedBrainId === brain.id ? "card on" : "card"}
                    type="button"
                    onClick={() => addSpecialist(brain)}
                  >
                    <p className="kicker">{brain.domain} · {brain.kind}</p>
                    <h3>{brain.name}</h3>
                    <p className="small muted">{brain.lens}</p>
                  </button>
                ))}
              </div>
            </>
          ) : null}

          {view === "goals" ? (
            <article className="panel">
              <p className="kicker">A plain plan</p>
              <h2 className="section-title">What are you aiming at?</h2>
              <form
                className="stack"
                style={{ marginTop: 16 }}
                onSubmit={(e) => {
                  e.preventDefault();
                  setPlan(simulateGoal(goal, DEFAULT_VITALS));
                }}
              >
                <textarea value={goal} onChange={(e) => setGoal(e.target.value)} aria-label="Your goal" />
                <div>
                  <button className="solid" type="submit">Make the plan</button>
                </div>
              </form>
              {plan ? (
                <>
                  <p style={{ marginTop: 18 }}>
                    <strong>{plan.personality.label}.</strong> Five steps, dated.
                  </p>
                  <ol className="milestones">
                    {plan.milestones.map((m) => (
                      <li key={m.id}>
                        <span className="small muted">{m.date}</span>
                        <span>
                          <strong>{m.title}</strong>
                          <span className="small muted"> {m.note}</span>
                        </span>
                      </li>
                    ))}
                  </ol>
                </>
              ) : null}
            </article>
          ) : null}

          {view === "certificate" ? (
            <article className="cert">
              <p className="kicker">OnlyBrains</p>
              <h2>{finished && playable ? playable.title : "Finish the course first"}</h2>
              <p className="muted">
                {finished && playable
                  ? `This certifies that the lessons in ${playable.title} were answered, not only opened.`
                  : "Answer every lesson. The certificate appears here."}
              </p>
              <label className="small muted" htmlFor="learner">Name on the certificate</label>
              <input id="learner" className="field" style={{ maxWidth: 280, margin: "8px auto 0" }} value={learner} onChange={(e) => setLearner(e.target.value)} />
              <p style={{ marginTop: 18 }}>{learner || "Learner"}</p>
            </article>
          ) : null}

          {view === "proof" && proof ? (
            <article className="panel">
              <p className="kicker">{proof.id}</p>
              <h2 className="section-title">{proof.title}</h2>
              <p className="muted">{proof.method}</p>
              <p>
                {proof.grounded} of {proof.total} modules match a real OnlyBrains program: {proof.program}.
              </p>
              <ul>
                {proof.modules.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
              <p className="small muted">{proof.challenge}</p>
            </article>
          ) : null}
          {view === "proof" && !proof ? <Empty onHome={() => setView("home")} /> : null}
        </main>
      </div>
    </div>
  );
}

function Empty({ onHome, label = "Build a course" }: { onHome: () => void; label?: string }) {
  return (
    <div className="panel">
      <h2 className="section-title">Nothing here yet.</h2>
      <p className="muted">Start with a subject. This page fills in from that course.</p>
      <button className="solid" type="button" onClick={onHome}>
        {label}
      </button>
    </div>
  );
}
