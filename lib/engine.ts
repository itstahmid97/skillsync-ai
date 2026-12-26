import {
  normalize,
  skills,
  programs,
  program,
  employer,
  type Job,
  type Requirement,
  type Level,
  type Course,
  type Store,
  type Student,
  type Outcome,
  type Plan,
} from "./data";
export const uniq = <T>(a: T[]) => [...new Set(a)];
export const pct = (n: number | null) => (n === null ? "—" : n + "%");
export const ratio = (n: number, d: number) =>
  d ? Math.round((100 * n) / d) : null;
export function mean(ns: (number | null)[]) {
  const xs = ns.filter((x) => x !== null);
  return xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null;
}
export const round = (n: number | null) => (n === null ? null : Math.round(n));
export function dedupe(rs: Requirement[]) {
  const map = new Map<string, Requirement>();
  for (const r of rs) {
    if (
      ![r.weight, r.requiredLevel].every(
        (n) => Number.isInteger(n) && n >= 1 && n <= 5,
      )
    )
      throw Error("Levels and weights must be between 1 and 5.");
    const skillId = normalize(r.skillId),
      old = map.get(skillId);
    map.set(skillId, {
      skillId,
      weight: Math.max(r.weight, old?.weight || 0),
      requiredLevel: Math.max(r.requiredLevel, old?.requiredLevel || 0),
      mandatory: r.mandatory || !!old?.mandatory,
    });
  }
  return [...map.values()];
}
export function maxLevels(entries: Level[]) {
  const map = new Map<string, number>();
  for (const s of entries) {
    const id = normalize(s.skillId);
    map.set(id, Math.max(s.level, map.get(id) || 0));
    if (id === "PostgreSQL")
      map.set("SQL", Math.max(s.level, map.get("SQL") || 0));
  }
  return [...map].map(([skillId, level]) => ({ skillId, level }));
}
export function score(ls: Level[], sets: Requirement[][]) {
  const prof = new Map(maxLevels(ls).map((l) => [l.skillId, l.level]));
  const rows = sets.flatMap(dedupe).map((r) => {
    const level = prof.get(r.skillId) ?? 0,
      coverage = Math.min(level / r.requiredLevel, 1);
    return { ...r, level, coverage, priority: r.weight * (1 - coverage) };
  });
  const weight = rows.reduce((s, r) => s + r.weight, 0),
    value = ratio(
      rows.reduce((s, r) => s + r.weight * r.coverage, 0),
      weight,
    );
  const details = uniq(rows.map((r) => r.skillId))
    .map((skillId) => {
      const group = rows.filter((r) => r.skillId === skillId),
        gaps = group.filter((r) => r.coverage < 1),
        count = group.length;
      return {
        skillId,
        count,
        level: group[0].level,
        required: Math.max(...group.map((g) => g.requiredLevel)),
        mandatory: gaps.some((r) => r.mandatory),
        priority: gaps.reduce((s, r) => s + r.priority, 0),
        unmet: gaps.length,
        demand: ratio(count, sets.length)!,
        coverage: ratio(
          group.reduce((s, r) => s + r.coverage, 0),
          sets.length,
        )!,
        satisfied: ratio(
          group.reduce((s, r) => s + r.coverage, 0),
          count,
        )!,
      };
    })
    .sort((a, b) => b.count - a.count || b.priority - a.priority);
  const gaps = details
    .filter((d) => d.unmet)
    .sort((a, b) => b.priority - a.priority || b.count - a.count);
  return {
    value,
    rows,
    details,
    gaps,
    matched: details.filter((d) => !d.unmet),
    partial: gaps.filter((d) => d.level),
    missing: gaps.filter((d) => !d.level),
    mandatory: gaps.filter((d) => d.mandatory),
    unmet: rows.filter((r) => r.coverage < 1).length,
    jobs: sets.length,
  };
}
export type Analysis = ReturnType<typeof score>;
export const relevant = (j: Job, p: string) =>
  !p ||
  program(p).roles.includes(j.title) ||
  (!programs.some((x) => x.roles.includes(j.title)) &&
    program(p).roles.some((role) =>
      role
        .split(" ")
        .some(
          (w) =>
            !["Developer", "Engineer", "Analyst"].includes(w) &&
            j.title.toLowerCase().includes(w.toLowerCase()),
        ),
    ));
