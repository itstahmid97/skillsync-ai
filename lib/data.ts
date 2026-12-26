import { z } from "zod";
export const institution = {
  id: "mut",
  name: "Meridian University of Technology",
  location: "Dhaka, Bangladesh",
};
export const careers = [
  "Frontend Developer",
  "Backend Developer",
  "Full Stack Developer",
  "Data Analyst",
  "Data Scientist",
  "AI Engineer",
  "Cloud Engineer",
  "UI/UX Designer",
  "Digital Marketing Specialist",
  "Business Analyst",
  "Embedded Systems Engineer",
  "Automation Engineer",
];
export const programs = [
  [
    "cse",
    "Computer Science and Engineering",
    "Computing",
    "Software systems and web development",
    "0 1 2 5 6 7",
  ],
  [
    "ds",
    "Data Science",
    "Computing",
    "Statistical modeling and intelligent systems",
    "3 4 5",
  ],
  [
    "bba",
    "Business Administration",
    "Business",
    "Management and operations",
    "9 8 3",
  ],
  [
    "eee",
    "Electrical and Electronic Engineering",
    "Engineering",
    "Hardware and control systems",
    "10 11 6",
  ],
  [
    "dm",
    "Digital Marketing",
    "Business",
    "Campaign strategy and creative media",
    "8 7",
  ],
  [
    "is",
    "Information Systems",
    "Computing",
    "Enterprise data and systems",
    "9 3 1 6 2",
  ],
].map(([id, name, department, description, roles]) => ({
  id,
  institutionId: "mut",
  name,
  department,
  description,
  roles: roles.split(" ").map((i) => careers[+i]),
}));
export const program = (id: string) => programs.find((p) => p.id === id)!;
const groups = {
  Development:
    "HTML|CSS|JavaScript|TypeScript|React|Next.js|Node.js|Python|SQL|Git|Automated Testing|APIs|Accessibility|Java|PostgreSQL|C++",
  Data: "Excel|Power BI|Machine Learning|Statistics|Data Visualization|Pandas|TensorFlow|Deep Learning|Tableau|Data Modeling",
  Infrastructure: "Docker|AWS|Kubernetes|Linux|CI/CD|Cybersecurity|Networking",
  Design: "Figma|User Research|Prototyping|Design Systems",
  Business:
    "SEO|Google Analytics|Content Strategy|Social Media|Copywriting|Market Research|Financial Analysis|Project Management|Agile|Requirements Analysis",
  Engineering: "MATLAB|Circuit Design|Microcontrollers|IoT|PLC|Robotics",
  Professional:
    "Communication|Leadership|Teamwork|Problem Solving|Presentation|Critical Thinking",
};
const aliases: Record<string, string[]> = {
  JavaScript: ["JS", "ecmascript"],
  TypeScript: ["ts"],
  React: ["React.js", "reactjs"],
  "Node.js": ["node", "nodejs"],
  "Next.js": ["nextjs"],
  PostgreSQL: ["postgres"],
  "Automated Testing": [
    "testing",
    "jest",
    "playwright",
    "test automation",
    "unit tests",
    "cypress",
  ],
  "Machine Learning": ["ml"],
  "Power BI": ["powerbi"],
  AWS: ["amazon web services"],
  APIs: ["REST", "API", "RESTful"],
  "CI/CD": ["cicd"],
  "Problem Solving": ["problem-solving"],
  "Google Analytics": ["GA4"],
};
const key = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
export const skills = Object.entries(groups).flatMap(([category, list]) =>
  list
    .split("|")
    .map((name) => ({
      name,
      id: name,
      category,
      aliases: aliases[name] ?? [],
    })),
);
const dictionary = new Map(
  skills.flatMap((s) =>
    [s.name, ...s.aliases].map((a) => [key(a), s.id] as const),
  ),
);
export const normalize = (s: string) => dictionary.get(key(s)) ?? s.trim();
export const levels = [
  "None",
  "Beginner",
  "Basic",
  "Intermediate",
  "Advanced",
  "Expert",
];
const skillId = z
  .string()
  .transform(normalize)
  .refine((s) => skills.some((x) => x.id === s));
