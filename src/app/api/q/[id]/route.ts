import { allQuestionIds, getQData } from "@/lib/server-data";

// Une question complète (avec sa correction) par fichier JSON statique
export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => allQuestionIds().map((id) => ({ id }));

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const q = getQData(id);
  return q ? Response.json(q) : Response.json({ error: "Question introuvable" }, { status: 404 });
}
