import Link from "next/link";

export default function PrivacyPage() {
  return (
    <main className="mx-auto min-h-screen max-w-3xl px-5 py-12 sm:px-8">
      <Link href="/" className="text-sm font-semibold text-blue-700 hover:underline">← Retour à l’accueil</Link>
      <h1 className="mt-10 text-3xl font-bold tracking-tight">Confidentialité</h1>
      <p className="mt-4 leading-7 text-[#5e7189]">
        ClassHub est en cours de développement. Cette page publique ne demande ni ne stocke de données personnelles.
        Les règles détaillées de collecte, conservation et exercice des droits devront être validées par les responsables
        de la plateforme avant l’ouverture des comptes.
      </p>
      <h2 className="mt-8 text-xl font-semibold">Accès aux contenus</h2>
      <p className="mt-3 leading-7 text-[#5e7189]">
        Les profils, ressources privées et préoccupations ne sont pas destinés à être publics. Les accès seront limités
        selon le rôle et vérifiés côté serveur et base de données.
      </p>
    </main>
  );
}
