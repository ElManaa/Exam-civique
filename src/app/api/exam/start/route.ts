import { getDb } from "@/db/client";
import { examParam, json } from "@/lib/api";
import { startExam } from "@/lib/repo";

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  return json({ id: startExam(getDb(), examParam(b?.exam)) });
}
