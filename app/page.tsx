"use client";
import { useState, useEffect, useRef } from "react";
import {
  LayoutDashboard,
  ChartNoAxesCombined,
  BookOpen,
  FlaskConical,
  GraduationCap,
  BriefcaseBusiness,
  Users,
  Map,
  MessageCircle,
  Menu,
  X,
  Landmark,
  RotateCcw,
  ChevronDown,
  Play,
  ArrowRight,
  RefreshCw,
  Database,
  CheckCircle2,
  Info,
  Building2,
  Sparkles,
} from "lucide-react";
import {
  type Store,
  type Student,
  type Job,
  institution,
  exampleJob,
  seed,
} from "@/lib/data";
import {
  active,
  overview,
  readiness,
  alignment,
  coursesFor,
  pct,
} from "@/lib/engine";
import { load, save, connect, storageKey } from "@/lib/storage";
import {
  AppContext,
  type View,
  type Guide,
  type Source,
  Button,
  Modal,
  Tag,
} from "@/components/shared";
import { Dashboard } from "@/components/dashboard";
import { Curriculum, Simulator } from "@/components/academic";
import { StudentSpace } from "@/components/student";
import { EmployerSpace } from "@/components/employer";
import { Outcomes, Market } from "@/components/reports";
const nav = [
  [
    ["Overview", LayoutDashboard],
    ["Market intelligence", ChartNoAxesCombined],
    ["Curriculum", BookOpen],
    ["Impact simulator", FlaskConical],
    ["Graduate outcomes", GraduationCap],
  ],
  [
    ["My progress", LayoutDashboard],
    ["Job matches", BriefcaseBusiness],
    ["Learning roadmap", Map],
    ["Career coach", MessageCircle],
  ],
  [
    ["Job postings", BriefcaseBusiness],
    ["Candidate matches", Users],
  ],
] as const;
const areas = ["Institution", "Student", "Employer"],
  icons = [Landmark, GraduationCap, Building2];
