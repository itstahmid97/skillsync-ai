# SkillSync AI demo

## 60-second pitch

When a company starts hiring for a new skill, which course should change? And what can a student do today?

At our fictional university in Dhaka, Bengal Stack publishes a frontend role requiring TypeScript, React and automated testing. Watch the university's alignment score and Ayesha Rahman's readiness change as that new job enters the market. Ayesha can see exactly which skills need work and turn those gaps into four weeks of hands-on practice.

Next, the university can test teaching TypeScript in Frontend Development, compare the projected coverage with today's courses and apply the change. Ayesha's own proficiency stays the same until she reassesses it. The graduate dashboard tracks actual reported placements separately. That distinction gives academic teams a way to measure what they teach and follow what happens after graduation.

## Two-minute click path

1. Choose **See the impact** in the sidebar. Note the Computer Science and Engineering alignment score.
2. Select **Open employer**. Review the prefilled Bengal Stack position and click **Publish job**.
3. Read the new TypeScript count and alignment in the guide. Select **View Ayesha** and inspect mandatory gaps.
4. Select **Open roadmap** → **Generate roadmap**. Check the source label and week-one exercise.
5. Select **Open simulator**. Compare the current and proposed curriculum. Choose **Apply curriculum change**.
6. Check the new dashboard score, then **Finish**. Open **Graduate outcomes** to filter a cohort or export CSV.

To repeat, select **Reset demo** and confirm. This replaces the workspace's edits, saved jobs and roadmap progress with the sample records.

## Reading the numbers

- **Match** = 100 × Σ(weight × min(current level ÷ required level, 1)) ÷ Σ(weight), rounded. Missing levels count as zero. Empty requirements display a dash. Each skill counts once per posting.
- **Readiness** pools active jobs for the target career. **Alignment** uses the highest mapped course level for each skill. A simulation changes a copy until applied. Improvement is in percentage points.
- **Demand** divides distinct requesting jobs by active jobs in scope. Priority sums weight × uncovered fraction across those jobs.
- **Employment** excludes unknown statuses. Field relevance uses employed graduates with a known answer. Pay is median monthly BDT and time is the mean of reported months among employed graduates.

University records are synthetic. Publishing updates this workspace immediately. Remotive listings are external and delayed. Groq or labeled local analysis supplies suggestions. Scores always come from the same formulas.
