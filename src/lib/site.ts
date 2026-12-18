/** Configuration publique du site (surchargée par variables d'environnement au build). */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
export const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME ?? "Prépa Examen Civique";
export const SITE_TAGLINE = "Entraînement gratuit à l'examen civique : questions officielles, réponses expliquées et examens blancs";

/** AdSense : rien n'est chargé tant que l'identifiant éditeur n'est pas configuré. */
export const ADSENSE_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? ""; // ex. ca-pub-1234567890123456
export const ADSENSE_SLOTS = {
  inArticle: process.env.NEXT_PUBLIC_ADSENSE_SLOT_INARTICLE ?? "",
  footer: process.env.NEXT_PUBLIC_ADSENSE_SLOT_FOOTER ?? "",
};

/** Mentions légales (LCEN) : renseignées par variables d'environnement. */
export const LEGAL = {
  editorName: process.env.LEGAL_EDITOR_NAME ?? "",
  editorContact: process.env.LEGAL_EDITOR_CONTACT ?? "",
  editorStatus: process.env.LEGAL_EDITOR_STATUS ?? "Éditeur non professionnel (article 6, III, 2 de la loi n° 2004-575 du 21 juin 2004)",
  publicationDirector: process.env.LEGAL_PUBLICATION_DIRECTOR ?? "",
};

export const GOOGLE_SITE_VERIFICATION = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ?? "";

export const abs = (path: string) => `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
