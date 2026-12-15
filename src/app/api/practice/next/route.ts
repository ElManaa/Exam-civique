import { getDb } from "@/db/client";
import { json, examParam } from "@/lib/api";
import { nextQuestion, type PracticeMode } from "@/lib/repo";
import { themeBySlug } from "@/lib/constants";

export const dynamic = "force-dynamic";
const MODES: PracticeMode[] = ["libre", "rapide", "erreurs", "difficiles", "revision", "theme", "situations"];

export async function GET(req: Request) {
  const u = new URL(req.url);
  const mode = (MODES.includes(u.searchParams.get("mode") as PracticeMode) ? u.searchParams.get("mode") : "libre") as PracticeMode;
  const theme = themeBySlug(u.searchParams.get("theme") ?? "")?.name;
  const exclude = (u.searchParams.get("exclude") ?? "").split(",").filter(Boolean);
  const q = nextQuestion(getDb(), examParam(u.searchParams.get("exam")), mode, { theme, exclude });
  return json({ question: q });
}
