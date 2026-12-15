import { getDb } from "@/db/client";
import { examParam, json } from "@/lib/api";
import { browseNext } from "@/lib/repo";
import { themeBySlug } from "@/lib/constants";

export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const u = new URL(req.url);
  const slug = u.searchParams.get("theme") ?? "";
  const theme = themeBySlug(slug)?.name;
  const r = browseNext(getDb(), examParam(u.searchParams.get("exam")), theme ? slug : "all", theme, u.searchParams.get("after") ?? undefined);
  return json(r);
}