export const active = (
  s: Store,
  p = "",
  role = "",
  days = 0,
  asOf = new Date(),
) =>
  s.jobs.filter(
    (j) =>
      j.status === "Active" &&
      (!role || j.title === role) &&
      (!p ||
        relevant(j, p) ||
        s.students.some(
          (x) => x.programId === p && x.targetRole === j.title,
        )) &&
      (!days || Date.parse(j.postedAt) >= asOf.getTime() - days * 864e5),
  );
export const coursesFor = (s: Store, p: string) =>
  s.courses.filter((c) => !p || c.programId === p);
export const alignment = (courses: Course[], jobs: Job[]) =>
  score(
    courses.flatMap((c) => c.coveredSkills),
    jobs.map((j) => j.requirements),
  );
export const readiness = (student: Student, jobs: Job[]) =>
  score(
    student.skills,
    jobs
      .filter((j) => j.title === student.targetRole)
      .map((j) => j.requirements),
  );
export const fit = (student: Student, job: Job) =>
  score(student.skills, [job.requirements]);
export const simulate = (courses: Course[], id: string, add: Level[]) =>
  courses.map((c) =>
    c.id === id
      ? {
          ...c,
          coveredSkills: [
            ...c.coveredSkills.filter(
              (l) => !add.some((a) => a.skillId === l.skillId),
            ),
            ...add.map((x) => ({ ...x })),
          ],
        }
      : c,
  );
