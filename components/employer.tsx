"use client";
import { useState, type FormEvent } from "react";
import {
  Pencil,
  Plus,
  Archive,
  Trash2,
  Send,
  Users,
  Target,
  BriefcaseBusiness,
  Layers3,
  Sparkles,
  ArrowLeft,
  Check,
} from "lucide-react";
import {
  type Job,
  type Requirement,
  employer,
  employers,
  skills,
  exampleJob,
  jobSchema,
  careers,
  program,
} from "@/lib/data";
import { active, fit, mean, round, pct, keywords, score } from "@/lib/engine";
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
  useApp,
  dated,
  LevelSelect,
  Modal,
  Requirements,
  Input,
  salary,
} from "./shared";
export function EmployerSpace() {
  const { view, data, editJob, job, update, go, guide, advance } = useApp();
  const [remove, confirm] = useState<Job>();
  function commit(j: Job, action: string) {
    const now = new Date().toISOString(),
      id = j.id;
    const item = { ...j, postedAt: action === "Published" ? now : j.postedAt };
    const jobs = data.jobs.filter((x) => x.id !== id);
    const record = {
      id: crypto.randomUUID(),
      entityId: id,
      entityType: "job",
      timestamp: now,
      action,
      role: j.title,
      description:
        employer(j.employerId).organizationName +
        " · " +
        action.toLowerCase() +
        " " +
        j.title,
    };
    update(
      {
        jobs: action === "Deleted" ? jobs : [item, ...jobs],
        activity: [record, ...data.activity].slice(0, 150),
      },
      action + " · " + j.title,
      action === "Published" && !guide,
    );
    confirm(undefined);
    if (guide?.step === 2 && action === "Published") advance(4);
    else if (view === "Edit posting") go("Job postings");
  }
  if (view === "Edit posting") return <Editor initial={job} save={commit} />;
  const jobs = active(data),
    pool = data.students.filter((x) =>
      jobs.some((j) => j.title === x.targetRole),
    ),
    matches = pool.flatMap((s) =>
      jobs.filter((j) => s.targetRole === j.title).map((j) => fit(s, j).value),
    ),
    top = score(
      [],
      jobs.map((j) => j.requirements),
    ).details;
  if (view === "Candidate matches")
    return <Candidates jobs={jobs} initial={job} />;
  return (
    <>
      <Heading
        title="Employer workspace"
        sub="Manage hiring requirements across demonstration employers."
      >
        <Button kind="primary" onClick={() => editJob()}>
          <Plus />
          Create job
        </Button>
      </Heading>
      <div className="metrics">
        <Metric
          name="Active postings"
          value={jobs.length}
          desc={data.jobs.length + " total opportunities"}
          icon={BriefcaseBusiness}
        />
        <Metric
          name="Relevant students"
          value={pool.length}
          desc="Targeting an active role"
          icon={Users}
          tone="teal"
        />
        <Metric
          name="Top requested skill"
          value={<span className="wordmetric">{top[0]?.skillId || "—"}</span>}
          desc={(top[0]?.count || 0) + " active postings"}
          icon={Layers3}
          tone="blue"
        />
        <Metric
          name="Avg. candidate match"
          value={pct(round(mean(matches)))}
          desc="Across role-matched pairs"
          icon={Target}
          tone="orange"
        />
      </div>
      <Card
        title="Job postings"
        extra={
          <Next onClick={() => go("Candidate matches")}>Rank candidates</Next>
        }
      >
        <div className="row tags">
          {top.slice(0, 6).map((s) => (
            <Tag key={s.skillId}>
              {s.skillId} · {s.count}
            </Tag>
          ))}
        </div>
        <Table
          headers={[
            "Opportunity",
            "Employer",
            "Status",
            "Requirements",
            "Posted",
            "Actions",
          ]}
          empty={!data.jobs.length}
        >
          {data.jobs.map((j) => (
            <tr key={j.id}>
              <td>
                <button className="textbtn" onClick={() => editJob(j)}>
                  {j.title}
                </button>
                <small>{salary(j)}</small>
              </td>
              <td>
                {employer(j.employerId).organizationName}
                <small>{j.location}</small>
              </td>
              <td>
                <Tag tone={j.status === "Active" ? "green" : ""}>
                  {j.status}
                </Tag>
              </td>
              <td>{j.requirements.length} skills</td>
              <td>{dated(j.postedAt)}</td>
              <td>
                <div className="row tight">
                  <Button
                    title={"Edit " + j.title}
                    kind="icon"
                    onClick={() => editJob(j)}
                  >
                    <Pencil />
                  </Button>
                  {j.status === "Active" ? (
                    <Button
                      title={"Archive " + j.title}
                      kind="icon"
                      onClick={() =>
                        commit({ ...j, status: "Archived" }, "Archived")
                      }
                    >
                      <Archive />
                    </Button>
                  ) : (
                    <Button
                      title={"Publish " + j.title}
                      kind="icon"
                      onClick={() =>
                        commit({ ...j, status: "Active" }, "Published")
                      }
                    >
                      <Send />
                    </Button>
                  )}
                  <Button
                    title={"Delete " + j.title}
                    kind="icon"
                    onClick={() => confirm(j)}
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
        <Modal title="Delete posting?" close={() => confirm(undefined)}>
          <p>
            Remove {remove.title} at{" "}
            {employer(remove.employerId).organizationName} and recalculate all
            matches?
          </p>
          <div className="actions">
            <Button onClick={() => confirm(undefined)}>Cancel</Button>
            <Button kind="danger" onClick={() => commit(remove, "Deleted")}>
              Delete job
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
function Candidates({ jobs, initial }: { jobs: Job[]; initial?: Job }) {
  const { data } = useApp();
  const [id, change] = useState(initial?.id || jobs[0]?.id),
    [detail, show] = useState("");
  const selected = jobs.find((j) => j.id === id) || jobs[0];
  const rows = selected
    ? data.students
        .map((x) => ({ ...x, r: fit(x, selected) }))
        .sort((a, b) => (b.r.value || 0) - (a.r.value || 0))
    : [];
  const student = rows.find((t) => t.id === detail);
  return (
    <>
      <Heading
        title="Candidate matches"
        sub="Synthetic profiles ranked by weighted skill coverage for one posting. No demographic inputs."
      />
      {selected ? (
        <>
          <Select
            label="Choose posting"
            value={selected.id}
            onChange={change}
            options={jobs.map((j) => [
              j.id,
              j.title +
                " · " +
                employer(j.employerId).organizationName +
                " · " +
                dated(j.postedAt),
            ])}
          />
          <Card title={selected.title} sub={salary(selected)}>
            <Table
              headers={[
                "Rank",
                "Student",
                "Program",
                "Match",
                "Mandatory gaps",
                "Breakdown",
              ]}
            >
              {rows.map((s, i) => (
                <tr key={s.id}>
                  <td>{i + 1}</td>
                  <td>{s.name}</td>
                  <td>{program(s.programId).name}</td>
                  <td>
                    <Tag tone="green">{pct(s.r.value)}</Tag>
                  </td>
                  <td>
                    {s.r.mandatory.map((x) => x.skillId).join(", ") || "None"}
                  </td>
                  <td>
                    <Next onClick={() => show(s.id)}>Review fit</Next>
                  </td>
                </tr>
              ))}
            </Table>
          </Card>
        </>
      ) : (
        <Empty>Publish a job to rank candidates.</Empty>
      )}
      {student && (
        <Modal
          title={student.name + " · " + pct(student.r.value)}
          close={() => show("")}
        >
          <Requirements r={student.r} />
        </Modal>
      )}
    </>
  );
}
function Editor({
  initial,
  save,
}: {
  initial?: Job;
  save: (j: Job, action: string) => void;
}) {
  const { go, advise, guide, notify } = useApp();
  const [job, set] = useState<Job>(
    () =>
      initial ?? {
        ...exampleJob(),
        id: crypto.randomUUID(),
        title: "",
        description: "",
        requirements: [],
        salaryMin: null,
        salaryMax: null,
      },
  );
  const [err, error] = useState(""),
    [review, preview] = useState<Requirement[]>(),
    [source, label] = useState(""),
    [busy, wait] = useState(false);
  const req = job.requirements;
  function patch(change: Partial<Job>) {
    set({ ...job, ...change });
    error("");
  }
  function edit(i: number, change: Partial<Requirement>) {
    patch({
      requirements: req.map((r, k) => (i === k ? { ...r, ...change } : r)),
    });
  }
  async function extract() {
    if (job.description.trim().length < 5)
      return error("Add a description first.");
    wait(true);
    error("");
    const result = await advise({
      task: "extract",
      description: job.description,
    });
    label(result.source);
    preview(result.requirements ?? keywords(job.description));
    wait(false);
  }
  function submit(publish: boolean) {
    const raw = job.title.trim().replace(/\s+/g, " "),
      title = careers.find((c) => c.toLowerCase() === raw.toLowerCase()) || raw;
    if (!title || !job.location.trim() || job.description.trim().length < 10)
      return error(
        "Add a title, location and description of at least 10 characters.",
      );
    if (!job.salaryMin || !job.salaryMax || job.salaryMax < job.salaryMin)
      return error(
        "Enter two positive monthly salaries with the maximum at least equal to the minimum.",
      );
    if (!req.length) return error("Add at least one requirement.");
    const entry = jobSchema.safeParse({
      ...job,
      title,
      location: job.location.trim(),
      status: publish ? "Active" : "Draft",
    });
    if (!entry.success)
      return error(
        entry.error.issues[0]?.message || "Review all requirements.",
      );
    save(entry.data, publish ? "Published" : "Saved draft");
  }
  return (
    <>
      <Heading
        title={initial && !guide ? "Edit posting" : "Create job"}
        sub="Publish an employer signal to update demand and individual matches."
      >
        <Button onClick={() => go("Job postings")}>
          <ArrowLeft />
          All jobs
        </Button>
        <Button
          kind="soft"
          onClick={() => {
            patch({ ...exampleJob(), id: job.id });
            preview(undefined);
            notify("Example requirements loaded");
          }}
        >
          Load example requirements
        </Button>
      </Heading>
      <form
        className="stack"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          submit(true);
        }}
      >
        <Card title="Opportunity details">
          <div className="formgrid">
            <Select
              show
              label="Organization"
              value={job.employerId}
              options={employers.map((e) => [e.id, e.organizationName])}
              onChange={(employerId) => patch({ employerId })}
            />
            <label className="field">
              <span>Job title</span>
              <input
                required
                list="roles"
                value={job.title}
                maxLength={120}
                onChange={(e) => patch({ title: e.target.value })}
                placeholder="Choose or type a role"
              />
              <datalist id="roles">
                {careers.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </datalist>
            </label>
            <Input
              required
              label="Location"
              value={job.location}
              set={(location) => patch({ location })}
            />
            <Select
              show
              label="Employment type"
              value={job.employmentType}
              options={["Full-time", "Part-time", "Contract", "Internship"]}
              onChange={(employmentType) => patch({ employmentType })}
            />
            <Input
              required
              label="Minimum monthly salary"
              type="number"
              min={1}
              max={1e8}
              value={job.salaryMin ?? ""}
              set={(s) => patch({ salaryMin: s ? +s : null })}
            />
            <Input
              required
              label="Maximum monthly salary"
              type="number"
              min={1}
              max={1e8}
              value={job.salaryMax ?? ""}
              set={(s) => patch({ salaryMax: s ? +s : null })}
            />
            <Select
              show
              label="Currency"
              value={job.currency}
              options={["BDT", "USD", "EUR"]}
              onChange={(s) => patch({ currency: s as Job["currency"] })}
            />
          </div>
          <label className="field description">
            <span>Job description</span>
            <textarea
              rows={4}
              maxLength={4000}
              required
              value={job.description}
              onChange={(e) => {
                patch({ description: e.target.value });
                preview(undefined);
              }}
              placeholder="Describe the skills and daily work. Use sample information only."
            />
          </label>
          <Button kind="soft" disabled={busy} onClick={extract}>
            <Sparkles />
            {busy ? "Extracting…" : "Extract skills from description"}
          </Button>
          {review && (
            <div className="callout">
              <b>{source} · Review extracted skills</b>
              {review.length ? (
                <>
                  <div className="row tags">
                    {review.map((r) => (
                      <Tag key={r.skillId}>
                        {r.skillId} · level {r.requiredLevel} · weight{" "}
                        {r.weight}
                        {r.mandatory ? " · required" : ""}
                      </Tag>
                    ))}
                  </div>
                  <Button
                    onClick={() => {
                      patch({ requirements: review });
                      preview(undefined);
                    }}
                  >
                    <Check />
                    Use these requirements
                  </Button>
                </>
              ) : (
                <p>No dictionary skills found. Add requirements below.</p>
              )}
            </div>
          )}
        </Card>
        <Card
          title="Skill requirements"
          sub="Importance is the weight in the score, from 1 (low) to 5 (high)."
        >
          {!req.length && (
            <Empty>
              Add skills manually or extract them from the description.
            </Empty>
          )}
          {req.map((x, i) => (
            <div className="require" key={i}>
              <Select
                show
                label="Required skill"
                value={x.skillId}
                options={skills.map((s) => s.id)}
                onChange={(skillId) => edit(i, { skillId })}
              />
              <div className="field">
                <span>Minimum level</span>
                <LevelSelect
                  value={x.requiredLevel}
                  onChange={(requiredLevel) => edit(i, { requiredLevel })}
                />
              </div>
              <Select
                show
                label="Importance"
                options={["1", "2", "3", "4", "5"]}
                value={String(x.weight)}
                onChange={(s) => edit(i, { weight: +s })}
              />
              <label className="check">
                <input
                  type="checkbox"
                  checked={x.mandatory}
                  onChange={(e) => edit(i, { mandatory: e.target.checked })}
                />
                Mandatory
              </label>
              <Button
                title={"Remove " + x.skillId}
                kind="icon"
                onClick={() =>
                  patch({ requirements: req.filter((_, k) => i !== k) })
                }
              >
                <Trash2 />
              </Button>
            </div>
          ))}
          <Button
            disabled={req.length >= skills.length}
            onClick={() =>
              patch({
                requirements: [
                  ...req,
                  {
                    skillId: skills.find(
                      (s) => !req.some((x) => x.skillId === s.id),
                    )!.id,
                    requiredLevel: 3,
                    weight: 3,
                    mandatory: true,
                  },
                ],
              })
            }
          >
            <Plus />
            Add requirement
          </Button>
          {err && (
            <div className="error" role="alert">
              {err}
            </div>
          )}
          <div className="actions">
            {!guide && (
              <Button onClick={() => submit(false)}>Save as draft</Button>
            )}
            <Button kind="primary" type="submit" disabled={busy}>
              <Send />
              Publish job
            </Button>
          </div>
        </Card>
      </form>
    </>
  );
}
