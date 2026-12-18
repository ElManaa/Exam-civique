import { getPool } from "@/lib/server-data";
import { isExamType } from "@/lib/constants";

// JSON statique généré au build pour chaque mention
export const dynamic = "force-static";
export const generateStaticParams = () => [{ exam: "CR" }, { exam: "CSP" }, { exam: "NAT" }];

export async function GET(_req: Request, ctx: { params: Promise<{ exam: string }> }) {
  const { exam } = await ctx.params;
  if (!isExamType(exam)) return Response.json({ error: "Mention inconnue" }, { status: 404 });
  return Response.json(getPool(exam));
}
