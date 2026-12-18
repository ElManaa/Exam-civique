import Link from "next/link";
import { HomeDashboard } from "@/components/Dashboard";
import { AdSlot } from "@/components/Ads";
import { contentStats } from "@/lib/server-data";
import { THEMES } from "@/lib/constants";

export default function Home() {
  const s = contentStats();
  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h1 className="text-3xl sm:text-4xl font-extrabold leading-tight">
          Examen civique 2026 : <span className="text-bleu">entraînez-vous gratuitement</span> sur les questions officielles
        </h1>
        <p className="text-lg text-muted max-w-3xl">
          Les {s.unique} questions de connaissance publiées par le ministère de l&apos;Intérieur pour la carte de résident ({s.perExam.CR}), la carte de séjour pluriannuelle ({s.perExam.CSP}) et la naturalisation ({s.perExam.NAT}), en QCM avec la réponse expliquée, une astuce pour la retenir et des examens blancs de 40 questions en 45 minutes.
        </p>
        <ul className="flex flex-wrap gap-2 text-sm">
          <li className="chip bg-ok-soft text-ok !text-sm">✔ 100 % gratuit</li>
          <li className="chip bg-bleu-soft text-bleu !text-sm">✔ Sans inscription</li>
          <li className="chip bg-surface-2 !text-sm">✔ Progression gardée dans votre navigateur</li>
        </ul>
      </section>

      <HomeDashboard />

      <section className="grid gap-3 sm:grid-cols-3" aria-label="Préparer selon votre démarche">
        {[
          ["/examen-civique/carte-de-resident", "Examen civique carte de résident", `${s.perExam.CR} questions officielles`],
          ["/examen-civique/carte-de-sejour-pluriannuelle", "Examen civique carte de séjour pluriannuelle", `${s.perExam.CSP} questions officielles`],
          ["/examen-civique/naturalisation", "Examen civique naturalisation", `${s.perExam.NAT} questions officielles`],
        ].map(([href, t, d]) => (
          <Link key={href} href={href} className="card p-5 hover:border-bleu">
            <h2 className="font-semibold">{t}</h2>
            <p className="text-sm text-muted mt-1">{d} — liste complète avec réponses</p>
          </Link>
        ))}
      </section>

      <section className="card p-5 sm:p-6 space-y-3">
        <h2 className="text-xl font-bold">Comment se passe l&apos;examen civique ?</h2>
        <p>
          Depuis le 1er janvier 2026, l&apos;examen civique est obligatoire pour obtenir une première carte de séjour pluriannuelle, une carte de résident ou la nationalité française. C&apos;est un QCM de <strong>40 questions en 45 minutes</strong>, sur tablette ou ordinateur : 28 questions de connaissance et 12 mises en situation. Il faut <strong>32 bonnes réponses</strong> (80 %) pour réussir.
        </p>
        <p>
          Les questions portent sur cinq thèmes : {THEMES.map((t) => t.name.toLowerCase()).join(", ")}. Notre <Link className="underline text-bleu" href="/examen-civique">guide complet de l&apos;examen civique</Link> détaille la répartition officielle des questions et les conseils pour réussir.
        </p>
      </section>

      <AdSlot kind="inArticle" />

      <section className="grid gap-3 sm:grid-cols-2">
        {[
          ["🎯 Entraînement libre", "Une question, quatre réponses, la correction tout de suite avec une explication et une astuce mémoire.", "/entrainement"],
          ["⏱ Examen blanc", "40 questions, 45 minutes, la vraie répartition par thème et le verdict RÉUSSI / NON RÉUSSI.", "/examen"],
          ["🧠 Révision intelligente", "Les questions ratées reviennent plus tôt, celles que vous maîtrisez s'espacent (répétition espacée).", "/entrainement?mode=revision"],
          ["📚 Apprendre", "Frise chronologique, institutions, laïcité, Union européenne : les notions clés à connaître.", "/apprendre"],
        ].map(([t, d, href]) => (
          <Link key={t} href={href} className="card p-5 hover:border-bleu">
            <h2 className="font-semibold">{t}</h2>
            <p className="text-sm text-muted mt-1">{d}</p>
          </Link>
        ))}
      </section>

      <section className="card p-5 sm:p-6 space-y-2">
        <h2 className="text-xl font-bold">Questions fréquentes</h2>
        <h3 className="font-semibold pt-2">Les questions sont-elles les vraies questions de l&apos;examen ?</h3>
        <p className="text-sm">Les questions de connaissance sont celles des listes officielles publiées par le ministère de l&apos;Intérieur, avec leur libellé exact. Les mises en situation officielles ne sont pas publiées : nous proposons des exercices reconstitués, clairement signalés.</p>
        <h3 className="font-semibold pt-2">Faut-il créer un compte ?</h3>
        <p className="text-sm">Non. Tout fonctionne sans inscription et votre progression reste dans votre navigateur. Vous pouvez l&apos;exporter ou l&apos;effacer à tout moment depuis vos statistiques.</p>
        <h3 className="font-semibold pt-2">Ce site est-il officiel ?</h3>
        <p className="text-sm">Non, c&apos;est un site indépendant et gratuit, financé par la publicité. Les sources officielles sont citées pour chaque question.</p>
        <Link className="text-sm underline text-bleu" href="/examen-civique#faq">Toutes les questions fréquentes →</Link>
      </section>
    </div>
  );
}
