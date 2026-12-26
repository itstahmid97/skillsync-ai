export const dynamic = "force-dynamic";
export function GET() {
  return Response.json({ configured: !!process.env.GROQ_API_KEY });
}
