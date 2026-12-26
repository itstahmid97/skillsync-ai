import { z } from "zod";
import { externalSchema } from "@/lib/data";
import { keywords } from "@/lib/engine";
const listing = z.object({
  id: z.number(),
  title: z.string().max(240),
  company_name: z.string(),
  url: z.string(),
  category: z.string(),
  candidate_required_location: z.string(),
  publication_date: z.string(),
  description: z.string().max(250000),
});
export const revalidate = 21600;
export async function GET() {
  try {
    const response = await fetch(
      "https://remotive.com/api/remote-jobs?category=software-dev&limit=30",
      { next: { revalidate: 21600 }, signal: AbortSignal.timeout(6500) },
    );
    if (!response.ok) throw Error();
    const data = z
      .object({ jobs: z.array(z.unknown()).max(100) })
      .parse(await response.json());
    const jobs = new Map();
    for (const row of data.jobs) {
      const x = listing.safeParse(row);
      if (!x.success) continue;
      const j = x.data,
        date = Date.parse(
          j.publication_date.replace(/(\d\d:\d\d:\d\d)$/, "$1Z"),
        );
      if (!Number.isFinite(date)) continue;
      const job = externalSchema.safeParse({
        id: "rm-" + j.id,
        title: j.title,
        company: j.company_name,
        location: j.candidate_required_location || "Remote",
        industry: j.category,
        sourceUrl: j.url,
        postedAt: new Date(date).toISOString(),
        skills: keywords(
          j.title + " " + j.description.replace(/<[^>]*>/g, " "),
        ).map((s) => s.skillId),
      });
      if (job.success) jobs.set(j.id, job.data);
    }
    if (!jobs.size) throw Error();
    return Response.json(
      { jobs: [...jobs.values()], updated: new Date().toISOString() },
      {
        headers: {
          "Cache-Control":
            "public, s-maxage=21600, stale-while-revalidate=3600",
        },
      },
    );
  } catch {
    return Response.json({ error: "Remotive unavailable" }, { status: 503 });
  }
}