export function outcomes(xs: Outcome[]) {
  const hired = xs.filter((x) => x.employmentStatus === "Employed"),
    known = xs.filter((x) => x.employmentStatus !== "Unknown"),
    fields = hired.filter((x) => x.fieldRelated !== null),
    salaries = hired
      .filter((x) => x.currency === "BDT")
      .map((x) => x.monthlySalary)
      .filter((x): x is number => x !== null && x > 0)
      .sort((a, b) => a - b),
    times = hired
      .map((x) => x.monthsToEmployment)
      .filter((x): x is number => x !== null && x >= 0),
    n = salaries.length;
  return {
    count: xs.length,
    hired: hired.length,
    known: known.length,
    unknown: xs.length - known.length,
    rate: ratio(hired.length, known.length),
    related: ratio(fields.filter((x) => x.fieldRelated).length, fields.length),
    fields: fields.length,
    median: n
      ? mean([salaries[Math.floor((n - 1) / 2)], salaries[Math.floor(n / 2)]])
      : null,
    salaries: n,
    months: mean(times),
    times: times.length,
  };
}
export function overview(s: Store, p = "", days = 0) {
  const jobs = active(s, p, "", days),
    students = s.students.filter((t) => !p || t.programId === p),
    scores = students
      .map((t) => readiness(t, jobs).value)
      .filter((v) => v !== null),
    report = alignment(coursesFor(s, p), jobs),
    graduates = outcomes(s.outcomes.filter((o) => !p || o.programId === p));
  return {
    jobs,
    report,
    graduates,
    ready: round(mean(scores)),
    students: scores.length,
    companies: uniq(jobs.map((j) => j.employerId)).length,
  };
}
export function keywords(text: string) {
  const s = " " + text.toLowerCase().replace(/\s+/g, " ") + " ";
  return skills
    .filter((k) =>
      [k.name, ...k.aliases].some((word) =>
        s
          .split(word.toLowerCase())
          .some(
            (part, i, parts) =>
              i < parts.length - 1 &&
              !/[a-z0-9]$/.test(part) &&
              !/^[a-z0-9]/.test(parts[i + 1]),
          ),
      ),
    )
    .map((k) => ({
      skillId: k.id,
      weight: 3,
      requiredLevel: 3,
      mandatory: false,
    }));
}
export function localPlan(role: string, r: Analysis): Plan {
  const focus = (r.gaps.length ? r.gaps : r.details).map((s) => s.skillId);
  const project =
    role.includes("Developer") || role.includes("Designer")
      ? "an accessible vacancy board with filters"
      : role.includes("Marketing")
        ? "a launch campaign with a measurement plan"
        : /Embedded|Automation/.test(role)
          ? "a sensor monitoring prototype"
          : role.includes("Cloud")
            ? "a reproducible application deployment"
            : "a graduate placement dashboard from sample records";
  const actions: Record<string, string> = {
    TypeScript:
      "Define a typed Job interface and validate three sample records.",
    React:
      "Build a controlled search input and split results into reusable components.",
    "Automated Testing":
      "Write Playwright checks for a valid query, no results and a reset.",
    SQL: "Write a grouped query with a join and check it by hand.",
    Python: "Clean a small dataset and log unexpected inputs.",
    AWS: "Diagram permissions, storage and failure recovery before deploying.",
    Communication:
      "Record a two-minute stakeholder walkthrough and collect feedback.",
  };
  return {
    title: role + " practice plan",
    summary:
      "Build " +
      project +
      ". Reassess your skills after reviewing the evidence.",
    weeks: Array.from({ length: 4 }, (_, i) => {
      const skill = focus[i % focus.length] || "Communication";
      return {
        number: i + 1,
        focus: skill,
        skills: [skill],
        objectives: [
          [
            "Explain the foundations of ",
            "Build a feature using ",
            "Test the limits of ",
            "Demonstrate independent work in ",
          ][i] +
            skill +
            ".",
        ],
        exercises: [
          actions[skill] ||
            "Use " +
              skill +
              " to complete a small part of the project. Explain one trade-off and review it with a peer.",
        ],
        hours: [4, 6, 5, 6][i],
        project:
          ["Outline ", "Prototype ", "Test ", "Publish a case study for "][i] +
          project +
          ".",
      };
    }),
  };
}
export function localAdvice(r: Analysis, role: string) {
  const gap = r.gaps[0];
  if (!r.jobs)
    return "There are no active postings for this target. Choose another role to compare requirements.";
  if (!gap)
    return "All listed skills meet the current requirements. Document your work in a portfolio and ask a peer to review it.";
  return (
    "Start with " +
    gap.skillId +
    ". " +
    gap.unmet +
    " of " +
    r.jobs +
    " " +
    role +
    " postings ask for more than level " +
    gap.level +
    ". Aim for level " +
    gap.required +
    " of 5. " +
    localPlan(role, r).weeks[0].exercises[0]
  );
}
export const context = (
  r: Analysis,
  role: string,
  jobs: Job[],
  courses: Course[],
) => ({
  role,
  score: r.value,
  postings: r.jobs,
  skills: r.details
    .slice(0, 18)
    .map((d) => [d.skillId, d.level, d.required, d.count]),
  priority: r.gaps.slice(0, 8).map((d) => d.skillId),
  mandatoryGaps: r.mandatory.map((d) => d.skillId),
  employers: jobs
    .slice(0, 6)
    .map((j) => employer(j.employerId).organizationName),
  courses: courses
    .slice(0, 7)
    .map((c) => [
      c.title,
      c.coveredSkills.map((x) => x.skillId + " " + x.level).join(", "),
    ]),
});
export function csv(rows: unknown[][]) {
  return rows
    .map((row) =>
      row
        .map((x) => {
          const s = String(x ?? "");
          return (
            '"' +
            (/^(?:\s*[=+@-]|[\t\r\n])/.test(s) ? "'" : "") +
            s.replaceAll('"', '""') +
            '"'
          );
        })
        .join(","),
    )
    .join("\r\n");
}
