"use client";
import { useState } from "react";
import {
  BarChart,
  Bar,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowUpRight,
  BriefcaseBusiness,
  CalendarDays,
  ChevronRight,
  Download,
  FlaskConical,
  GraduationCap,
  Layers3,
  Sparkles,
  Target,
  UsersRound,
  ArrowRight,
  Activity,
  Code2,
  BrainCircuit,
  Boxes,
  Globe,
  Database,
  SquareChartGantt,
} from "lucide-react";
import { programs, program, institution } from "@/lib/data";
import {
  alignment,
  overview,
  pct,
  coursesFor,
  readiness,
  round,
  mean,
  uniq,
  outcomes,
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
  Meter,
  Empty,
  Tip,
  periods,
  printPage,
  useApp,
  dated,
  money,
} from "./shared";
export function DemandChart({ report }: { report: Analysis }) {
  const [order, sort] = useState("Most requested");
  const data = (order === "Most requested" ? report.details : report.gaps)
    .slice(0, 7)
    .map((r) => ({
      ...r,
      label:
        (
          {
            "Automated Testing": "Testing",
            "Machine Learning": "ML",
            "Data Visualization": "Data viz",
            Communication: "Comm.",
            "Requirements Analysis": "Analysis",
            "Google Analytics": "Analytics",
            TypeScript: "TypeScript",
          } as Record<string, string>
        )[r.skillId] || r.skillId,
    }));
  const max = Math.min(
    100,
    Math.max(
      20,
      Math.ceil((data[0]?.demand ?? 0) / 20) * 20,
      ...data.map((x) => Math.ceil(x.demand / 20) * 20),
    ),
  );
  return (
    <Card
      title={
        <>
          Demand vs. curriculum{" "}
          <Tip text="Indigo shows the share of active jobs requesting a skill. Teal shows the share covered by courses, giving partial credit for levels below the target. Both use the same job count." />
        </>
      }
      extra={
        <Select
          cls="compact"
          value={order}
          onChange={sort}
          options={["Most requested", "Largest gaps"]}
          label="Chart ranking"
        />
      }
      cls="chartcard"
    >
      <div className="legend">
        <span>
          <i />
          Employer demand
        </span>
        <span>
          <i />
          Curriculum coverage
        </span>
      </div>
      {data.length ? (
        <div className="chartscroll">
          <div className="chart">
            <ResponsiveContainer
              width="100%"
              height="100%"
              minWidth={1}
              minHeight={1}
              initialDimension={{ width: 560, height: 226 }}
            >
              <BarChart
                data={data}
                barGap={4}
                margin={{ top: 10, left: 0, right: 2, bottom: 2 }}
                accessibilityLayer
              >
                <CartesianGrid
                  vertical={false}
                  strokeDasharray="4 4"
                  stroke="#e2e8f0"
                />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  interval={0}
                  tick={{ fontSize: 11, fill: "#475569" }}
                  tickMargin={11}
                />
                <YAxis
                  width={38}
                  domain={[0, max]}
                  ticks={Array.from({ length: 5 }, (_, i) => (i * max) / 4)}
                  tickFormatter={(n) => n + "%"}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: "#64748b" }}
                />
                <Tooltip
                  cursor={{ fill: "#f6f8fc" }}
                  content={({ active, payload }) => {
                    const r = payload?.[0]?.payload;
                    return active && r ? (
                      <div className="charttip">
                        <b>{r.skillId}</b>
                        <p>
                          Demand · {r.count} of {report.jobs} jobs ({r.demand}%)
                        </p>
                        <p>Course coverage · {r.coverage}% of all jobs</p>
                        <p>{r.satisfied}% of requested proficiency met</p>
                      </div>
                    ) : null;
                  }}
                />
                <Bar
                  dataKey="demand"
                  name="Employer demand"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={23}
                  fill="#544bea"
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="coverage"
                  name="Curriculum coverage"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={23}
                  fill="#14a598"
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      ) : (
        <Empty />
      )}
      <div className="muted small">
        Share of {report.jobs} active postings · partial skill coverage included
      </div>
    </Card>
  );
}
function symbol(name: string) {
  const I =
    name === "Docker"
      ? Boxes
      : name === "AWS"
        ? Globe
        : name === "React"
          ? Activity
          : name.includes("Learning")
            ? BrainCircuit
            : name === "SQL"
              ? Database
              : name.includes("Testing")
                ? SquareChartGantt
                : Code2;
  return name === "TypeScript" ? <b>TS</b> : <I size={18} />;
}
export function Gaps({
  report,
  open,
  limit = 5,
}: {
  report: Analysis;
  open: (s: string) => void;
  limit?: number;
}) {
  return (
    <Card
      cls="gapcard"
      title={
        <>
          Priority skill gaps{" "}
          <Tip text="Ranked by total uncovered weight across jobs. Gap is the percentage of requested proficiency still unmet for this skill." />
        </>
      }
      extra={<Tag tone="amber">{report.gaps.length} gaps</Tag>}
    >
      {!report.gaps.length && (
        <Empty>
          {report.jobs
            ? "All requirements covered."
            : "No active postings in scope."}
        </Empty>
      )}
      {report.gaps.slice(0, limit).map((g, i) => (
        <button
          className="gapline"
          key={g.skillId}
          onClick={() => open(g.skillId)}
          title={"Simulate teaching " + g.skillId}
        >
          <span className={"tile tile" + (i % 5)}>{symbol(g.skillId)}</span>
          <span className="grow">
            <b>{g.skillId}</b>
            <small>
              {g.count} of {report.jobs} jobs
            </small>
          </span>
          <Tag tone={g.satisfied < 40 ? "red" : "amber"}>
            {100 - g.satisfied}% gap
          </Tag>
          <ChevronRight size={16} />
        </button>
      ))}
    </Card>
  );
}
export function Dashboard() {
  const { data, p, days, scope, simulateSkill, go } = useApp(),
    d = overview(data, p, days),
    { graduates: g, report: r, jobs } = d;
  const rec = r.gaps[0];
  const ps = programs
    .filter((x) => !p || x.id === p)
    .map((x) => ({ ...x, ...overview(data, x.id, days) }));
  function suggest(skill: string) {
    const best = ps.find((x) => x.report.gaps.some((g) => g.skillId === skill));
    simulateSkill(p || best?.id || "cse", "", skill, days);
  }
  const sorted = jobs.toSorted((a, b) => a.postedAt.localeCompare(b.postedAt));
  const samples = sorted
    .map((_, i) => sorted.slice(0, i + 1))
    .filter(
      (_, i) => i % Math.ceil(jobs.length / 10) === 0 || i === jobs.length - 1,
    );
  const students = data.students.filter((s) => !p || p === s.programId),
    cohorts = data.outcomes.filter((x) => !p || x.programId === p);
  const history = uniq(cohorts.map((x) => x.graduationYear))
    .sort()
    .map((y) => outcomes(cohorts.filter((x) => x.graduationYear === y)).rate)
    .filter((x) => x !== null);
  const log = data.activity
    .filter((a) => (!p && !days) || jobs.some((j) => j.id === a.entityId))
    .slice(0, 4);
  return (
    <>
      <Heading
        title="Workforce Intelligence"
        sub="Understand how your programs align with employer demand."
      >
        <Button kind="primary" onClick={printPage}>
          <Download />
          Export report
        </Button>
      </Heading>
      <div className="between filterbar">
        <div className="row">
          <Select
            icon={Layers3}
            label="Program filter"
            value={p}
            onChange={(v) => scope(v, "", days)}
            options={[
              ["", "All programs"],
              ...programs.map((x) => [x.id, x.name] as [string, string]),
            ]}
          />
          <Select
            icon={CalendarDays}
            label="Job posting period"
            value={String(days)}
            options={periods}
            onChange={(n) => scope(p, "", +n)}
          />
        </div>
        <span className="source">
          <i />
          Synthetic data{" "}
          <Tip text="Fictional university and employer records. Period filters postings by publication date. Employment includes every tracked cohort." />
        </span>
      </div>
      <div className="printonly">
        {institution.name} · {dated(new Date().toISOString())} ·{" "}
        {p ? program(p).name : "All programs"} ·{" "}
        {periods.find((x) => x[0] === String(days))?.[1]} · Synthetic employer
        postings and graduate records
      </div>
      <div className="metrics">
        <Metric
          name="Curriculum alignment"
          icon={Target}
          value={pct(r.value)}
          desc={
            p
              ? "Across " + coursesFor(data, p).length + " mapped courses"
              : "Across " + ps.length + " academic programs"
          }
          tip="Weighted proficiency coverage across active postings. Uses the best matching course level in scope. Sparkline rebuilds cumulative job samples with current courses."
          series={samples.map(
            (a) => alignment(coursesFor(data, p), a).value ?? 0,
          )}
        />
        <Metric
          name="Graduate employment"
          icon={GraduationCap}
          tone="teal"
          value={pct(g.rate)}
          desc={g.hired + " of " + g.known + " known outcomes"}
          tip="Employed graduates divided by all known statuses across all cohorts. Sparkline compares individual graduating cohorts."
          series={history}
        />
        <Metric
          name="Avg. student readiness"
          icon={UsersRound}
          tone="blue"
          value={pct(d.ready)}
          desc={d.students + " students with active targets"}
          tip="Average weighted coverage for students with matching target postings. Sparkline rebuilds cumulative job samples with current skills."
          series={samples
            .map((a) => round(mean(students.map((s) => readiness(s, a).value))))
            .filter((n) => n !== null)}
        />
        <Metric
          name="Active opportunities"
          icon={BriefcaseBusiness}
          tone="orange"
          value={jobs.length}
          desc={"From " + d.companies + " employers"}
          tip="Distinct active employer postings. Sparkline shows cumulative postings in date order."
          series={samples.map((a) => a.length)}
        />
      </div>
      <div className="split mainchart">
        <DemandChart report={r} />
        <Gaps report={r} open={suggest} />
      </div>
      {rec && (
        <section className="insight between">
          <div className="row">
            <div className="blockIcon">
              <Sparkles />
            </div>
            <div>
              <h3>
                Curriculum insight <span>Local analysis</span>
              </h3>
              <p>
                <b>{rec.skillId}</b> appears in {rec.count} of {jobs.length}{" "}
                openings.{" "}
                {rec.level
                  ? "Courses teach it at level " +
                    rec.level +
                    ", below the highest requested level of " +
                    rec.required +
                    "."
                  : "No course in scope currently teaches it."}
              </p>
            </div>
          </div>
          <Button kind="primary" onClick={() => suggest(rec.skillId)}>
            <FlaskConical />
            Simulate impact <ArrowRight />
          </Button>
        </section>
      )}
      <div className="split lower">
        <Card
          title="Program alignment"
          extra={
            <Next
              onClick={() => {
                scope(p || "cse", "", days);
                go("Curriculum");
              }}
            >
              View curriculum
            </Next>
          }
        >
          <Table
            headers={["Academic program", "Alignment", "Readiness", "Jobs"]}
          >
            {ps.map((x) => (
              <tr key={x.id}>
                <td>
                  <button
                    className="textbtn"
                    onClick={() => {
                      scope(x.id, "", days);
                      go("Curriculum");
                    }}
                  >
                    {x.name} <ArrowUpRight size={13} />
                  </button>
                </td>
                <td>
                  <div className="row">
                    <Meter n={x.report.value} />
                    {pct(x.report.value)}
                  </div>
                </td>
                <td>{pct(x.ready)}</td>
                <td>{x.jobs.length}</td>
              </tr>
            ))}
          </Table>
        </Card>
        <div className="stack">
          <Card title="Recent employer activity">
            {log.map((x) => (
              <div className="entry row" key={x.id}>
                <div className="tile">
                  <BriefcaseBusiness size={16} />
                </div>
                <div>
                  <b>{x.description}</b>
                  <small>{dated(x.timestamp)}</small>
                </div>
              </div>
            ))}
            {!log.length && <Empty />}
          </Card>
          <Card
            title="Graduate snapshot"
            extra={<Next onClick={() => go("Graduate outcomes")}>Explore</Next>}
          >
            <p>
              {g.count} tracked · {g.unknown} unknown · all cohorts
            </p>
            <div className="between entry">
              <span>Field-related placement</span>
              <b>{pct(g.related)}</b>
            </div>
            <div className="between entry">
              <span>Median monthly salary</span>
              <b>{money(g.median)}</b>
            </div>
          </Card>
        </div>
      </div>
      <div className="printonly">
        <h2>Unmet requirements by skill</h2>
        {r.gaps.map((x) => (
          <p key={x.skillId}>
            {x.skillId} · {x.unmet} of {x.count} requesting jobs below target ·{" "}
            {x.level}/5 taught
          </p>
        ))}
      </div>
    </>
  );
}
