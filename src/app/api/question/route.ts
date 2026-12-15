import { getDb } from "@/db/client";
import { bad, examParam, json } from "@/lib/api";
import { getQuestionView } from "@/lib/repo";

export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const u = new URL(req.url);
  const id = u.searchParams.get("id");
  if (!id) return bad("id manquant");
  const q = getQuestionView(getDb(), id, examParam(u.searchParams.get("exam")));
  return q ? json({ question: q }) : bad("Question introuvable", 404);
}
