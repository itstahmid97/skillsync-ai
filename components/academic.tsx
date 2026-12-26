"use client";
import { useState } from "react";
import {
  BookOpen,
  Target,
  BriefcaseBusiness,
  AlertTriangle,
  FlaskConical,
  Pencil,
  Check,
  Download,
  Sparkles,
  RotateCcw,
  ArrowRight,
  Plus,
  Trash2,
  ArrowLeft,
} from "lucide-react";
import { program, type Course, type Level } from "@/lib/data";
import {
  active,
  coursesFor,
  alignment,
  pct,
  simulate,
  context,
  uniq,
  type Analysis,
} from "@/lib/engine";
import {
  Button,
  Card,
  Heading,
  Select,
  Metric,
  Next,
  Table,
  Tag,
  Empty,
  periods,
  printPage,
  useApp,
  dated,
  Programs,
  Roles,
  LevelSelect,
  Modal,
  MappingEditor,
  Requirements,
  Input,
  Ring,
} from "./shared";
import { DemandChart, Gaps } from "./dashboard";
function Scope() {
  const { data, p, role, days, scope } = useApp();
  return (
    <div className="row filters">
      <Programs
        all={false}
        show
        value={p}
        onChange={(v) => scope(v, "", days)}
      />
      <Roles
        show
        value={role}
        options={uniq([
          ...program(p).roles,
          ...active(data, p).map((x) => x.title),
        ])}
        onChange={(v) => scope(p, v, days)}
      />
      <Select
        show
        label="Posting period"
        value={String(days)}
        onChange={(v) => scope(p, role, +v)}
        options={periods}
      />
    </div>
  );
}
function useAnalysis() {
  const { data, p, role, days } = useApp(),
    courses = coursesFor(data, p),
    jobs = active(data, p, role, days),
    r = alignment(courses, jobs);
  return { courses, jobs, r };
}
export function Curriculum() {
  const { p, role, days, simulateSkill } = useApp();
  return (
    <>
      <Heading
        title="Curriculum analytics"
        sub="Match course proficiency with the requirements in active postings."
      >
        <Button kind="primary" onClick={() => simulateSkill(p, role, "", days)}>
          <FlaskConical />
          Impact simulator
        </Button>
      </Heading>
      <Scope />
      <AnalysisView key={p + role + days} />
    </>
  );
}
function AnalysisView() {
  const { data, p, role, days, update, simulateSkill, advise } = useApp(),
    { courses, jobs, r } = useAnalysis();
  const [course, edit] = useState<Course>(),
    [details, show] = useState(false),
    [q, search] = useState(""),
    [advice, answer] = useState(""),
    [busy, wait] = useState(false);
  const found = courses.filter((c) =>
    [c.code, c.title, ...c.coveredSkills.map((s) => s.skillId)]
      .join(" ")
      .toLowerCase()
      .includes(q.toLowerCase()),
  );
  const gap = r.gaps[0];
  async function recommend() {
    wait(true);
    const { source, answer: msg } = await advise({
      task: "curriculum",
      facts: context(r, role || program(p).name, jobs, courses),
    });
    answer(
      source +
        " · " +
        (msg ||
          gap.skillId +
            " is under-taught for " +
            gap.unmet +
            " of " +
            r.jobs +
            " openings. Add a level " +
            gap.required +
            " studio to " +
            courses[0].title +
            ". Review a working prototype against the employer criteria."),
    );
    wait(false);
  }
  return (
    <>
      <div className="metrics">
        <Metric
          name="Current alignment"
          value={pct(r.value)}
          icon={Target}
          desc={<Next onClick={() => show(true)}>Score details</Next>}
        />
        <Metric
          name="Relevant postings"
          value={jobs.length}
          icon={BriefcaseBusiness}
          tone="teal"
          desc="Active demo opportunities"
        />
        <Metric
          name="Requirements met"
          value={r.rows.length - r.unmet}
          icon={BookOpen}
          tone="blue"
          desc={"Of " + r.rows.length + " skill requirements"}
        />
        <Metric
          name="Mandatory gaps"
          value={r.mandatory.length}
          icon={AlertTriangle}
          tone="orange"
          desc={r.missing.length + " skills missing entirely"}
        />
      </div>
      <div className="split mainchart">
        <DemandChart report={r} />
        <Gaps
          report={r}
          open={(skill) => simulateSkill(p, role, skill, days)}
        />
      </div>
      {gap && (
        <Card
          title="Priority recommendations"
          extra={
            <Button disabled={busy} onClick={recommend}>
              <Sparkles />
              {busy ? "Thinking…" : "Suggest improvements"}
            </Button>
          }
        >
          {r.gaps.slice(0, 3).map((g) => (
            <div className="between entry" key={g.skillId}>
              <div>
                <b>{g.skillId}</b>
                <p>
                  {g.unmet} of {g.count} requesting jobs exceed level {g.level}.
                  Teach to level {g.required} to cover all {g.count}.
                </p>
              </div>
              <Next onClick={() => simulateSkill(p, role, g.skillId, days)}>
                Simulate
              </Next>
            </div>
          ))}
          {advice && <div className="callout">{advice}</div>}
        </Card>
      )}
      <Card
        title="Course mappings"
        sub="Use the highest proficiency taught across courses for each skill."
        extra={
          <Input
            label="Search courses"
            value={q}
            set={search}
            placeholder="Course, code or skill"
          />
        }
      >
        {found.map((c) => (
          <div className="between entry" key={c.id}>
            <div>
              <b>
                {c.code} · {c.title}
              </b>
              <small>
                Semester {c.semester} · {c.credits} credits
              </small>
              <div className="row tags">
                {c.coveredSkills.map((l) => (
                  <Tag key={l.skillId}>
                    {l.skillId} · {l.level}
                  </Tag>
                ))}
              </div>
            </div>
            <Button onClick={() => edit(c)}>
              <Pencil />
              Edit
            </Button>
          </div>
        ))}
        {!found.length && <Empty />}
      </Card>
      <Card
        title="Skill coverage matrix"
        sub="Numbers show proficiency from 1 to 5 against the highest employer target."
      >
        <div className="row tags">
          <Tag tone="green">Covered</Tag>
          <Tag tone="amber">Partial</Tag>
          <Tag tone="red">Missing</Tag>
        </div>
        <Table
          headers={["Skill", "Target", ...courses.map((c) => c.code)]}
          empty={!r.details.length}
        >
          {r.details.map((d) => (
            <tr key={d.skillId}>
              <td>{d.skillId}</td>
              <td>{d.required}</td>
              {courses.map((c) => {
                const l =
                  c.coveredSkills.find((l) => l.skillId === d.skillId)?.level ||
                  0;
                return (
                  <td key={c.id}>
                    <Tag tone={l >= d.required ? "green" : l ? "amber" : "red"}>
                      {l || "–"}
                    </Tag>
                  </td>
                );
              })}
            </tr>
          ))}
        </Table>
      </Card>
      {course && (
        <MappingEditor
          initial={course.coveredSkills}
          onSave={(items) => {
            update(
              {
                courses: data.courses.map((c) =>
                  c.id === course.id ? { ...c, coveredSkills: items } : c,
                ),
              },
              "Course mapping saved",
            );
            answer("");
          }}
          close={() => edit(undefined)}
        />
      )}
      {details && (
        <Modal title="Curriculum alignment" close={() => show(false)}>
          <Requirements r={r} />
        </Modal>
      )}
    </>
  );
}
export function Simulator() {
  const { p, role, days, go } = useApp();
  return (
    <>
      <Heading
        title="Curriculum Impact Simulator"
        sub="What if we taught this skill?"
      >
        <Button onClick={() => go("Curriculum")}>
          <ArrowLeft />
          Curriculum
        </Button>
        <Button kind="primary" onClick={printPage}>
          <Download />
          Export impact report
        </Button>
      </Heading>
      <Scope />
      <Proposal key={p + role + days} />
    </>
  );
}
function Compare({ r, before }: { r: Analysis; before?: Analysis }) {
  return (
    <Card cls={"comparison " + (before ? "proposed" : "")}>
      <div className="eyebrow">
        {before ? "Proposed curriculum" : "Current curriculum"}
      </div>
      <Ring n={r.value} tone={before ? "teal" : ""} />
      <h3>Alignment score</h3>
      <div className="between entry">
        <span>{before ? "Remaining gaps" : "Unmet requirements"}</span>
        <b>{r.unmet}</b>
      </div>
      <div className="between entry">
        <span>{before ? "Newly covered" : "Relevant jobs"}</span>
        <b>{before ? before.unmet - r.unmet : r.jobs}</b>
      </div>
    </Card>
  );
}
function Proposal() {
  const { data, p, role, days, suggestion, update, advance, guide, go } =
      useApp(),
    { courses, jobs, r } = useAnalysis();
  const gap = r.gaps.find((x) => x.skillId === suggestion) || r.gaps[0];
  const recommended =
    (gap?.skillId === "TypeScript" ||
      gap?.skillId === "React" ||
      gap?.skillId === "Automated Testing") &&
    p === "cse"
      ? courses[0]
      : courses.find((c) =>
          c.coveredSkills.some((s) => s.skillId === gap?.skillId),
        ) || courses[0];
  const initial = gap ? [{ skillId: gap.skillId, level: gap.required }] : [];
  const [id, choose] = useState(recommended.id),
    [items, edit] = useState<Level[]>(initial),
    [saved, done] = useState<{ before: Analysis; after: Analysis }>();
  const copy = simulate(data.courses, id, items),
    projected = alignment(
      copy.filter((c) => c.programId === p),
      jobs,
    ),
    before = saved?.before ?? r,
    after = saved?.after ?? projected;
  const lift = (after.value ?? 0) - (before.value ?? 0),
    course = courses.find((c) => c.id === id)!;
  const rest = r.gaps.filter(
    (g) => !items.some((i) => i.skillId === g.skillId),
  );
  function apply() {
    if (saved || lift <= 0) return;
    done({ before, after });
    update({ courses: copy }, "Curriculum change applied");
    if (guide?.step === 7) advance(8, before.value);
  }
  return (
    <>
      <div className="printonly">
        Impact simulation · {dated(new Date().toISOString())} ·{" "}
        {program(p).name} · {role || "All careers"} ·{" "}
        {periods.find((k) => +k[0] === days)?.[1]} · Synthetic jobs
      </div>
      <Card
        title="Proposed course change"
        extra={
          !saved &&
          gap && (
            <Button
              kind="soft"
              onClick={() => {
                choose(recommended.id);
                edit(initial);
              }}
            >
              <Sparkles />
              Try recommended improvement
            </Button>
          )
        }
      >
        {saved ? (
          <div className="callout">
            Applied to {course.title}. Student self-assessments have not
            changed.
          </div>
        ) : gap ? (
          <>
            <div className="row simulator">
              <Select
                show
                label="Existing course"
                value={id}
                onChange={choose}
                options={courses.map((c) => [c.id, c.code + " · " + c.title])}
              />
              <div className="grow stack">
                {items.map((l, i) => (
                  <div className="row proposal" key={l.skillId}>
                    <Select
                      label="Underrepresented skill"
                      show
                      value={l.skillId}
                      options={r.gaps
                        .filter(
                          (g) => g.skillId === l.skillId || rest.includes(g),
                        )
                        .map((g) => g.skillId)}
                      onChange={(skillId) =>
                        edit(
                          items.map((v, k) =>
                            i === k
                              ? {
                                  skillId,
                                  level: r.gaps.find(
                                    (g) => g.skillId === skillId,
                                  )!.required,
                                }
                              : v,
                          ),
                        )
                      }
                    />
                    <div className="field">
                      <span>Teaching level</span>
                      <LevelSelect
                        value={l.level}
                        onChange={(level) =>
                          edit(
                            items.map((v, k) =>
                              k === i ? { ...v, level } : v,
                            ),
                          )
                        }
                      />
                    </div>
                    <Button
                      kind="icon"
                      title={"Remove " + l.skillId}
                      onClick={() => edit(items.filter((_, k) => i !== k))}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                ))}
                {!!rest.length && (
                  <Button
                    kind="link"
                    onClick={() =>
                      edit([
                        ...items,
                        { skillId: rest[0].skillId, level: rest[0].required },
                      ])
                    }
                  >
                    <Plus />
                    Add another skill
                  </Button>
                )}
              </div>
            </div>
          </>
        ) : (
          <Empty>
            {r.jobs
              ? "All requirements are covered."
              : "No postings for this selection."}
          </Empty>
        )}
        <p>
          {course.code} · {course.title}{" "}
          {items.map((l) => " · " + l.skillId + " to level " + l.level)}{" "}
        </p>
      </Card>
      <div className="between">
        <h2>Before and after</h2>
        <Tag tone="indigo">{saved ? "Applied change" : "Simulation only"}</Tag>
      </div>
      <div className="compare">
        <Compare r={before} />
        <div className="gain">
          <ArrowRight />
          <strong>
            {lift >= 0 ? "+" : ""}
            {lift}
          </strong>
          percentage points
        </div>
        <Compare r={after} before={before} />
      </div>
      <div className="between">
        <p>
          Projections measure curriculum coverage. Employment outcomes and
          personal skills stay separate.
        </p>
        <div className="row noprint">
          {saved ? (
            <Button kind="primary" onClick={() => go("Overview")}>
              View updated dashboard <ArrowRight />
            </Button>
          ) : (
            <>
              <Button
                onClick={() => {
                  choose(recommended.id);
                  edit([]);
                }}
              >
                <RotateCcw />
                Reset simulation
              </Button>
              <Button
                kind="primary"
                onClick={apply}
                disabled={
                  lift <= 0 ||
                  items.some(
                    (s) =>
                      s.level <=
                      (course.coveredSkills.find((v) => v.skillId === s.skillId)
                        ?.level ?? 0),
                  )
                }
              >
                <Check />
                Apply curriculum change
              </Button>
            </>
          )}
        </div>
      </div>
      <Card
        title="Requirement comparison"
        sub="Gaps count individual postings asking for a higher proficiency."
      >
        <Table
          headers={[
            "Skill",
            "Jobs",
            "Current level",
            "Proposed level",
            "Unmet before",
            "Unmet after",
          ]}
          empty={!before.gaps.length}
        >
          {before.gaps.map((g) => {
            const a = after.details.find((d) => d.skillId === g.skillId)!;
            return (
              <tr key={g.skillId}>
                <td>{g.skillId}</td>
                <td>{g.count}</td>
                <td>{g.level}</td>
                <td>{a.level}</td>
                <td>{g.unmet}</td>
                <td>{a.unmet}</td>
              </tr>
            );
          })}
        </Table>
      </Card>
    </>
  );
}
