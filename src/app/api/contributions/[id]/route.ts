import { getDb } from "@/db/client";
import { bad, json } from "@/lib/api";

/** Modération locale (outil personnel : pas de compte ; accessible uniquement depuis la machine). */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const host = req.headers.get("host") ?? "";
  if (!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host)) return bad("Modération réservée à l'usage local", 403);
  const { id } = await ctx.params;
  const b = await req.json().catch(() => null);
  if (!["approved", "rejected", "pending"].includes(b?.status)) return bad("Statut invalide");
  getDb().$client.prepare(`UPDATE contributions SET status = ?, moderated_at = ? WHERE id = ?`).run(b.status, new Date().toISOString(), Number(id));
  return json({ ok: true });
}
