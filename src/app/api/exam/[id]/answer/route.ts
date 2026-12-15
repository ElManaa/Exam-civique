import { getDb } from "@/db/client";
import { bad, json } from "@/lib/api";
import { saveExamResponse } from "@/lib/repo";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const b = await req.json().catch(() => null);
  if (!b?.questionId) return bad("questionId manquant");
  try {
    saveExamResponse(getDb(), id, b.questionId, typeof b.choiceId === "string" ? b.choiceId : null, typeof b.flagged === "boolean" ? b.flagged : undefined);
    return json({ ok: true });
  } catch (e) {
    return bad((e as Error).message, 409);
  }
}