export default function Home() {
  const [store, set] = useState<Store>(),
    [view, page] = useState<View>("Overview"),
    [sid, pick] = useState("s0"),
    [drawer, open] = useState(false),
    [modal, show] = useState(""),
    [notice, tell] = useState(""),
    [impact, link] = useState(false),
    [ai, status] = useState("Checking AI"),
    [db, storage] = useState("Local storage"),
    [filter, change] = useState({ p: "", role: "", days: 0 }),
    [suggestion, suggest] = useState(""),
    [job, editing] = useState<Job>(),
    [guide, tour] = useState<Guide>(),
    [serial, bump] = useState(0);
  const cloud = useRef<Awaited<ReturnType<typeof connect>>>(undefined),
    latest = useRef<Store>(undefined);
  useEffect(() => {
    let alive = true;
    async function init() {
      const { data, notice } = load();
      latest.current = data;
      set(data);
      if (notice) tell(notice);
      if (!save(data)) storage("Session only");
      fetch("/api/status")
        .then((r) => r.json())
        .then((r) =>
          status(r.configured ? "Groq configured" : "Local analysis"),
        )
        .catch(() => status("Local analysis"));
      try {
        const remote = await connect((value) => {
          if (alive) {
            latest.current = value;
            save(value);
            set(value);
          }
        });
        if (!alive) {
          remote?.close();
          return;
        }
        if (remote) {
          cloud.current = remote;
          if (remote.data && latest.current === data) {
            latest.current = remote.data;
            set(remote.data);
            save(remote.data);
          } else await remote.write(latest.current ?? data);
          storage("Supabase");
        }
      } catch {
        storage("Local storage");
        tell("Cloud sync unavailable. Continuing with local storage.");
      }
    }
    void init();
    const sync = (e: StorageEvent) => {
      if (e.key === storageKey) {
        const v = load().data;
        set(v);
        latest.current = v;
      }
    };
    window.addEventListener("storage", sync);
    return () => {
      alive = false;
      cloud.current?.close();
      window.removeEventListener("storage", sync);
    };
  }, []);
  useEffect(() => {
    if (notice) {
      const timer = setTimeout(
        () => {
          tell("");
          link(false);
        },
        impact ? 9000 : 4200,
      );
      return () => clearTimeout(timer);
    }
  }, [notice, impact]);
  if (!store)
    return (
      <div className="skeleton" aria-label="Loading workspace">
        <i />
        <i />
        <i />
      </div>
    );
  const data = store,
    student = data.students.find((x) => x.id === sid) ?? data.students[0];
  const area =
      view === "Edit posting"
        ? 2
        : nav.findIndex((group) => group.some(([key]) => key === view)),
    Icon = icons[area];
  const { p, role, days } = filter;
  function notify(s: string) {
    tell(s);
    link(false);
  }
  function update(patch: Partial<Store>, note = "", impact = false) {
    const next = { ...(latest.current ?? data), ...patch };
    latest.current = next;
    set(next);
    if (note) {
      tell(note);
      link(impact);
    }
    if (!save(next)) {
      storage("Session only");
      notify("Storage full. Changes are in memory only.");
    }
    cloud.current?.write(next).catch(() => {
      storage("Local storage");
      cloud.current?.close();
      cloud.current = undefined;
      notify("Cloud sync failed. Saved on this browser.");
    });
  }
  function editStudent(patch: Partial<Student>, note?: string) {
    update(
      {
        students: data.students.map((s) =>
          s.id === student.id ? { ...s, ...patch } : s,
        ),
      },
      note,
    );
  }
  function go(v: View) {
    page(v);
    open(false);
    show("");
    window.scrollTo(0, 0);
    bump((i) => i + 1);
  }
  function scope(p: string, role = "", days = 0) {
    change({ p, role, days });
  }
  function simulateSkill(p: string, r = "", skill = "", d = 0) {
    scope(p || "cse", r, d);
    suggest(skill);
    go("Impact simulator");
  }
  function editJob(j?: Job) {
    editing(j);
    go("Edit posting");
  }
  async function advise(input: unknown) {
    try {
      const r = await fetch("/api/advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
        signal: AbortSignal.timeout(21000),
      });
      if (!r.ok) throw Error();
      const result = await r.json();
      status("Groq online");
      return { ...result, source: "Groq AI" as Source };
    } catch {
      status("Local analysis");
      return { source: "Local analysis" as Source };
    }
  }
  function reset(start = false) {
    const fresh = seed();
    update(fresh, "Demo restored");
    pick("s0");
    scope("");
    tour(undefined);
    go("Overview");
    if (start) begin(fresh);
  }
  function begin(s: Store) {
    if (
      s.jobs.some((j) => j.id === "guided-frontend") ||
      s.courses
        .find((c) => c.id === "CSE201")
        ?.coveredSkills.some((l) => l.skillId === "TypeScript" && l.level >= 4)
    ) {
      show("restart");
      return;
    }
    scope("cse");
    pick("s0");
    editForGuide(s);
    tour({
      step: 1,
      old: overview(s, "cse").report.value,
      student: readiness(
        { ...s.students[0], targetRole: "Frontend Developer" },
        active(s),
      ).value,
      count: active(s, "cse").filter((j) =>
        j.requirements.some((r) => r.skillId === "TypeScript"),
      ).length,
    });
    go("Overview");
  }
  function editForGuide(s: Store) {
    if (s.students[0].targetRole !== "Frontend Developer")
      update({
        students: s.students.map((x, i) =>
          i ? x : { ...x, targetRole: "Frontend Developer" },
        ),
      });
  }
  function advance(step: number, after?: number | null) {
    if (!guide) return;
    tour({ ...guide, step, after: after === undefined ? guide.after : after });
    if (step === 2) editJob(exampleJob());
    if (step === 4 || step === 8) {
      scope("cse");
      go("Overview");
    }
    if (step === 5) {
      pick("s0");
      go("My progress");
    }
    if (step === 6) go("Learning roadmap");
    if (step === 7) simulateSkill("cse", "", "TypeScript");
    if (step === 9) {
      tour(undefined);
      notify("Walkthrough complete. Your changes are saved.");
    }
  }
  function navigate(v: View) {
    tour(undefined);
    if (v === "Overview") scope("");
    if (v === "Curriculum") scope(p || "cse");
    if (v === "Impact simulator") {
      simulateSkill(p);
      return;
    }
    go(v);
  }
  const step = guide?.step ?? 0;
  const live = guide
    ? alignment(coursesFor(data, "cse"), active(data, "cse"))
    : null;
  const labels = [
    "",
    "Start with the curriculum",
    "Review employer requirements",
    "Publish the job",
    "See how demand changed",
    "Meet Ayesha Rahman",
    "Build a four-week roadmap",
    "Test a course change",
    "Review the impact",
  ];
  const summary = guide
    ? [
        "",
        "CSE alignment is " +
          pct(guide.old) +
          ". Follow one job through all three workspaces.",
        "Bengal Stack needs TypeScript, React and automated testing. Publish below to recalculate the scores.",
        "",
        "TypeScript demand rose from " +
          guide.count +
          " to " +
          (live?.details.find((x) => x.skillId === "TypeScript")?.count ?? 0) +
          " CSE jobs. Alignment moved from " +
          pct(guide.old) +
          " to " +
          pct(live?.value ?? null) +
          ".",
        "Frontend readiness moved from " +
          pct(guide.student) +
          " to " +
          pct(readiness(student, active(data)).value) +
          ". Course edits won’t change this score.",
        "Generate a plan from Ayesha’s updated gaps, then try a curriculum change.",
        "Compare the projection below and apply the change to the course.",
        "CSE alignment moved from " +
          pct(guide.after ?? null) +
          " to " +
          pct(live?.value ?? null) +
          ". Ayesha still needs to practice.",
      ][step]
    : "";
  const next = [
    "",
    "Open employer",
    "",
    "",
    "View Ayesha",
    "Open roadmap",
    "Open simulator",
    "",
    "Finish",
  ];
  return (
    <AppContext.Provider
      value={{
        data,
        update,
        notify,
        go,
        view,
        student,
        selectStudent: pick,
        editStudent,
        p,
        role,
        days,
        scope,
        simulateSkill,
        suggestion,
        job,
        editJob,
        guide,
        advance,
        advise,
        ai,
      }}
    >
      {drawer && (
        <button
          className="scrim"
          aria-label="Close menu"
          onClick={() => open(false)}
        />
      )}
      <aside
        className={drawer ? "shown" : ""}
        onKeyDown={(e) => {
          if (e.key === "Escape") open(false);
        }}
      >
        <div className="brand">
          <svg viewBox="0 0 40 40" width="35" aria-hidden>
            <rect width="40" height="40" rx="11" fill="#4F46E5" />
            <path d="m7 15 13-7 13 7-13 7z" fill="white" />
            <path
              d="m8 20 12 6.5L32 20M8 26l12 6.5L32 26"
              stroke="white"
              strokeWidth="2.7"
              fill="none"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </svg>
          SkillSync <span>AI</span>
          <Button
            kind="icon mobile"
            title="Close navigation"
            onClick={() => open(false)}
          >
            <X />
          </Button>
        </div>
        <nav>
          <div className="eyebrow">{areas[area]} workspace</div>
          {nav[area].map(([v, I]) => (
            <button
              key={v}
              className={
                v === view || (view === "Edit posting" && v === "Job postings")
                  ? "active"
                  : ""
              }
              onClick={() => navigate(v)}
            >
              <I size={19} />
              {v}
              {v === "Impact simulator" && <span className="mini">NEW</span>}
            </button>
          ))}
        </nav>
        <div className="push" />
        <div className="tourcard">
          <div className="row">
            <span className="play">
              <Play size={14} fill="currentColor" />
            </span>
            <b>Guided demo</b>
          </div>
          <p>Follow a job posting from hiring needs to course changes.</p>
          <Button kind="primary" onClick={() => begin(data)}>
            See the impact <ArrowRight />
          </Button>
        </div>
        <div className="sidefoot">
          <button onClick={() => show("about")}>
            <Info />
            Data & connections
          </button>
          <button onClick={() => show("reset")}>
            <RotateCcw />
            Reset demo
          </button>
        </div>
      </aside>
      <main>
        <header>
          <div className="row">
            <Button
              kind="mobile icon"
              onClick={() => open(true)}
              title="Open navigation"
            >
              <Menu />
            </Button>
            <span className="uni">
              <Landmark />
            </span>
            <div className="university">
              <b>{institution.name}</b>
              <small>{institution.location}</small>
            </div>
            <b className="shortbrand">
              SkillSync <span>AI</span>
            </b>
          </div>
          <div className="row righthead">
            <button className="status" onClick={() => show("about")}>
              <i className={db === "Session only" ? "warn" : ""} />
              {db}
            </button>
            <span className="vline" />
            <label className="switch">
              <Icon />
              <span>
                <small>Demo navigation</small>
                <b>{areas[area]}</b>
              </span>
              <ChevronDown size={15} />
              <select
                aria-label="Demo navigation"
                value={area}
                onChange={(e) => navigate(nav[+e.target.value][0][0])}
              >
                {areas.map((a, i) => (
                  <option value={i} key={a}>
                    {a}
                  </option>
                ))}
              </select>
            </label>
            <span className="avatar">
              {area === 1
                ? student.name
                    .split(" ")
                    .map((x) => x[0])
                    .join("")
                    .slice(0, 2)
                : area === 2
                  ? "BS"
                  : "MU"}
            </span>
          </div>
        </header>
        <div className="content">
          {guide && (
            <div className="guide between noprint">
              <div>
                <b>
                  Step {step === 2 ? "2–3" : step} of 8 · {labels[step]}
                </b>
                <p>{summary}</p>
              </div>
              <div className="row">
                {next[step] &&
                  (step !== 6 ||
                    data.roadmaps.some(
                      (m) =>
                        m.studentId === "s0" &&
                        m.targetRole === student.targetRole,
                    )) && (
                    <Button kind="primary" onClick={() => advance(step + 1)}>
                      {next[step]} <ArrowRight />
                    </Button>
                  )}
                <Button
                  kind="icon"
                  title="Exit walkthrough"
                  onClick={() => tour(undefined)}
                >
                  <X />
                </Button>
              </div>
            </div>
          )}
          <div key={serial} className="stack">
            {view === "Overview" ? (
              <Dashboard />
            ) : view === "Market intelligence" ? (
              <Market />
            ) : view === "Graduate outcomes" ? (
              <Outcomes />
            ) : view === "Curriculum" ? (
              <Curriculum />
            ) : view === "Impact simulator" ? (
              <Simulator />
            ) : area === 1 ? (
              <StudentSpace key={student.id} />
            ) : (
              <EmployerSpace />
            )}
          </div>
          <footer>
            <span>SkillSync AI · Fictional university demo</span>
            <button onClick={() => show("about")}>
              <Database size={14} /> {db} · {ai}
            </button>
          </footer>
        </div>
      </main>
      {notice && (
        <div className="toast" role="status">
          <CheckCircle2 />
          {notice}
          {impact && (
            <Button
              kind="link"
              onClick={() => {
                scope("cse");
                go("Overview");
                notify("");
              }}
            >
              See the impact
            </Button>
          )}
          <Button title="Dismiss" kind="icon" onClick={() => notify("")}>
            <X />
          </Button>
        </div>
      )}
      {modal && (
        <Modal
          title={modal === "about" ? "Data & connections" : "Reset demo?"}
          close={() => show("")}
        >
          {modal === "about" ? (
            <div className="stack">
              <div>
                <Tag tone="indigo">Synthetic data</Tag>
                <p>
                  Meridian University of Technology, students, jobs and graduate
                  records are fictional. This public demo is for sample data
                  only. Remotive listings are separate from scoring.
                </p>
              </div>
              <div>
                <b>{db}</b>
                <p>
                  {db === "Supabase"
                    ? "Anonymous account with private row-level access and local backup."
                    : db === "Session only"
                      ? "Browser storage is unavailable. Refreshing may lose changes."
                      : "Changes stay in this browser. Refresh to reload saved records."}
                </p>
              </div>
              <div>
                <b>
                  <Sparkles size={16} /> {ai}
                </b>
                <p>
                  AI requests send a skill summary and your question or job
                  description to Groq. Keep personal and confidential details
                  out. Local analysis takes over if a request fails. Scores
                  always use the same formulas.
                </p>
              </div>
              <Button onClick={() => window.location.reload()}>
                <RefreshCw />
                Refresh workspace
              </Button>
            </div>
          ) : (
            <>
              <p>
                This restores the sample records and removes your edits, saved
                jobs and roadmap progress in this demo.{" "}
                {modal === "restart" ? "The walkthrough will start again." : ""}
              </p>
              <div className="actions">
                <Button onClick={() => show("")}>Cancel</Button>
                <Button
                  kind="danger"
                  onClick={() => reset(modal === "restart")}
                >
                  Reset demo
                </Button>
              </div>
            </>
          )}
        </Modal>
      )}
    </AppContext.Provider>
  );
}
