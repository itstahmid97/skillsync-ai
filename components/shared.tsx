"use client";
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import {
  ChevronDown,
  X,
  ArrowRight,
  Info,
  Plus,
  Trash2,
  Check,
  type LucideIcon,
} from "lucide-react";
import {
  type Store,
  type Student,
  type Level,
  type Job,
  type Plan,
  type Requirement,
  skills,
  programs,
  levels,
  careers,
  normalize,
} from "@/lib/data";
import { type Analysis, pct, uniq } from "@/lib/engine";
export type View =
  | "Overview"
  | "Market intelligence"
  | "Curriculum"
  | "Impact simulator"
  | "Graduate outcomes"
  | "My progress"
  | "Job matches"
  | "Learning roadmap"
  | "Career coach"
  | "Job postings"
  | "Candidate matches"
  | "Edit posting";
export type Guide = {
  step: number;
  old: number | null;
  student: number | null;
  count: number;
  after?: number | null;
};
export type Source = "Groq AI" | "Local analysis";
type Session = {
  data: Store;
  update: (patch: Partial<Store>, note?: string, impact?: boolean) => void;
  notify: (s: string) => void;
  go: (v: View) => void;
  view: View;
  student: Student;
  selectStudent: (id: string) => void;
  editStudent: (patch: Partial<Student>, note?: string) => void;
  p: string;
  role: string;
  days: number;
  scope: (p: string, r?: string, d?: number) => void;
  simulateSkill: (p: string, r?: string, skill?: string, d?: number) => void;
  suggestion: string;
  editJob: (j?: Job) => void;
  job?: Job;
  guide?: Guide;
  advance: (n: number, after?: number | null) => void;
  advise: (
    input: unknown,
  ) => Promise<{
    answer?: string;
    plan?: Plan;
    requirements?: Requirement[];
    source: Source;
  }>;
  ai: string;
};
export const AppContext = createContext<Session | null>(null);
export function useApp() {
  return useContext(AppContext)!;
}
export function Button({
  onClick,
  children,
  kind = "",
  disabled = false,
  title,
  type = "button",
  className = "",
}: {
  children: ReactNode;
  onClick?: () => void;
  kind?: string;
  disabled?: boolean;
  title?: string;
  type?: "submit" | "button";
  className?: string;
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      title={title}
      aria-label={title}
      onClick={onClick}
      className={"btn " + kind + " " + className}
    >
      {children}
    </button>
  );
}
export function Next({
  onClick,
  children,
}: {
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <Button kind="link" onClick={onClick}>
      {children} <ArrowRight size={15} />
    </Button>
  );
}
export function Card({
  title,
  sub,
  extra,
  children,
  cls = "",
}: {
  title?: ReactNode;
  sub?: ReactNode;
  extra?: ReactNode;
  children: ReactNode;
  cls?: string;
}) {
  return (
    <section className={"card " + cls}>
      {(title || extra) && (
        <div className="between cardhead">
          <div>
            <h2>{title}</h2>
            {sub && <p>{sub}</p>}
          </div>
          {extra}
        </div>
      )}
      {children}
    </section>
  );
}
export function Heading({
  title,
  sub,
  children,
}: {
  title: string;
  sub: string;
  children?: ReactNode;
}) {
  return (
    <div className="heading between">
      <div>
        <h1>{title}</h1>
        <p>{sub}</p>
      </div>
      <div className="row noprint">{children}</div>
    </div>
  );
}
export function Select({
  value,
  options,
  onChange,
  label,
  icon: Icon,
  show = false,
  cls = "",
}: {
  value: string;
  options: (string | [string, string])[];
  onChange: (s: string) => void;
  label: string;
  icon?: LucideIcon;
  show?: boolean;
  cls?: string;
}) {
  return (
    <label className={"field " + cls}>
      {show && <span>{label}</span>}
      <span className={"select " + (Icon ? "withIcon" : "")}>
        {Icon && <Icon size={16} />}
        <select
          aria-label={label}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        >
          {options.map((o) =>
            Array.isArray(o) ? (
              <option key={o[0]} value={o[0]}>
                {o[1]}
              </option>
            ) : (
              <option key={o}>{o}</option>
            ),
          )}
        </select>
        <ChevronDown size={15} />
      </span>
    </label>
  );
}
export function Programs({
  value,
  onChange,
  all = true,
  show = false,
}: {
  value: string;
  onChange: (s: string) => void;
  all?: boolean;
  show?: boolean;
}) {
  return (
    <Select
      label="Academic program"
      show={show}
      value={value}
      onChange={onChange}
      options={[
        ...(all ? [["", "All programs"] as [string, string]] : []),
        ...programs.map((p) => [p.id, p.name] as [string, string]),
      ]}
    />
  );
}
export function Roles({
  value,
  onChange,
  all = true,
  show = false,
  options,
}: {
  value: string;
  onChange: (s: string) => void;
  all?: boolean;
  show?: boolean;
  options?: string[];
}) {
  const { data } = useApp();
  return (
    <Select
      label="Target career"
      value={value}
      onChange={onChange}
      show={show}
      options={[
        ...(all ? [["", "All careers"] as [string, string]] : []),
        ...uniq([
          ...(options ?? [...careers, ...data.jobs.map((j) => j.title)]),
          ...(value ? [value] : []),
        ]),
      ]}
    />
  );
}
export function Input({
  label,
  value,
  set,
  type = "text",
  min,
  max,
  required = false,
  placeholder,
  maxLength = 120,
}: {
  label: string;
  value: string | number;
  set: (s: string) => void;
  type?: string;
  min?: number;
  max?: number;
  required?: boolean;
  placeholder?: string;
  maxLength?: number;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        type={type}
        value={value}
        min={min}
        max={max}
        required={required}
        maxLength={maxLength}
        onChange={(e) => set(e.target.value)}
        placeholder={placeholder}
      />
    </label>
  );
}
export function Modal({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog aria-label={title} ref={ref} onCancel={close}>
      <div className="between cardhead">
        <h2>{title}</h2>
        <Button kind="icon" onClick={close} title="Close">
          <X />
        </Button>
      </div>
      {children}
    </dialog>
  );
}
export function Tip({ text }: { text: string }) {
  return (
    <span tabIndex={0} className="tip" aria-label={text} role="note">
      <Info size={14} />
      <span>{text}</span>
    </span>
  );
}
export function Tag({
  children,
  tone = "",
}: {
  children: ReactNode;
  tone?: string;
}) {
  return <span className={"tag " + tone}>{children}</span>;
}
export function Meter({ n, tone = "" }: { n: number | null; tone?: string }) {
  return (
    <div className="track">
      <div className={tone} style={{ width: (n || 0) + "%" }} />
    </div>
  );
}
export function Ring({ n, tone = "" }: { n: number | null; tone?: string }) {
  return (
    <div className={"ring " + tone}>
      <svg viewBox="0 0 120 120">
        <circle cx={60} cy={60} r={52} />
        <circle
          className="fill"
          cx={60}
          cy={60}
          r={52}
          strokeDasharray={327}
          strokeDashoffset={327 * (1 - (n ?? 0) / 100)}
        />
      </svg>
      <strong>{pct(n)}</strong>
    </div>
  );
}
export function Empty({
  children = "No records match these filters.",
}: {
  children?: ReactNode;
}) {
  return <div className="empty">{children}</div>;
}
export function Table({
  headers,
  children,
  empty = false,
}: {
  headers: string[];
  children: ReactNode;
  empty?: boolean;
}) {
  return empty ? (
    <Empty />
  ) : (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            {headers.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
export function Metric({
  name,
  value,
  desc,
  icon: Icon,
  tone = "indigo",
  series = [],
  tip,
}: {
  name: string;
  value: ReactNode;
  desc: ReactNode;
  icon: LucideIcon;
  tone?: string;
  series?: number[];
  tip?: string;
}) {
  const low = Math.min(...series),
    range = Math.max(...series) - low;
  const pts = series.map((v, i) => [
    (i * 84) / (series.length - 1),
    29 - (24 * (v - low)) / (range || 1),
  ]);
  const path = pts
    .map(([x, y], i) =>
      i
        ? "C" +
          (x + pts[i - 1][0]) / 2 +
          " " +
          pts[i - 1][1] +
          " " +
          (x + pts[i - 1][0]) / 2 +
          " " +
          y +
          " " +
          x +
          " " +
          y
        : "M0 " + y,
    )
    .join(" ");
  return (
    <section className={"card metric " + tone}>
      <div className="row">
        <span className="blockIcon">
          <Icon size={19} />
        </span>
        <h3>{name}</h3>
        {tip && <Tip text={tip} />}
      </div>
      <div className="between score">
        <strong>{value}</strong>
        {pts.length > 2 && (
          <svg
            aria-label={series.join(", ")}
            role="img"
            className="spark"
            viewBox="0 0 86 36"
          >
            <title>{series.join(" → ")}</title>
            <defs>
              <linearGradient id={tone} x2="0" y2="1">
                <stop stopColor="currentColor" stopOpacity=".2" />
                <stop
                  offset="100%"
                  stopColor="currentColor"
                  stopOpacity=".01"
                />
              </linearGradient>
            </defs>
            <path d={path + " L84 36 H0 Z"} fill={"url(#" + tone + ")"} />
            <path
              d={path}
              stroke="currentColor"
              strokeWidth="2.2"
              fill="none"
            />
          </svg>
        )}
      </div>
      <div className="small">{desc}</div>
    </section>
  );
}
export function Requirements({ r }: { r: Analysis }) {
  return (
    <>
      <p>
        Each job contributes its own requirements. A skill earns its importance
        weight × the fraction of its target level reached, capped at 100%. The
        score divides earned points by total weight.
      </p>
      <div className="row tags">
        <Tag tone="green">{r.matched.length} matched</Tag>
        <Tag tone="amber">{r.partial.length} partial</Tag>
        <Tag tone="red">{r.missing.length} missing</Tag>
        <Tag>{r.mandatory.length} mandatory gaps</Tag>
      </div>
      <Table
        headers={["Skill", "Current", "Target", "Weight", "Coverage"]}
        empty={!r.rows.length}
      >
        {r.rows.map((d, i) => (
          <tr key={i}>
            <td>
              {d.skillId}
              {d.mandatory ? " *" : ""}
            </td>
            <td>{d.level}</td>
            <td>{d.requiredLevel}</td>
            <td>{d.weight}</td>
            <td>{Math.round(d.coverage * 100)}%</td>
          </tr>
        ))}
      </Table>
      <p>* Mandatory · levels range from 0 to 5.</p>
    </>
  );
}
export function LevelSelect({
  value,
  onChange,
  zero = false,
  label = "Proficiency",
}: {
  value: number;
  onChange: (n: number) => void;
  zero?: boolean;
  label?: string;
}) {
  return (
    <Select
      label={label}
      options={levels
        .map((l, i) => [String(i), i + " · " + l] as [string, string])
        .slice(zero ? 0 : 1)}
      value={String(value)}
      onChange={(v) => onChange(+v)}
    />
  );
}
export function MappingEditor({
  initial,
  onSave,
  close,
  student = false,
}: {
  initial: Level[];
  onSave: (l: Level[]) => void;
  close: () => void;
  student?: boolean;
}) {
  const [items, set] = useState(initial),
    [name, choose] = useState(""),
    [err, error] = useState("");
  function add() {
    const skillId = normalize(name);
    if (
      !skills.some((x) => x.id === skillId) ||
      items.some((x) => x.skillId === skillId)
    )
      return error("Select a new skill from the list.");
    set([...items, { skillId, level: 3 }]);
    choose("");
    error("");
  }
  return (
    <Modal
      title={student ? "Edit your skills" : "Edit course mapping"}
      close={close}
    >
      <p>
        {student
          ? "Use your own assessment."
          : "Choose the level students should reach in this course."}{" "}
        Levels run from 1 (Beginner) to 5 (Expert).
      </p>
      <div className="row tags">
        <input
          aria-label="Search skills"
          list="skills"
          placeholder="Search skills or enter an alias"
          value={name}
          onChange={(e) => choose(e.target.value)}
        />
        <datalist id="skills">
          {skills
            .filter((s) => !items.some((l) => l.skillId === s.id))
            .map((s) => (
              <option key={s.id}>{s.name}</option>
            ))}
        </datalist>
        <Button onClick={add}>
          <Plus /> Add skill
        </Button>
      </div>
      {err && <p className="error">{err}</p>}
      {items.map((x, i) => (
        <div key={x.skillId} className="editrow">
          <b>{x.skillId}</b>
          <LevelSelect
            zero={student}
            label={x.skillId + " proficiency"}
            value={x.level}
            onChange={(level) =>
              set(items.map((v, j) => (i === j ? { ...v, level } : v)))
            }
          />
          <Button
            kind="icon"
            title={"Remove " + x.skillId}
            onClick={() => set(items.filter((_, j) => i !== j))}
          >
            <Trash2 />
          </Button>
        </div>
      ))}
      <div className="actions">
        <Button onClick={close}>Cancel</Button>
        <Button
          kind="primary"
          onClick={() => {
            onSave(items);
            close();
          }}
        >
          <Check />
          Save changes
        </Button>
      </div>
    </Modal>
  );
}
export const money = (n: number | null, c = "BDT") =>
  n === null ? "Unreported" : c + " " + n.toLocaleString("en-US");
export const salary = (j: Job) =>
  j.salaryMin && j.salaryMax
    ? money(j.salaryMin, j.currency) +
      " – " +
      j.salaryMax.toLocaleString("en-US") +
      " / month"
    : "Salary unreported";
export const dated = (s: string) =>
  new Date(s).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
export const periods: [string, string][] = [
  ["0", "All time"],
  ["30", "Last 30 days"],
  ["90", "Last 90 days"],
  ["180", "Last 6 months"],
];
export function printPage() {
  window.print();
}
