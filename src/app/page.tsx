import { ArrowRight, BookOpen, CalendarDays, MessagesSquare, ShieldCheck } from "lucide-react";
import Link from "next/link";

const features = [
  { icon: BookOpen, title: "Ressources pédagogiques", description: "Cours, travaux et supports organisés pour les retrouver facilement." },
  { icon: MessagesSquare, title: "Communication claire", description: "Annonces et échanges réunis dans un espace commun." },
  { icon: CalendarDays, title: "Vie de promotion", description: "Événements et échéances accessibles au même endroit." },
];

export default function HomePage() {
  return (
    <main className="min-h-screen px-5 py-6 sm:px-8 lg:px-12">
      <header className="mx-auto flex max-w-6xl items-center justify-between">
        <Link className="flex items-center gap-3 font-bold tracking-tight" href="/" aria-label="ClassHub, accueil">
          <span className="grid size-10 place-items-center rounded-xl bg-[#17365d] text-sm text-white">CH</span>
          <span className="text-xl">ClassHub</span>
        </Link>
        <Link className="rounded-lg border border-[#d7e1ed] bg-white px-4 py-2.5 text-sm font-semibold hover:border-blue-400" href="/connexion">
          Connexion <span aria-hidden="true">→</span>
        </Link>
      </header>

      <section className="mx-auto grid max-w-6xl gap-12 py-20 sm:py-28 lg:grid-cols-[1.15fr_.85fr] lg:items-center">
        <div>
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-3 py-1.5 text-xs font-semibold text-blue-800">
            <ShieldCheck size={15} aria-hidden="true" /> L’espace commun de votre promotion
          </p>
          <h1 className="max-w-3xl text-4xl font-bold leading-tight tracking-tight text-[#142b4a] sm:text-5xl lg:text-6xl">
            Apprendre ensemble, <span className="text-blue-700">plus simplement.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-[#5e7189]">
            Cours, annonces, entraide et projets réunis dans un espace académique conçu pour votre promotion.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white shadow-sm hover:bg-blue-800" href="/connexion">
              Accéder à ClassHub <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <a className="inline-flex items-center justify-center rounded-lg border border-[#d7e1ed] bg-white px-5 py-3 font-semibold hover:border-blue-400" href="#fonctionnalites">
              Découvrir la plateforme
            </a>
          </div>
          <p className="mt-5 text-sm text-[#6b7c91]">Accès réservé aux membres autorisés de la communauté académique.</p>
        </div>

        <div className="rounded-3xl border border-[#e1e8f0] bg-white p-5 shadow-[0_24px_70px_-42px_rgba(20,43,74,.35)] sm:p-7">
          <div className="flex items-center justify-between border-b border-[#edf1f6] pb-5">
            <div><p className="text-sm text-[#718198]">Votre espace académique</p><p className="mt-1 font-semibold">Tout au même endroit</p></div>
            <span className="size-2.5 rounded-full bg-emerald-500" aria-label="Disponible" />
          </div>
          <div className="space-y-3 py-5">
            {[
              ["01", "Bibliothèque", "Retrouvez les supports de cours"],
              ["02", "Annonces", "Suivez les informations importantes"],
              ["03", "Entraide", "Posez vos questions à la promotion"],
            ].map(([number, title, detail]) => (
              <div key={number} className="flex items-center gap-4 rounded-2xl bg-[#f6f8fb] p-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-xs font-bold text-blue-700 shadow-sm">{number}</span>
                <div><p className="font-semibold">{title}</p><p className="mt-1 text-sm text-[#718198]">{detail}</p></div>
              </div>
            ))}
          </div>
          <p className="border-t border-[#edf1f6] pt-4 text-xs leading-5 text-[#718198]">Les contenus privés sont réservés aux personnes autorisées.</p>
        </div>
      </section>

      <section id="fonctionnalites" className="mx-auto max-w-6xl border-t border-[#e1e8f0] py-14 sm:py-16">
        <p className="text-sm font-semibold uppercase tracking-wider text-blue-700">Un espace pour avancer</p>
        <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">Les essentiels de la promotion, réunis.</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {features.map(({ icon: Icon, title, description }) => (
            <article key={title} className="rounded-2xl border border-[#e1e8f0] bg-white p-6">
              <Icon size={21} className="text-blue-700" aria-hidden="true" />
              <h3 className="mt-4 font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-[#5e7189]">{description}</p>
            </article>
          ))}
        </div>
      </section>

      <footer className="mx-auto flex max-w-6xl flex-col gap-2 border-t border-[#e1e8f0] py-6 text-sm text-[#718198] sm:flex-row sm:justify-between">
        <span>ClassHub · Centraliser. Communiquer. Collaborer. Progresser.</span>
        <Link className="hover:text-blue-700" href="/confidentialite">Confidentialité</Link>
      </footer>
    </main>
  );
}
