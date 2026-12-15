import { getDb } from "@/db/client";
import { bad, examParam, json } from "@/lib/api";

/** Contribution anonyme : aucune donnée personnelle demandée ; publiée seulement après modération. */
export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  const topic = typeof b?.topic === "string" ? b.topic.trim().slice(0, 300) : "";
  if (topic.length < 5) return bad("Décrivez le sujet en quelques mots (5 caractères minimum).");
  const details = typeof b?.details === "string" ? b.details.trim().slice(0, 2000) : null;
  // Retire les éléments ressemblant à des données personnelles (courriels, téléphones)
  const scrub = (s: string | null) => s?.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[courriel retiré]").replace(/(\+?\d[\d .-]{7,}\d)/g, "[numéro retiré]") ?? null;
  const month = typeof b?.examMonth === "string" && /^\d{4}-\d{2}$/.test(b.examMonth) ? b.examMonth : null;
  getDb().$client.prepare(`INSERT INTO contributions (created_at, exam_type, exam_month, topic, difficulty, details, status) VALUES (?,?,?,?,?,?, 'pending')`)
    .run(new Date().toISOString(), examParam(b?.exam), month, scrub(topic), typeof b?.difficulty === "string" ? b.difficulty.slice(0, 20) : null, scrub(details));
  return json({ ok: true, message: "Merci ! Votre contribution sera visible après modération." }, 201);
}
