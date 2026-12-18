import type { Metadata } from "next";
import { RequireExamStats } from "@/components/StatsWrapper";

export const metadata: Metadata = { title: "Mes statistiques", description: "Votre progression à l'examen civique, calculée dans votre navigateur.", robots: { index: false, follow: true } };

export default function Page() {
  return <RequireExamStats />;
}