const rank = z.number().int().min(1).max(5);
export const requirement = z.object({
  skillId,
  requiredLevel: rank,
  weight: rank,
  mandatory: z.boolean(),
});
export const proficiency = z.object({
  skillId,
  level: z.number().int().min(0).max(5),
});
const id = z.string().min(1).max(120),
  programId = id.refine((s) => programs.some((p) => p.id === s));
export const courseSchema = z.object({
  id,
  programId,
  title: id,
  code: id,
  semester: z.number().int(),
  coveredSkills: z.array(proficiency),
  credits: z.number(),
});
const studentSchema = z.object({
  id,
  name: id,
  programId,
  graduationYear: z.number().int(),
  targetRole: id,
  skills: z.array(proficiency),
  completedTasks: z.array(id),
  savedJobs: z.array(id),
});
export const employers = [
  ["Bengal Stack", "Software", "Dhaka"],
  ["Padma Analytics", "Data services", "Dhaka"],
  ["KitePay Labs", "Fintech", "Dhaka"],
  ["Meghna Controls", "Manufacturing", "Chattogram"],
  ["Orchid Interactive", "Creative media", "Dhaka"],
  ["DeltaCart", "E-commerce", "Remote"],
  ["Sonar Systems", "Software", "Sylhet"],
  ["Riverline Networks", "Telecom", "Dhaka"],
].map(([organizationName, industry, location], i) => ({
  id: "e" + i,
  organizationName,
  industry,
  location,
}));
export const employer = (id: string) => employers.find((e) => e.id === id)!;
const salary = z.number().finite().positive().max(1e8).nullable();
export const jobSchema = z
  .object({
    id,
    employerId: id.refine((s) => employers.some((e) => e.id === s)),
    title: id,
    location: id,
    employmentType: id,
    description: z.string().trim().min(10).max(4000),
    requirements: z.array(requirement).min(1).max(60),
    salaryMin: salary,
    salaryMax: salary,
    currency: z.enum(["BDT", "USD", "EUR"]),
    status: z.enum(["Active", "Draft", "Archived"]),
    postedAt: z.iso.datetime(),
    source: z.literal("Demo"),
    sourceUrl: z.string(),
  })
  .refine(
    (j) =>
      j.salaryMin === null ||
      j.salaryMax === null ||
      j.salaryMin <= j.salaryMax,
    { message: "Maximum salary must be at least the minimum." },
  )
  .refine(
    (j) =>
      new Set(j.requirements.map((r) => r.skillId)).size ===
      j.requirements.length,
    { message: "Each skill can only appear once." },
  );
export const statuses = [
  "Employed",
  "Seeking work",
  "Further study",
  "Unknown",
] as const;
export const outcomeSchema = z.object({
  id,
  programId,
  graduationYear: z.number().int().min(1990).max(new Date().getFullYear()),
  employmentStatus: z.enum(statuses),
  role: z.string().max(120),
  employer: z.string().max(120),
  monthlySalary: salary,
  currency: z.literal("BDT"),
  fieldRelated: z.boolean().nullable(),
  monthsToEmployment: z.number().min(0).max(480).nullable(),
});
export const planSchema = z
  .object({
    title: id,
    summary: z.string().min(1).max(700),
    weeks: z
      .array(
        z.object({
          number: z.number().int().min(1).max(4),
          focus: id,
          objectives: z.array(z.string()).min(1),
          exercises: z.array(z.string()).min(1),
          hours: z.number().int().min(1).max(60),
          project: z.string().min(2),
          skills: z.array(skillId).min(1),
        }),
      )
      .length(4),
  })
  .refine((p) => p.weeks.every((week, i) => week.number === i + 1));
