import Link from "next/link";
import { ArrowLeft, Layers } from "lucide-react";

export const metadata = { title: "SkillSync AI · Feature claims" };
const claims = [
  [
    "Workforce dashboard",
    "Filter by program and posting period to recalculate alignment, student readiness, opportunities and skill gaps. Graduate rates use known outcomes across cohorts.",
  ],
  [
    "Connected walkthrough",
    "Select See the impact. Publish the prefilled job, review the change in demand, open Ayesha’s roadmap and apply the proposed curriculum improvement.",
  ],
  [
    "Employer requirements",
    "Choose Employer in Demo navigation. Create a job, load the example or extract requirements from a description, review the levels and weights, then publish or archive it.",
  ],
  [
    "Candidate matching",
    "Under Employer, open Candidate matches and choose a posting. Review how each profile’s skills contributed to its match.",
  ],
  [
    "Student readiness",
    "Choose Student, change the target role or edit proficiency. Score details show how active postings contribute to readiness.",
  ],
  [
    "Job matches",
    "Open Job matches in Student. Compare salary ranges, inspect matched and missing skills, analyze fit and save an opportunity.",
  ],
  [
    "Career coaching",
    "Open Career coach in Student. Ask what to learn first. The server sends calculated gaps to Groq and labels local advice if the service fails.",
  ],
  [
    "Learning roadmap",
    "Generate a four-week practice plan and check off a milestone. Reload to see saved progress. Task completion leaves self-assessed proficiency unchanged.",
  ],
  [
    "Market intelligence",
    "Filter by career, sector, location or date. Refresh market data to request external Remotive listings, shown separately from scored demo postings.",
  ],
  [
    "Curriculum analysis",
    "Choose a program and career, inspect the skill matrix, edit a course mapping or request a recommendation based on missing skills.",
  ],
  [
    "Impact simulator",
    "Compare current and projected scores for one or more proposed skills. Reset or apply a change, then check the updated program score.",
  ],
  [
    "Graduate outcomes",
    "Filter by program, graduation year or employment status. Add or edit a fictional record, check the updated placement and salary figures and export a CSV.",
  ],
  [
    "Reports and reset",
    "Print the dashboard and simulator reports. Reset demo restores the original sample workspace after confirmation.",
  ],
];
export default function Features() {
  return (
    <div
      className="content stack"
      style={{ maxWidth: 1000, paddingBottom: 40 }}
    >
      <Link className="btn" href="/">
        <ArrowLeft />
        Open SkillSync AI
      </Link>
      <div className="heading">
        <h1>
          <Layers size={27} color="#4f46e5" /> SkillSync AI · Feature claims
        </h1>
        <p>
          Education meets industry · AI School Workforce &amp; Skills Alignment
          Platform
        </p>
      </div>
      <div className="insight">
        No sign-in required. University, employer and graduate records are
        fictional. Workspace edits are saved in this browser. Use the menu at
        the top left on mobile.
      </div>
      <a className="btn" href="/skillsync-ai.zip" download>
        Download project source (.zip)
      </a>
      <div className="split equal">
        {claims.map(([name, description], i) => (
          <section className="card" key={name}>
            <h2>
              <span style={{ color: "#4f46e5" }}>{i + 1}. </span>
              {name}
            </h2>
            <p>{description}</p>
          </section>
        ))}
      </div>
      <Link className="btn primary" href="/">
        Start the demo
      </Link>
    </div>
  );
}
