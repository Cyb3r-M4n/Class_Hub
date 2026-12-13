import Link from "next/link";
import { ArrowDown, ArrowRight, BookOpen, CalendarDays, FileText, LockKeyhole, Megaphone, MessageCircle, Sparkles } from "lucide-react";
import { HolidayGarland, HolidayTrees } from "@/components/holiday-effects";
import { getCurrentClassHubUser } from "@/lib/auth/current-user";

export const dynamic = "force-dynamic";

const features = [
  { number: "01", title: "Les cours, faciles à retrouver", text: "Une bibliothèque organisée par matière pour retrouver les supports, TD et examens.", icon: BookOpen },
  { number: "02", title: "Les infos qui comptent", text: "Les annonces importantes de la promotion au même endroit, sans les perdre dans les messages.", icon: Megaphone },
  { number: "03", title: "L’entraide au quotidien", text: "Pose une question, suis les événements et découvre les projets de ta communauté.", icon: MessageCircle },
];

export default async function HomePage() {
  const user = await getCurrentClassHubUser().catch(() => null);
  const entryHref = user ? "/dashboard" : "/connexion";

  return (
    <main className="home-page">
      <header className="home-topbar">
        <HolidayGarland />
        <Link className="home-brand" href="/" aria-label="ClassHub, accueil">
          <span className="home-brand-mark">C<span>H</span></span><span>classhub<span style={{ color: "var(--accent)" }}>.</span></span>
        </Link>
        <Link className="home-top-link" href={entryHref}>{user ? "Mon espace" : "Connexion"} <span aria-hidden="true">↗</span></Link>
      </header>

      <section className="home-hero">
        <div>
          <p className="home-kicker"><Sparkles className="home-kicker-sparkle" size={14} aria-hidden="true" /> Joyeuses fêtes de fin d’année</p>
          <h1 className="home-title">On avance mieux <em>ensemble.</em></h1>
          <p className="home-intro">Cours, annonces, entraide et projets : retrouve l’essentiel de ta vie académique dans un seul espace, pensé pour ta promotion.</p>
          <div className="home-actions">
            <Link className="home-primary-action" href={entryHref}>Entrer dans mon espace <ArrowRight size={16} aria-hidden="true" /></Link>
            <a className="home-secondary-action" href="#essentiels">Découvrir ClassHub <ArrowDown size={15} aria-hidden="true" /></a>
          </div>
          <p className="home-trust"><span className="home-trust-mark"><LockKeyhole size={13} aria-hidden="true" /></span> Accès réservé aux membres invités de la promotion.</p>
        </div>

        <div className="home-preview" aria-label="Aperçu des espaces ClassHub">
          <div className="home-preview-top"><span className="home-preview-caption">Ton espace de travail</span><span className="home-preview-online">Tout est réuni</span></div>
          <p className="home-preview-welcome">Une journée plus claire, ça commence ici.</p>
          <div className="home-preview-item"><span className="home-preview-icon"><BookOpen size={18} /></span><span className="home-preview-text"><strong>Bibliothèque pédagogique</strong><small>Les ressources classées par matière</small></span><ArrowRight className="home-preview-arrow" size={15} /></div>
          <div className="home-preview-item"><span className="home-preview-icon"><Megaphone size={18} /></span><span className="home-preview-text"><strong>Annonces de la promotion</strong><small>Les informations à ne pas manquer</small></span><ArrowRight className="home-preview-arrow" size={15} /></div>
          <div className="home-preview-item"><span className="home-preview-icon"><CalendarDays size={18} /></span><span className="home-preview-text"><strong>Vie étudiante</strong><small>Événements, projets et entraide</small></span><ArrowRight className="home-preview-arrow" size={15} /></div>
          <div className="home-preview-footer">
            <span>Un compte, des espaces simples à utiliser. Les contenus privés restent accessibles aux membres autorisés.</span>
            <HolidayTrees />
          </div>
        </div>
      </section>

      <section id="essentiels" className="home-features">
        <div className="home-section-title">
          <div><p>Les essentiels</p><h2>Moins chercher. Plus avancer.</h2></div>
          <span>Tout ce dont la promotion a besoin pour partager, apprendre et s’organiser.</span>
        </div>
        <div className="home-feature-grid">
          {features.map(({ number, title, text, icon: Icon }) => <article key={number} className="home-feature"><span className="home-feature-number">{number} / <Icon size={14} className="ml-1 inline" aria-hidden="true" /></span><h3>{title}</h3><p>{text}</p></article>)}
        </div>
      </section>

      <footer className="home-footer"><span>ClassHub · Apprendre, partager, construire ensemble.</span><Link href="/confidentialite" className="hover:text-[#18385a]">Confidentialité</Link><span className="hidden sm:inline"><FileText className="mr-1 inline" size={12} /> Un espace pour toute la promotion</span></footer>
    </main>
  );
}