const roadmapSchema = z.object({
  id,
  studentId: id,
  targetRole: id,
  milestones: planSchema,
  completedItems: z.array(id),
  createdAt: z.iso.datetime(),
  source: id,
});
const activity = z.object({
  id,
  timestamp: z.iso.datetime(),
  action: id,
  entityType: id,
  entityId: id,
  description: z.string().max(500),
  role: id,
});
export const externalSchema = z.object({
  id,
  title: z.string(),
  company: z.string(),
  location: z.string(),
  industry: z.string(),
  postedAt: z.iso.datetime(),
  sourceUrl: z.string().regex(/^https:\/\/remotive\.com\//),
  skills: z.array(skillId),
});
export const workspace = z
  .object({
    version: z.literal(1),
    anchor: z.iso.datetime(),
    jobs: z.array(jobSchema),
    courses: z.array(courseSchema).min(1),
    students: z.array(studentSchema).min(1),
    outcomes: z.array(outcomeSchema),
    roadmaps: z.array(roadmapSchema),
    activity: z.array(activity),
    external: z.array(externalSchema),
    synced: z.string(),
  })
  .refine(
    (s) =>
      programs.every(
        (p) =>
          s.courses.some((c) => c.programId === p.id) &&
          s.students.some((x) => x.programId === p.id),
      ) && s.students[0].id === "s0",
  );
export type Store = z.infer<typeof workspace>;
export type Job = z.infer<typeof jobSchema>;
export type Requirement = z.infer<typeof requirement>;
export type Level = z.infer<typeof proficiency>;
export type Course = z.infer<typeof courseSchema>;
export type Student = z.infer<typeof studentSchema>;
export type Outcome = z.infer<typeof outcomeSchema>;
export type Plan = z.infer<typeof planSchema>;
export type Roadmap = z.infer<typeof roadmapSchema>;
export const parseLevels = (source: string): Level[] =>
  source
    .split("|")
    .map((s) => ({ skillId: normalize(s.slice(0, -1)), level: +s.slice(-1) }));
export const parseReq = (source: string): Requirement[] =>
  source
    .split("|")
    .map((s) => ({
      skillId: normalize(s.slice(0, -2)),
      requiredLevel: +s.slice(-2, -1),
      weight: +s.slice(-1),
      mandatory: +s.slice(-1) >= 4,
    }));
const courseList = [
  [
    "Frontend Development:HTML4|CSS4|JS4|React2|Accessibility2",
    "Software Engineering:Git4|Teamwork4|Agile3|Problem Solving4|Communication3",
    "Database Systems:SQL4|Data Modeling3|Postgres3",
    "Backend Development:Node4|APIs4|Python3|Java3",
    "Cloud Computing:AWS2|Linux3|Docker2|Networking3",
    "Artificial Intelligence:ML3|Python4|Statistics3",
  ],
  [
    "Data Programming:Python4|Pandas3|Git3",
    "Probability and Statistics:Statistics4|Critical Thinking4",
    "Applied Machine Learning:ML4|TensorFlow2|Deep Learning2",
    "Data Communication:Data Visualization4|Communication4|Presentation4|Tableau2",
    "Data Warehousing:SQL4|Excel4|Data Modeling4|Power BI2",
  ],
  [
    "Organizational Behavior:Leadership4|Teamwork4|Communication4",
    "Finance:Financial Analysis4|Excel4",
    "Marketing Principles:Market Research4|Social Media3|SEO2",
    "Business Intelligence:Power BI2|Data Visualization3|Statistics3",
    "Operations:Project Management3|Problem Solving4|Requirements Analysis3",
  ],
  [
    "Digital Systems:Microcontrollers4|C++3|Circuit Design4",
    "Control Theory:MATLAB4|Robotics3|PLC2",
    "Industrial Networks:Networking4|IoT3|Linux3",
    "Engineering Computing:Python3|Git2|Problem Solving4",
    "Capstone Design:Teamwork4|Communication4|Leadership3",
  ],
  [
    "Search Marketing:SEO4|Google Analytics2",
    "Brand Strategy:Content Strategy4|Market Research3",
    "Copy and Creative:Copywriting4|Figma3|Prototyping3",
    "Social Campaigns:Social Media4|Communication4|Teamwork3",
    "Audience Analytics:Excel3|User Research3|Data Visualization3",
  ],
  [
    "Enterprise Databases:SQL4|Data Modeling4|Excel3",
    "Systems Analysis:Requirements Analysis4|Communication4|Project Management3|Agile3",
    "Web Systems:JS3|HTML3|CSS3|Node3|APIs3|Git3",
    "Information Security:Cybersecurity4|Networking3|Linux3|AWS2",
    "Management Analytics:Power BI3|Data Visualization3|Problem Solving4|Python3",
  ],
];
const jobSpecs: [number, number, string][] = [
  [
    0,
    0,
    "HTML33|CSS33|JS45|Git32|React45|TS44|Automated Testing33|Communication32",
  ],
  [
    0,
    2,
    "JS45|CSS43|Git32|React45|TypeScript34|HTML33|Communication33|Automated Testing32",
  ],
  [
    0,
    6,
    "JS35|HTML33|CSS33|Git33|React44|Communication33|TS44|Accessibility22",
  ],
  [1, 0, "Node45|SQL44|Docker34|APIs44|TS34|Git33|Communication32"],
  [1, 2, "Python45|PostgreSQL44|Docker34|APIs44|AWS33|Git33|Problem Solving33"],
  [
    2,
    5,
    "React45|TS44|Node34|Next.js35|SQL33|Git33|Automated Testing34|Teamwork32",
  ],
  [2, 6, "JS45|React44|Next.js44|SQL33|Node44|Docker33|Communication33"],
  [
    3,
    1,
    "SQL45|Power BI45|Excel44|Data Visualization44|Communication33|Python33",
  ],
  [3, 2, "SQL45|Power BI44|Excel35|Statistics34|Python34|Communication43"],
  [
    3,
    5,
    "SQL45|Tableau44|Excel34|Data Visualization45|Python33|Presentation33",
  ],
  [4, 1, "Python45|SQL44|ML45|Statistics45|Pandas44|Communication33|Git33"],
  [
    4,
    2,
    "Python45|SQL45|ML45|Statistics34|TensorFlow34|Data Visualization33|AWS33",
  ],
  [
    5,
    6,
    "Python45|ML45|Deep Learning45|TensorFlow44|Docker34|Git33|Communication32",
  ],
  [5, 1, "Python45|ML45|Deep Learning44|AWS44|Docker34|APIs33|SQL33"],
  [6, 7, "AWS45|Docker45|Kubernetes44|Linux44|CI/CD34|Git33|Networking33"],
  [6, 0, "AWS45|Docker45|Kubernetes35|Python34|Linux34|Git33|Communication33"],
  [
    7,
    4,
    "Figma45|Prototyping44|User Research45|Design Systems34|Communication43|Accessibility33",
  ],
  [7, 5, "Figma45|Prototyping45|User Research44|Design Systems44|Teamwork33"],
  [
    8,
    4,
    "SEO45|Google Analytics45|Content Strategy44|Social Media44|Communication34|Copywriting33",
  ],
  [
    8,
    5,
    "SEO44|Google Analytics45|Social Media45|Market Research33|Excel33|Data Visualization34",
  ],
  [
    9,
    2,
    "Requirements Analysis45|SQL34|Excel44|Power BI44|Communication45|Agile33",
  ],
  [
    9,
    7,
    "Requirements Analysis45|Project Management44|Power BI45|Communication44|Excel44|Leadership33",
  ],
  [
    10,
    3,
    "Microcontrollers45|Circuit Design45|C++45|IoT34|Git33|Problem Solving34",
  ],
  [11, 3, "PLC45|Robotics44|MATLAB44|Python33|Communication34|Teamwork33"],
];
export function exampleJob(): Job {
  return {
    id: "guided-frontend",
    title: careers[0],
    employerId: "e0",
    employmentType: "Full-time",
    location: "Dhaka",
    salaryMin: 65000,
    salaryMax: 95000,
    currency: "BDT",
    description:
      "Build accessible dashboards with advanced React and TypeScript at Bengal Stack. Own automated testing with Playwright. Review JavaScript components with the product team.",
    requirements: parseReq("TS45|React45|Automated Testing45|JS44"),
    source: "Demo",
    sourceUrl: "",
    postedAt: new Date().toISOString(),
    status: "Draft",
  };
}
export function seed(date = new Date()): Store {
  const anchor = date.toISOString(),
    ago = (days: number) =>
      new Date(date.getTime() - days * 86400000).toISOString();
  const courses = courseList.flatMap((ls, i) =>
    ls.map((line, j) => {
      const [title, src] = line.split(":");
      const programId = programs[i].id,
        code = programId.toUpperCase() + (201 + j * 50);
      return {
        id: code,
        code,
        programId,
        title,
        semester: 3 + j,
        credits: 3,
        coveredSkills: parseLevels(src),
      };
    }),
  );
  const jobs = jobSpecs.map(([ri, ei, src], i): Job => {
    const e = employers[ei],
      requirements = parseReq(src),
      low = (42 + ((i * 13) % 43)) * 1000;
    return {
      id: "j" + i,
      title: careers[ri],
      employerId: e.id,
      employmentType: i % 7 === 5 ? "Contract" : "Full-time",
      location: e.location,
      salaryMin: low,
      salaryMax: low + 30000,
      currency: "BDT",
      description:
        "Join " +
        e.organizationName +
        " in " +
        e.industry.toLowerCase() +
        ". Deliver team projects using " +
        requirements
          .slice(0, 3)
          .map((r) => r.skillId)
          .join(", ") +
        " and document your decisions.",
      requirements,
      source: "Demo",
      sourceUrl: "",
      postedAt: ago(1 + ((i * 37) % 117)),
      status: "Active",
    };
  });
  const names =
    "Ayesha Rahman|Nafis Hossain|Anika Hasan|Tahsin Ahmed|Tuba Noor|Rafi Islam|Sabrina Amin|Ishraq Karim|Aritra Das|Zarin Khan|Tanvir Ali|Safwan Kabir|Nusrat Jahan|Arafat Alam|Pritha Dey|Sadia Akter|Mahin Iqbal|Sumaiya Sultana|Fahim Ahmed|Rumana Haque|Hasib Hasan|Arif Khan|Nadia Tasnim|Arpa Saha|Farhan Rahman|Tania Akhter|Asif Chowdhury|Tamim Karim|Mithila Roy|Rahat Hossain".split(
      "|",
    );
  const students = names.map((name, i) => {
    const p = programs[i % 6],
      targetRole = p.roles[Math.floor(i / 6) % p.roles.length],
      spec = jobs.find((j) => j.title === targetRole)!;
    return {
      id: "s" + i,
      name,
      programId: p.id,
      graduationYear: date.getFullYear() + 1 + (i % 2),
      targetRole,
      skills:
        i === 0
          ? parseLevels("HTML4|CSS4|JS4|Git3|React1|Communication4")
          : spec.requirements
              .filter((_, k) => (k + i) % 6 !== 0)
              .map(({ skillId }, k) => ({
                skillId,
                level: 2 + ((k * 7 + i) % 3),
              })),
      completedTasks: [],
      savedJobs: [],
    };
  });
  const outcomes = Array.from({ length: 90 }, (_, i): Outcome => {
    const p = programs[i % 6],
      n = (i * 17) % 90,
      employmentStatus = statuses[n < 67 ? 0 : n < 76 ? 1 : n < 82 ? 2 : 3],
      hired = employmentStatus === "Employed",
      related = i % 7 !== 0;
    return {
      id: "g" + (1001 + i),
      programId: p.id,
      graduationYear: date.getFullYear() - Math.floor(i / 30),
      employmentStatus,
      role: hired
        ? related
          ? p.roles[n % p.roles.length]
          : "Account Executive"
        : "",
      employer: hired ? employers[n % 8].organizationName : "",
      monthlySalary: hired && i % 9 ? 32000 + (n % 30) * 1500 : null,
      monthsToEmployment: hired ? 1 + (n % 6) : null,
      currency: "BDT",
      fieldRelated: hired && i % 15 ? related : null,
    };
  });
  const activity = jobs
    .map((j) => ({
      id: "a" + j.id,
      entityId: j.id,
      entityType: "job",
      timestamp: j.postedAt,
      action: "Published",
      role: j.title,
      description:
        employer(j.employerId).organizationName + " published " + j.title,
    }))
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  return workspace.parse({
    version: 1,
    anchor,
    jobs,
    students,
    outcomes,
    activity,
    courses,
    roadmaps: [],
    external: [],
    synced: "",
  });
}
