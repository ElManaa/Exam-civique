import { getDb } from "@/db/client";
import { bad, json } from "@/lib/api";
import { finishExam } from "@/lib/repo";

export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  try {
    const e = finishExam(getDb(), id);
    return json({ score: e.score, total: e.total, passed: e.passed });
  } catch (e) {
    return bad((e as Error).message, 404);
  }
}
