import test from "node:test";
import assert from "node:assert/strict";
import {
  normalize,
  parseReq,
  parseLevels,
  seed,
  exampleJob,
  type Outcome,
  jobSchema,
  workspace,
  planSchema,
} from "../lib/data";
import {
  score,
  fit,
  active,
  overview,
  readiness,
  alignment,
  coursesFor,
  simulate,
  outcomes,
  csv,
  localPlan,
  keywords,
} from "../lib/engine";

test("Empty requirements are unavailable and no skills earns zero", () => {
  assert.equal(score([], []).value, null);
  assert.equal(score([], [[]]).value, null);
  assert.equal(score([], [parseReq("React45")]).value, 0);
});

test("Weighted partial credit and capped full coverage", () => {
  const req = [parseReq("React44|TS41")];
  const result = score(parseLevels("React2|TS5"), req);
  assert.equal(result.value, 60);
  assert.equal(result.partial[0].skillId, "React");
  assert.equal(result.mandatory.length, 1);
  assert.equal(result.matched[0].skillId, "TypeScript");
  assert.equal(result.gaps[0].priority, 2);
  assert.equal(score(parseLevels("React5|TS5"), req).value, 100);
});

test("Required levels and weights must be integers in range", () => {
  for (const value of [0, 6, 2.5]) {
    const [r] = parseReq("Git33");
    assert.throws(() => score([], [[{ ...r, weight: value }]]));
    assert.throws(() => score([], [[{ ...r, requiredLevel: value }]]));
  }
});

test("Aliases preserve PostgreSQL specificity and deduplicate within jobs only", () => {
  assert.deepEqual(
    [" JS ", "ts", "React.js", "NODE", "power   bi"].map(normalize),
    ["JavaScript", "TypeScript", "React", "Node.js", "Power BI"],
  );
  assert.equal(score(parseLevels("postgres4"), [parseReq("SQL44")]).value, 100);
  assert.equal(score(parseLevels("SQL4"), [parseReq("PostgreSQL44")]).value, 0);
  const d = score(
    [],
    [parseReq("JS23|JavaScript44"), parseReq("js32"), parseReq("React44")],
  );
  assert.equal(d.rows.length, 3);
  assert.equal(d.details[0].count, 2);
  assert.equal(d.details[0].demand, 67);
  assert.equal(d.details[0].required, 4);
  assert.deepEqual(
    keywords("React.js, JS and ts")
      .map((s) => s.skillId)
      .sort(),
    ["JavaScript", "React", "TypeScript"],
  );
});

test("Published jobs change readiness and CSE alignment, unlike drafts or archives", () => {
  const s = seed();
  const j = exampleJob();
  const student = s.students[0];
  const before = readiness(student, active(s));
  assert.ok(before.value !== null && before.value >= 55 && before.value <= 75);
  const old = overview(s, "cse");
  s.jobs.push(j);
  assert.equal(active(s).length, s.jobs.length - 1);
  assert.equal(readiness(student, active(s)).value, before.value);
  j.status = "Active";
  const after = readiness(student, active(s));
  assert.notEqual(after.value, before.value);
  assert.notEqual(after.value, fit(student, j).value);
  assert.notEqual(overview(s, "cse").report.value, old.report.value);
  assert.equal(overview(s, "cse").jobs.length, old.jobs.length + 1);
  assert.ok(planSchema.safeParse(localPlan(student.targetRole, after)).success);
  j.status = "Archived";
  assert.equal(readiness(student, active(s)).value, before.value);
});

test("Preview is isolated and applying it persists the same improvement, leaving student skills intact", () => {
  const s = seed();
  const before = structuredClone(s);
  const proposed = simulate(s.courses, "CSE201", parseLevels("TS4"));
  assert.deepEqual(s, before);
  const projected = alignment(
    proposed.filter((c) => c.programId === "cse"),
    active(s, "cse"),
  );
  assert.ok(projected.value! > overview(s, "cse").report.value!);
  const applied = workspace.parse(
    JSON.parse(JSON.stringify({ ...s, courses: proposed })),
  );
  assert.equal(overview(applied, "cse").report.value, projected.value);
  assert.deepEqual(applied.students, before.students);
  assert.deepEqual(coursesFor(applied, "ds"), coursesFor(before, "ds"));
});

test("Unknown statuses, unknown fields and unreported salary are excluded from their own denominators", () => {
  const sample: Outcome = {
    ...seed().outcomes[0],
    employmentStatus: "Employed",
    monthlySalary: 40000,
    fieldRelated: true,
    monthsToEmployment: 0,
  };
  const stats = outcomes([
    sample,
    {
      ...sample,
      monthlySalary: 60000,
      fieldRelated: null,
      monthsToEmployment: 4,
    },
    {
      ...sample,
      monthlySalary: null,
      fieldRelated: false,
      monthsToEmployment: null,
    },
    { ...sample, employmentStatus: "Unknown" },
    { ...sample, employmentStatus: "Seeking work" },
  ]);
  assert.equal(stats.unknown, 1);
  assert.equal(stats.rate, 75);
  assert.equal(stats.related, 50);
  assert.equal(stats.median, 50000);
  assert.equal(stats.months, 2);
  assert.equal(
    outcomes([{ ...sample, employmentStatus: "Unknown" }]).rate,
    null,
  );
  assert.equal(outcomes([]).median, null);
});

test("CSV handles quotes, commas, line breaks and formula prefixes", () => {
  assert.equal(
    csv([
      ['a"b', "x,y", "a\nb", null],
      ["=1", "  +5", "@a", "-4"],
    ]),
    '"a""b","x,y","a\nb",""\r\n"\'=1","\'  +5","\'@a","\'-4"',
  );
});

test("Invalid stored workspaces, salary ranges and duplicate skills fail validation", () => {
  assert.equal(workspace.safeParse({ version: 0 }).success, false);
  assert.equal(
    jobSchema.safeParse({ ...exampleJob(), salaryMin: 100000, salaryMax: 100 })
      .success,
    false,
  );
  assert.equal(
    jobSchema.safeParse({
      ...exampleJob(),
      requirements: parseReq("TS33|TypeScript34"),
    }).success,
    false,
  );
});
