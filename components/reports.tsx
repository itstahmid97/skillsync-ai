"use client";
import { useState } from "react";
import {
  Plus,
  Download,
  Pencil,
  Trash2,
  RefreshCw,
  ArrowUpRight,
  GraduationCap,
  Clock,
  Wallet,
  Target,
} from "lucide-react";
import {
  type Outcome,
  program,
  programs,
  statuses,
  outcomeSchema,
  employer,
  externalSchema,
} from "@/lib/data";
import {
  active,
  alignment,
  coursesFor,
  pct,
  outcomes,
  csv,
  uniq,
  ratio,
} from "@/lib/engine";
import {
  Button,
  Card,
  Heading,
  Select,
  Metric,
  Table,
  Tag,
  Empty,
  useApp,
  dated,
  Programs,
  Modal,
  Input,
  money,
  periods,
  Meter,
  salary,
} from "./shared";
import { DemandChart, Gaps } from "./dashboard";
function Bars({
  rows,
  suffix = "",
}: {
  rows: [string, number][];
  suffix?: string;
}) {
  const max = Math.max(1, ...rows.map((x) => x[1]));
  return rows.length ? (
    <>
      {rows.map(([label, n]) => (
        <div className="skillrow" key={label}>
          <div className="between">
            <b>{label}</b>
            <span>
              {n}
              {suffix}
            </span>
          </div>
          <Meter n={(100 * n) / max} />
        </div>
      ))}
    </>
  ) : (
    <Empty />
  );
}
function count(names: string[]): [string, number][] {
  return uniq(names)
    .map(
      (name) =>
        [name, names.filter((n) => n === name).length] as [string, number],
    )
    .sort((a, b) => b[1] - a[1]);
}
export function Market() {
  const { data, update, notify, simulateSkill } = useApp();
  const [role, choose] = useState(""),
    [industry, sector] = useState(""),
    [location, place] = useState(""),
    [days, period] = useState("0"),
    [source, select] = useState("Demo employers"),
    [busy, wait] = useState(false);
  const demo = source === "Demo employers";
  const eligible = active(data, "", "", +days);
  const jobs = eligible.filter(
    (j) =>
      (!role || role === j.title) &&
      (!industry || employer(j.employerId).industry === industry) &&
      (!location || j.location === location),
  );
  const market = data.external.filter(
    (j) =>
      (!role || role === j.title) &&
      (!industry || j.industry === industry) &&
      (!location || j.location === location) &&
      (!+days || Date.parse(j.postedAt) > new Date().getTime() - +days * 864e5),
  );
  const pool = demo
    ? active(data).map((j) => ({
        ...j,
        industry: employer(j.employerId).industry,
      }))
    : data.external;
  const rows = demo
    ? jobs.map((j) => ({
        ...j,
        industry: employer(j.employerId).industry,
        company: employer(j.employerId).organizationName,
        salary: salary(j),
        skills: j.requirements.map((r) => r.skillId),
      }))
    : market.map((j) => ({ ...j, salary: "Unreported" }));
  const r = alignment(coursesFor(data, ""), jobs);
  const skills = count(rows.flatMap((j) => uniq(j.skills)));
  const datedRows = rows.toSorted((a, b) =>
      a.postedAt.localeCompare(b.postedAt),
    ),
    split = Math.floor(rows.length / 2),
    early = datedRows.slice(0, split),
    late = datedRows.slice(split);
  const trend = skills
    .map(([skill]) => ({
      skill,
      early: early.filter((x) => x.skills.includes(skill)).length,
      late: late.filter((x) => x.skills.includes(skill)).length,
    }))
    .sort((a, b) => b.late - a.late - (b.early - a.early))
    .slice(0, 5);
  function reset() {
    choose("");
    place("");
    sector("");
    period("0");
  }
  async function refresh() {
    wait(true);
    try {
      const res = await fetch("/api/market");
      if (!res.ok) throw Error();
      const { jobs, updated } = await res.json();
      const external = externalSchema.array().min(1).parse(jobs);
      update({ external, synced: updated }, "Remotive listings loaded");
      select("Remotive");
      reset();
    } catch {
      notify("Remotive unavailable. Kept existing listings.");
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <Heading
        title="Market intelligence"
        sub="Explore hiring signals by role, sector and location."
      >
        <Button kind="primary" disabled={busy} onClick={refresh}>
          <RefreshCw />
          {busy ? "Refreshing…" : "Refresh market data"}
        </Button>
      </Heading>
      <div className="row filters">
        <Select
          label="Source"
          show
          value={source}
          onChange={(s) => {
            select(s);
            reset();
          }}
          options={["Demo employers", "Remotive"]}
        />
        <Select
          label="Career"
          show
          value={role}
          onChange={choose}
          options={[["", "All careers"], ...uniq(pool.map((j) => j.title))]}
        />
        <Select
          label="Industry"
          show
          value={industry}
          onChange={sector}
          options={[
            ["", "All industries"],
            ...uniq(pool.map((j) => j.industry)),
          ]}
        />
        <Select
          label="Location"
          show
          value={location}
          onChange={place}
          options={[
            ["", "All locations"],
            ...uniq(pool.map((j) => j.location)),
          ]}
        />
        <Select
          label="Posting period"
          show
          value={days}
          onChange={period}
          options={periods}
        />
        <Button onClick={reset}>Clear filters</Button>
      </div>
      <div className="between">
        <b>
          {rows.length} active postings · {source}
        </b>
        <span className="small muted">
          Remotive ·{" "}
          {data.synced
            ? "Last update " + new Date(data.synced).toLocaleString()
            : "No refresh yet"}{" "}
          · 24-hour delay
        </span>
      </div>
      {demo ? (
        <div className="split mainchart">
          <DemandChart report={r} />
          <Gaps
            report={r}
            open={(skill) => {
              const p = programs.find((x) =>
                x.roles.includes(
                  role ||
                    jobs.find((j) =>
                      j.requirements.some((s) => s.skillId === skill),
                    )?.title ||
                    "",
                ),
              );
              simulateSkill(p?.id || "cse", role, skill, +days);
            }}
          />
        </div>
      ) : (
        <div className="callout">
          External listings from{" "}
          <a href="https://remotive.com" target="_blank" rel="noreferrer">
            Remotive
          </a>{" "}
          · Software development. Dictionary matches only. These are excluded
          from weighted scores because employers did not specify skill levels.
        </div>
      )}
      {!rows.length ? (
        <Empty>
          {!demo && !pool.length
            ? "Refresh market data to load external listings."
            : "No postings for these filters."}
        </Empty>
      ) : (
        <>
          <div className="split equal">
            <Card
              title="Most demanded skills"
              sub={"Distinct postings out of " + rows.length}
            >
              <Table headers={["Skill", "Jobs", "Demand share"]}>
                {skills.slice(0, 10).map(([k, n]) => (
                  <tr key={k}>
                    <td>{k}</td>
                    <td>{n}</td>
                    <td>{pct(ratio(n, rows.length))}</td>
                  </tr>
                ))}
              </Table>
            </Card>
            <Card title="Hiring by industry" sub="Active postings">
              <Bars rows={count(rows.map((j) => j.industry))} />
            </Card>
            <Card
              title="Employer demand by career"
              sub="Number of active postings"
            >
              <Bars rows={count(rows.map((j) => j.title)).slice(0, 10)} />
            </Card>
            <Card
              title="Emerging skill signals"
              sub="Compare the older and newer halves of the filtered postings by date. Small samples can shift quickly."
            >
              {split ? (
                <>
                  <p>
                    {dated(early[0].postedAt)} – {dated(late.at(-1)!.postedAt)}
                  </p>
                  <Table
                    headers={[
                      "Skill",
                      "Older " + early.length,
                      "Newer " + late.length,
                    ]}
                  >
                    {trend.map((t) => (
                      <tr key={t.skill}>
                        <td>{t.skill}</td>
                        <td>{t.early}</td>
                        <td>{t.late}</td>
                      </tr>
                    ))}
                  </Table>
                </>
              ) : (
                <Empty>At least two dated postings are needed.</Empty>
              )}
            </Card>
          </div>
          <Card
            title="Active listings"
            sub="Monthly salary is shown in the original currency when reported."
          >
            <Table
              headers={[
                "Role and employer",
                "Location",
                "Salary",
                "Skills",
                "Posted",
                "Source",
              ]}
            >
              {datedRows.reverse().map((j) => (
                <tr key={j.id}>
                  <td>
                    {j.title}
                    <small>{j.company}</small>
                  </td>
                  <td>{j.location}</td>
                  <td>{j.salary}</td>
                  <td>{j.skills.join(", ") || "None identified"}</td>
                  <td>{dated(j.postedAt)}</td>
                  <td>
                    {demo ? (
                      <Tag>Demo</Tag>
                    ) : (
                      <a
                        href={j.sourceUrl}
                        rel="noopener noreferrer"
                        target="_blank"
                      >
                        Remotive <ArrowUpRight size={13} />
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </Table>
          </Card>
        </>
      )}
    </>
  );
}
export function Outcomes() {
  const { p: initial, data, update } = useApp();
  const [p, change] = useState(initial),
    [year, choose] = useState(""),
    [status, filter] = useState(""),
    [edit, show] = useState<Outcome>(),
    [remove, confirm] = useState<Outcome>();
  const rows = data.outcomes.filter(
    (x) =>
      (!p || x.programId === p) &&
      (!year || x.graduationYear === +year) &&
      (!status || x.employmentStatus === status),
  );
  const g = outcomes(rows),
    years = uniq(data.outcomes.map((x) => String(x.graduationYear)))
      .sort()
      .reverse();
  function commit(x: Outcome, del = false) {
    const others = data.outcomes.filter((o) => o.id !== x.id);
    update(
      { outcomes: del ? others : [x, ...others] },
      del ? "Record deleted" : "Outcome saved",
    );
    show(undefined);
    confirm(undefined);
    if (!del) {
      if (year && +year !== x.graduationYear) choose("");
      if (status && status !== x.employmentStatus) filter("");
      if (p && p !== x.programId) change("");
    } else if (year && !others.some((x) => String(x.graduationYear) === year))
      choose("");
  }
  function download() {
    const content = csv([
      [
        "Record",
        "Program",
        "Cohort",
        "Status",
        "Role",
        "Employer",
        "Monthly salary",
        "Currency",
        "Field related",
        "Months to employment",
      ],
      ...rows.map((x) => [
        x.id,
        program(x.programId).name,
        x.graduationYear,
        x.employmentStatus,
        x.role,
        x.employer,
        x.monthlySalary,
        x.currency,
        x.fieldRelated === null ? "Unknown" : x.fieldRelated ? "Yes" : "No",
        x.monthsToEmployment,
      ]),
    ]);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(["\uFEFF" + content], { type: "text/csv;charset=utf-8;" }),
    );
    a.download = "skillsync-graduates.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return (
    <>
      <Heading
        title="Graduate outcomes"
        sub="Track placement, pay and time to employment for fictional graduates."
      >
        <Button onClick={download}>
          <Download />
          Export CSV
        </Button>
        <Button
          kind="primary"
          onClick={() =>
            show({
              id: crypto.randomUUID(),
              graduationYear: +year || new Date().getFullYear(),
              programId: p || "cse",
              employmentStatus: "Employed",
              role: "",
              employer: "",
              monthlySalary: null,
              currency: "BDT",
              fieldRelated: null,
              monthsToEmployment: null,
            })
          }
        >
          <Plus />
          Add outcome
        </Button>
      </Heading>
      <div className="row filters">
        <Programs value={p} onChange={change} />
        <Select
          label="Graduation cohort"
          value={year}
          onChange={choose}
          options={[["", "All cohorts"], ...years]}
        />
        <Select
          label="Employment status"
          value={status}
          onChange={filter}
          options={[["", "All statuses"], ...statuses]}
        />
        <span className="small">
          {g.count} tracked · {g.unknown} unknown
        </span>
      </div>
      <div className="metrics">
        <Metric
          name="Employment rate"
          value={pct(g.rate)}
          desc={g.hired + " employed / " + g.known + " known"}
          icon={GraduationCap}
        />
        <Metric
          name="Field-related placement"
          value={pct(g.related)}
          desc={g.fields + " employed with known field"}
          icon={Target}
          tone="teal"
        />
        <Metric
          name="Median monthly pay"
          value={g.median?.toLocaleString("en-US") ?? "—"}
          desc={"BDT · " + g.salaries + " valid salaries"}
          icon={Wallet}
          tone="blue"
        />
        <Metric
          name="Months to first job"
          value={g.months?.toFixed(1) ?? "—"}
          desc={"Mean of " + g.times + " reported times"}
          icon={Clock}
          tone="orange"
        />
      </div>
      <div className="split equal">
        <Card title="Employment status">
          <Bars rows={count(rows.map((x) => x.employmentStatus))} />
        </Card>
        <Card
          title="Cohort comparison"
          sub="Employment among graduates with known status"
        >
          <Table
            headers={["Class", "Employed", "Known", "Rate"]}
            empty={!rows.length}
          >
            {uniq(rows.map((x) => x.graduationYear))
              .sort()
              .reverse()
              .map((y) => {
                const stats = outcomes(
                  rows.filter((x) => x.graduationYear === y),
                );
                return (
                  <tr key={y}>
                    <td>{y}</td>
                    <td>{stats.hired}</td>
                    <td>{stats.known}</td>
                    <td>{pct(stats.rate)}</td>
                  </tr>
                );
              })}
          </Table>
        </Card>
      </div>
      <Card title="Placement by program">
        <Table
          headers={[
            "Program",
            "Tracked",
            "Unknown",
            "Employment",
            "Field-related",
          ]}
          empty={!rows.length}
        >
          {uniq(rows.map((x) => x.programId)).map((id) => {
            const stats = outcomes(rows.filter((x) => x.programId === id));
            return (
              <tr key={id}>
                <td>{program(id).name}</td>
                <td>{stats.count}</td>
                <td>{stats.unknown}</td>
                <td>{pct(stats.rate)}</td>
                <td>{pct(stats.related)}</td>
              </tr>
            );
          })}
        </Table>
      </Card>
      <Card
        title="Graduate records"
        sub="Synthetic outcomes only · no personal identifiers"
      >
        <Table
          headers={[
            "Program",
            "Class",
            "Status",
            "Role and employer",
            "Monthly salary",
            "Related",
            "Months",
            "Actions",
          ]}
          empty={!rows.length}
        >
          {rows.map((x) => (
            <tr key={x.id}>
              <td>{x.programId.toUpperCase()}</td>
              <td>{x.graduationYear}</td>
              <td>
                <Tag tone={x.employmentStatus === "Employed" ? "green" : ""}>
                  {x.employmentStatus}
                </Tag>
              </td>
              <td>
                {x.role || "—"}
                <small>{x.employer}</small>
              </td>
              <td>{money(x.monthlySalary)}</td>
              <td>
                {x.fieldRelated === null ? "—" : x.fieldRelated ? "Yes" : "No"}
              </td>
              <td>{x.monthsToEmployment ?? "—"}</td>
              <td>
                <div className="row tight">
                  <Button
                    kind="icon"
                    title="Edit outcome"
                    onClick={() => show(x)}
                  >
                    <Pencil />
                  </Button>
                  <Button
                    kind="icon"
                    title="Delete outcome"
                    onClick={() => confirm(x)}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </Table>
      </Card>
      {remove && (
        <Modal
          title="Delete graduate outcome?"
          close={() => confirm(undefined)}
        >
          <p>
            {program(remove.programId).name} · {remove.graduationYear} ·{" "}
            {remove.employmentStatus}
          </p>
          <div className="actions">
            <Button onClick={() => confirm(undefined)}>Cancel</Button>
            <Button kind="danger" onClick={() => commit(remove, true)}>
              Delete record
            </Button>
          </div>
        </Modal>
      )}
      {edit && (
        <GraduateForm
          initial={edit}
          save={commit}
          close={() => show(undefined)}
        />
      )}
    </>
  );
}
function GraduateForm({
  initial,
  save,
  close,
}: {
  initial: Outcome;
  save: (x: Outcome) => void;
  close: () => void;
}) {
  const [x, set] = useState(initial),
    [error, tell] = useState("");
  function patch(v: Partial<Outcome>) {
    set({ ...x, ...v });
  }
  const hired = x.employmentStatus === "Employed";
  return (
    <Modal title="Graduate outcome" close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const parsed = outcomeSchema.safeParse(
            hired
              ? x
              : {
                  ...x,
                  role: "",
                  employer: "",
                  fieldRelated: null,
                  monthlySalary: null,
                  monthsToEmployment: null,
                },
          );
          if (parsed.success) save(parsed.data);
          else tell("Review the cohort year, salary and months.");
        }}
      >
        <div className="formgrid two">
          <Programs
            show
            all={false}
            value={x.programId}
            onChange={(programId) => patch({ programId })}
          />
          <Input
            label="Graduation year"
            required
            min={1990}
            max={new Date().getFullYear()}
            type="number"
            value={x.graduationYear || ""}
            set={(s) => patch({ graduationYear: +s })}
          />
          <Select
            show
            label="Status"
            value={x.employmentStatus}
            options={[...statuses]}
            onChange={(s) =>
              patch({ employmentStatus: s as Outcome["employmentStatus"] })
            }
          />
          {hired && (
            <>
              <Input
                label="Role"
                value={x.role}
                set={(role) => patch({ role })}
              />
              <Input
                label="Employer"
                value={x.employer}
                set={(employer) => patch({ employer })}
              />
              <Input
                label="Monthly salary (BDT)"
                type="number"
                min={1}
                max={1e8}
                value={x.monthlySalary ?? ""}
                set={(s) => patch({ monthlySalary: s ? +s : null })}
              />
              <Select
                show
                label="Field related"
                value={
                  x.fieldRelated === null
                    ? "Unknown"
                    : x.fieldRelated
                      ? "Yes"
                      : "No"
                }
                options={["Unknown", "Yes", "No"]}
                onChange={(s) =>
                  patch({ fieldRelated: s === "Unknown" ? null : s === "Yes" })
                }
              />
              <Input
                label="Months to employment"
                type="number"
                min={0}
                max={480}
                value={x.monthsToEmployment ?? ""}
                set={(s) => patch({ monthsToEmployment: s ? +s : null })}
              />
            </>
          )}
        </div>
        {error && <p className="error">{error}</p>}
        <div className="actions">
          <Button onClick={close}>Cancel</Button>
          <Button kind="primary" type="submit">
            Save outcome
          </Button>
        </div>
      </form>
    </Modal>
  );
}
