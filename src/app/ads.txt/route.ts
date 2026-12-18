import { ADSENSE_CLIENT } from "@/lib/site";

// ads.txt : déclare Google comme vendeur autorisé (requis par AdSense)
export const dynamic = "force-static";
export function GET() {
  const pub = ADSENSE_CLIENT.replace(/^ca-/, "");
  const body = pub ? `google.com, ${pub}, DIRECT, f08c47fec0942fa0\n` : "# Publicité non configurée\n";
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
