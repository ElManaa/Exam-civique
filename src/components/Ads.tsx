"use client";
import { useEffect, useRef } from "react";
import { ADSENSE_CLIENT, ADSENSE_SLOTS } from "@/lib/site";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
    googlefc?: { callbackQueue: unknown[]; showRevocationMessage?: () => void };
  }
}

/**
 * Emplacement publicitaire discret :
 * - jamais à l'intérieur d'une question, d'un examen ou du parcours (pas de clics accidentels) ;
 * - hauteur réservée pour éviter les décalages de mise en page (CLS) ;
 * - signalé « Publicité » ;
 * - n'affiche rien tant qu'AdSense n'est pas configuré.
 */
export function AdSlot({ kind = "inArticle", className = "" }: { kind?: keyof typeof ADSENSE_SLOTS; className?: string }) {
  const ref = useRef<HTMLModElement>(null);
  const slot = ADSENSE_SLOTS[kind];
  useEffect(() => {
    if (!ADSENSE_CLIENT || !slot || !ref.current || ref.current.dataset.adsbygoogleStatus) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      /* bloqueur de publicité ou script absent : la page reste utilisable */
    }
  }, [slot]);
  if (!ADSENSE_CLIENT || !slot) return null;
  return (
    <aside aria-label="Publicité" className={`my-8 ${className}`}>
      <p className="text-[10px] uppercase tracking-wider text-muted text-center mb-1">Publicité</p>
      <div className="min-h-[280px] flex items-center justify-center">
        <ins ref={ref} className="adsbygoogle" style={{ display: "block", width: "100%" }} data-ad-client={ADSENSE_CLIENT} data-ad-slot={slot} data-ad-format="auto" data-full-width-responsive="true" />
      </div>
    </aside>
  );
}

/** Rouvre la fenêtre de choix des cookies de Google (Privacy & messaging, CMP certifiée TCF). */
export function ConsentButton({ className = "" }: { className?: string }) {
  if (!ADSENSE_CLIENT) return null;
  return (
    <button
      type="button"
      className={className || "underline"}
      onClick={() => {
        window.googlefc = window.googlefc || { callbackQueue: [] };
        window.googlefc.callbackQueue.push(() => window.googlefc?.showRevocationMessage?.());
      }}
    >
      Gérer mes choix de cookies
    </button>
  );
}
