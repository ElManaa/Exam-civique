import { getDb } from "@/db/client";
import { bad, examParam, json } from "@/lib/api";
import { recordAnswer } from "@/lib/repo";

export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  if (!b?.questionId || typeof b.questionId !== "string") return bad("questionId manquant");
  try {
    const c = recordAnswer(getDb(), {
      questionId: b.questionId,
      examType: examParam(b.exam),
      mode: typeof b.mode === "string" ? b.mode.slice(0, 20) : "libre",
      choiceId: typeof b.choiceId === "string" ? b.choiceId : null,
      responseMs: Number.isFinite(b.responseMs) ? Math.min(3600000, Math.max(0, Math.round(b.responseMs))) : null,
      confidence: [1, 2, 3].includes(b.confidence) ? b.confidence : null,
    });
    return json(c);
  } catch (e) {
    return bad((e as Error).message, 404);
  }
}
