"use client";
import { useState } from "react";
import {
  Pencil,
  Bookmark,
  Sparkles,
  ArrowRight,
  Clock,
  Send,
  RotateCcw,
  Trash2,
} from "lucide-react";
import {
  type Job,
  type Plan,
  type Roadmap,
  employer,
  program,
  levels,
} from "@/lib/data";
import {
  active,
  fit,
  readiness,
  pct,
  localPlan,
  localAdvice,
  coursesFor,
  context,
} from "@/lib/engine";
import {
  Button,
  Card,
  Heading,
  Select,
  Next,
  Tag,
  Empty,
  useApp,
  Roles,
  Modal,
  MappingEditor,
  Requirements,
  Ring,
  Meter,
  salary,
  dated,
} from "./shared";
function useProfile() {
  const { data, student } = useApp(),
    role = student.targetRole,
    jobs = active(data, "", role),
    r = readiness(student, jobs);
  const plan = data.roadmaps.find(
    (x) => x.studentId === student.id && x.targetRole === role,
  );
  return {
    r,
    role,
    plan,
    facts: context(r, role, jobs, coursesFor(data, student.programId)),
  };
}
export function StudentSpace() {
  const { data, student: s, selectStudent, editStudent, view, go } = useApp(),
    { role, r, plan } = useProfile();
  const [editor, show] = useState(false),
    [details, detail] = useState(false);
  return (
    <>
      <Heading
        title={view === "My progress" ? s.name : view}
        sub={program(s.programId).name + " · Class of " + s.graduationYear}
      >
        <Button kind="primary" onClick={() => show(true)}>
          <Pencil />
          Edit skills
        </Button>
      </Heading>
      <div className="row filters">
        <Select
          show
          label="Student profile"
          value={s.id}
          options={data.students.map((x) => [x.id, x.name])}
          onChange={selectStudent}
        />
        <Roles
          show
          all={false}
          value={role}
          onChange={(targetRole) =>
            editStudent({ targetRole }, "Target updated")
          }
        />
      </div>
      {view === "My progress" ? (
        <>
          <div className="split equal">
            <Card
              title="Career readiness"
              extra={<Next onClick={() => detail(true)}>Score details</Next>}
            >
              <div className="row profile">
                <Ring n={r.value} />
                <div>
                  <b>{role}</b>
                  <p>Weighted across {r.jobs} active postings for this role.</p>
                  <div className="row tags">
                    <Tag tone="green">{r.matched.length} matched</Tag>
                    <Tag tone="amber">{r.partial.length} partial</Tag>
                    <Tag tone="red">{r.missing.length} missing</Tag>
                  </div>
                </div>
              </div>
              <h3>Priority gaps</h3>
              {!r.gaps.length && (
                <Empty>
                  {r.jobs
                    ? "All current requirements met."
                    : "Choose a role with active postings."}
                </Empty>
              )}
              {r.gaps.slice(0, 5).map((d) => (
                <div className="between entry" key={d.skillId}>
                  <div>
                    <b>{d.skillId}</b>
                    <small>
                      {d.level ? "Current level " + d.level : "Missing"} ·
                      Target {d.required}
                    </small>
                  </div>
                  {d.mandatory && <Tag tone="red">Mandatory</Tag>}
                </div>
              ))}
            </Card>
            <Card title="Your skills" sub="Self-assessed proficiency · 0 to 5">
              {s.skills.map((l) => (
                <div className="skillrow" key={l.skillId}>
                  <div className="between">
                    <b>{l.skillId}</b>
                    <span>
                      {levels[l.level]} · {l.level}/5
                    </span>
                  </div>
                  <Meter n={l.level * 20} tone="teal" />
                </div>
              ))}
              {!s.skills.length && (
                <Empty>Add your first skill to get started.</Empty>
              )}
            </Card>
          </div>
          <div className="insight between">
            <div>
              <h3>Personalized learning roadmap</h3>
              <p>
                {plan
                  ? plan.completedItems.length + " of 4 milestones complete."
                  : localAdvice(r, role)}
              </p>
            </div>
            <div className="row">
              <Button onClick={() => go("Career coach")}>
                <Sparkles />
                AI career coach
              </Button>
              <Button kind="primary" onClick={() => go("Learning roadmap")}>
                View roadmap <ArrowRight />
              </Button>
            </div>
          </div>
          <Matches small />
        </>
      ) : view === "Job matches" ? (
        <Matches />
      ) : view === "Learning roadmap" ? (
        <Journey key={role} />
      ) : (
        <Coach key={role} />
      )}
      {editor && (
        <MappingEditor
          student
          initial={s.skills}
          close={() => show(false)}
          onSave={(skills) => editStudent({ skills }, "Proficiency updated")}
        />
      )}
      {details && (
        <Modal close={() => detail(false)} title={role + " · " + pct(r.value)}>
          <Requirements r={r} />
        </Modal>
      )}
    </>
  );
}
function Matches({ small = false }: { small?: boolean }) {
  const { data, student, editStudent, go } = useApp();
  const [detail, show] = useState<Job>(),
    [filter, select] = useState("All jobs"),
    [analyze, toggle] = useState(false);
  const jobs = active(data)
    .filter(
      (j) =>
        small ||
        filter === "All jobs" ||
        (filter === "Saved"
          ? student.savedJobs.includes(j.id)
          : j.title === student.targetRole),
    )
    .map((j) => ({ j, r: fit(student, j) }))
    .sort((a, b) => (b.r.value || 0) - (a.r.value || 0));
  function save(j: Job) {
    const saved = student.savedJobs.includes(j.id);
    editStudent(
      {
        savedJobs: saved
          ? student.savedJobs.filter((id) => id !== j.id)
          : [...student.savedJobs, j.id],
      },
      saved ? "Removed from saved jobs" : "Job saved",
    );
  }
  const saveButton = (j: Job) => (
    <Button onClick={() => save(j)}>
      <Bookmark
        fill={student.savedJobs.includes(j.id) ? "currentColor" : "none"}
      />
      {student.savedJobs.includes(j.id) ? "Saved" : "Save job"}
    </Button>
  );
  const r = detail ? fit(student, detail) : undefined;
  return (
    <>
      <div className="between">
        <h2>{small ? "Best matching jobs" : "Active opportunities"}</h2>
        {small ? (
          <Next onClick={() => go("Job matches")}>View all jobs</Next>
        ) : (
          <Select
            label="Filter matches"
            options={["All jobs", "Target career", "Saved"]}
            value={filter}
            onChange={select}
          />
        )}
      </div>
      <div className="jobgrid">
        {jobs.slice(0, small ? 3 : undefined).map(({ j, r }) => (
          <Card key={j.id} cls="jobcard">
            <div className="between">
              <Tag tone="green">{pct(r.value)} match</Tag>
              <span className="muted small">{j.employmentType}</span>
            </div>
            <button
              className="jobtitle"
              onClick={() => {
                show(j);
                toggle(false);
              }}
            >
              {j.title}
            </button>
            <p>
              {employer(j.employerId).organizationName} · {j.location}
            </p>
            <b>{salary(j)}</b>
            <p>
              Matched · {r.matched.map((x) => x.skillId).join(", ") || "None"}
            </p>
            <p>
              Missing · {r.missing.map((x) => x.skillId).join(", ") || "None"}
            </p>
            <p>
              Partial · {r.partial.map((x) => x.skillId).join(", ") || "None"}
            </p>
            <div className="row">
              {saveButton(j)}
              <Button
                kind="soft"
                onClick={() => {
                  show(j);
                  toggle(true);
                }}
              >
                Analyze fit
              </Button>
            </div>
          </Card>
        ))}
      </div>
      {!jobs.length && (
        <Empty>No active matches here. Try another filter.</Empty>
      )}
      {detail && r && (
        <Modal title={detail.title} close={() => show(undefined)}>
          <b>
            {employer(detail.employerId).organizationName} · {detail.location}
          </b>
          <p>
            {salary(detail)} · {detail.employmentType} ·{" "}
            {dated(detail.postedAt)}
          </p>
          <p>{detail.description}</p>
          <div className="row tags">
            {saveButton(detail)}
            <Button kind="soft" onClick={() => toggle(!analyze)}>
              {analyze ? "Hide analysis" : "Analyze fit"}
            </Button>
          </div>
          {analyze ? (
            <>
              <h3>{pct(r.value)} match · this job only</h3>
              <div className="callout">{localAdvice(r, detail.title)}</div>
              <Requirements r={r} />
            </>
          ) : (
            <div className="row tags">
              {detail.requirements.map((x) => (
                <Tag key={x.skillId}>
                  {x.skillId} · {x.requiredLevel}/5
                </Tag>
              ))}
            </div>
          )}
        </Modal>
      )}
    </>
  );
}
function useGenerator() {
  const { data, student, update, advise } = useApp(),
    { role, r, facts, plan } = useProfile();
  const [busy, wait] = useState(false);
  function storePlan(
    milestones: Plan,
    source: string,
    completedItems: string[] = [],
  ) {
    const id = student.id + "-" + role;
    const item: Roadmap = {
      id,
      studentId: student.id,
      targetRole: role,
      source,
      milestones,
      createdAt: new Date().toISOString(),
      completedItems,
    };
    const roadmaps = [item, ...data.roadmaps.filter((m) => m.id !== id)];
    update({
      roadmaps,
      students: data.students.map((s) =>
        s.id === student.id
          ? {
              ...s,
              completedTasks: roadmaps
                .filter((m) => m.studentId === s.id)
                .flatMap((m) => m.completedItems),
            }
          : s,
      ),
    });
  }
  async function generate() {
    wait(true);
    const response = await advise({ task: "plan", facts });
    const milestones = response.plan ?? localPlan(role, r);
    storePlan(milestones, response.source);
    wait(false);
    return { milestones, source: response.source };
  }
  return { generate, busy, plan, storePlan };
}
function Journey() {
  const { student, guide, advance } = useApp(),
    { r, role } = useProfile(),
    { plan, generate, busy, storePlan } = useGenerator();
  const [confirm, ask] = useState(false);
  if (!r.jobs)
    return <Empty>Choose a career with active postings to build a plan.</Empty>;
  const milestones = plan?.milestones || localPlan(role, r),
    done = plan?.completedItems || [];
  const source = plan?.source || "Local analysis";
  return (
    <>
      <Card
        title={milestones.title}
        sub={milestones.summary}
        extra={
          <Button
            kind="primary"
            disabled={busy}
            onClick={() => (done.length ? ask(true) : generate())}
          >
            <Sparkles />
            {busy
              ? "Generating…"
              : plan
                ? "Regenerate roadmap"
                : "Generate roadmap"}
          </Button>
        }
      >
        <div className="row tags">
          <Tag tone="indigo">{source}</Tag>
          <b>{done.length} of 4 complete</b>
          {plan && <span className="small">Saved {dated(plan.createdAt)}</span>}
        </div>
        <Meter n={done.length * 25} />
        <p>
          Targets are for practice. Checkboxes track tasks only. Update
          self-assessed skills separately.
        </p>
        {plan && guide?.step === 6 && (
          <Next onClick={() => advance(7)}>Try the curriculum simulator</Next>
        )}
      </Card>
      <div className="split equal">
        {milestones.weeks.map((w) => {
          const id = student.id + "-" + role + "-" + w.number,
            checked = done.includes(id),
            skill = w.skills[0],
            target = r.details.find((g) => g.skillId === skill)?.required ?? 3;
          return (
            <Card
              key={id}
              title={"Week " + w.number + " · " + w.focus}
              extra={
                <Tag>
                  <Clock size={13} />
                  {w.hours}h
                </Tag>
              }
            >
              <p>{w.objectives.join(" ")}</p>
              <div className="entry">
                <b>Practice</b>
                <p>{w.exercises.join(" ")}</p>
              </div>
              <div className="entry">
                <b>Portfolio project</b>
                <p>{w.project}</p>
              </div>
              <div className="row tags">
                {w.skills.map((k) => (
                  <Tag key={k}>{k}</Tag>
                ))}
                <span className="small">
                  Target · {skill} {target}/5
                </span>
              </div>
              <label className="check">
                <input
                  type="checkbox"
                  disabled={busy}
                  checked={checked}
                  onChange={() =>
                    storePlan(
                      milestones,
                      source,
                      checked ? done.filter((x) => x !== id) : [...done, id],
                    )
                  }
                />
                {checked ? "Completed" : "Mark week complete"}
              </label>
            </Card>
          );
        })}
      </div>
      {confirm && (
        <Modal title="Regenerate roadmap?" close={() => ask(false)}>
          <p>
            This replaces the plan and clears completed tasks for this career.
          </p>
          <div className="actions">
            <Button onClick={() => ask(false)}>Cancel</Button>
            <Button
              kind="primary"
              onClick={() => {
                ask(false);
                void generate();
              }}
            >
              Regenerate
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
function Coach() {
  const { student, advise, go, ai } = useApp(),
    { r, facts, role } = useProfile(),
    { generate } = useGenerator();
  const [chat, set] = useState<
      { q: string; a: string; source: string; plan: boolean }[]
    >([]),
    [q, input] = useState(""),
    [loading, wait] = useState("");
  async function send(text: string) {
    if (!text.trim() || loading) return;
    input("");
    wait(text);
    const isPlan = /roadmap|four.week|4.week/i.test(text);
    if (isPlan) {
      const { milestones, source } = await generate();
      set([
        ...chat,
        {
          q: text,
          source,
          plan: true,
          a:
            milestones.summary +
            "\n" +
            milestones.weeks
              .map(
                (w) =>
                  "Week " + w.number + " · " + w.focus + " — " + w.exercises[0],
              )
              .join("\n"),
        },
      ]);
    } else {
      const { answer, source } = await advise({
        task: "chat",
        facts,
        question: text,
        history: chat.slice(-3).flatMap((x) => [x.q, x.a.slice(0, 1500)]),
      });
      set([
        ...chat,
        { q: text, a: answer || localAdvice(r, role), source, plan: false },
      ]);
    }
    wait("");
  }
  return (
    <>
      <Card
        title="AI career coach"
        sub={
          student.name +
          " · " +
          role +
          " · " +
          pct(r.value) +
          " readiness across " +
          r.jobs +
          " postings"
        }
        extra={<Tag tone="green">{ai}</Tag>}
      >
        <p>
          Priority skills ·{" "}
          {r.gaps
            .slice(0, 4)
            .map((g) => g.skillId)
            .join(", ") || "No scored gaps"}
        </p>
        <div className="messages" aria-live="polite">
          {!chat.length && (
            <div className="callout">
              <Sparkles /> Ask about a skill gap or a portfolio project. Use
              sample information only.
            </div>
          )}
          {chat.map((m, i) => (
            <div key={i}>
              <div className="bubble">{m.q}</div>
              <div className="reply">
                <b>{m.source}</b>
                <p>{m.a}</p>
                {m.plan && (
                  <Next onClick={() => go("Learning roadmap")}>
                    Open roadmap
                  </Next>
                )}
              </div>
            </div>
          ))}
          {loading && <div className="reply">Preparing your answer…</div>}
        </div>
        <div className="row tags">
          {[
            "What should I learn first?",
            "Create my four-week career roadmap.",
            "Suggest a portfolio project.",
          ].map((s) => (
            <Button
              key={s}
              kind="soft"
              disabled={!!loading || !r.jobs}
              onClick={() => send(s)}
            >
              {s}
            </Button>
          ))}
        </div>
        <form
          className="row send"
          onSubmit={(e) => {
            e.preventDefault();
            void send(q);
          }}
        >
          <input
            value={q}
            onChange={(e) => input(e.target.value)}
            aria-label="Career question"
            placeholder="Ask your career coach…"
            maxLength={700}
          />
          <Button
            kind="primary"
            type="submit"
            disabled={!!loading || !q.trim() || !r.jobs}
          >
            <Send />
            Send
          </Button>
        </form>
        {!!chat.length && (
          <div className="actions">
            <Button disabled={!!loading} onClick={() => send(chat.at(-1)!.q)}>
              <RotateCcw />
              Retry
            </Button>
            <Button disabled={!!loading} onClick={() => set([])}>
              <Trash2 />
              Clear chat
            </Button>
          </div>
        )}
        {!r.jobs && (
          <p>Select a target with active postings for personalized coaching.</p>
        )}
      </Card>
    </>
  );
}
