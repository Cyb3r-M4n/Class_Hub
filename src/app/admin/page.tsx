import Link from "next/link";
import { requireRole } from "@/lib/auth/current-user";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  await requireRole("ADMIN");

  return (
    <main className="min-h-screen px-5 py-6 sm:px-8 lg:px-12">
      <header className="mx-auto flex max-w-6xl items-center justify-between border-b border-[#e1e8f0] pb-6 mb-8">
        <div>
          <Link href="/dashboard" className="text-sm text-[#718198] hover:text-blue-700">
            ← Retour au tableau de bord
          </Link>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">Administration</h1>
        </div>
      </header>

      <section className="mx-auto max-w-6xl">
        <h2 className="text-xl font-bold text-[#142b4a] mb-6">Gestion rapide</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Link
            href="/admin/users"
            className="flex items-center gap-3 p-4 rounded-xl border border-[#e1e8f0] bg-white hover:bg-[#f6f8fb] transition-colors"
          >
            <span className="text-blue-700">👥</span>
            <span className="text-sm font-medium">Utilisateurs et rôles</span>
          </Link>
          <Link
            href="/admin/subjects"
            className="flex items-center gap-3 p-4 rounded-xl border border-[#e1e8f0] bg-white hover:bg-[#f6f8fb] transition-colors"
          >
            <span className="text-blue-700">📚</span>
            <span className="text-sm font-medium">Matières</span>
          </Link>
          <Link
            href="/admin/documents"
            className="flex items-center gap-3 p-4 rounded-xl border border-[#e1e8f0] bg-white hover:bg-[#f6f8fb] transition-colors"
          >
            <span className="text-blue-700">📄</span>
            <span className="text-sm font-medium">Documents</span>
          </Link>
          <Link
            href="/admin/announcements"
            className="flex items-center gap-3 p-4 rounded-xl border border-[#e1e8f0] bg-white hover:bg-[#f6f8fb] transition-colors"
          >
            <span className="text-blue-700">📢</span>
            <span className="text-sm font-medium">Annonces</span>
          </Link>
          <Link
            href="/admin/moderation"
            className="flex items-center gap-3 p-4 rounded-xl border border-[#e1e8f0] bg-white hover:bg-[#f6f8fb] transition-colors"
          >
            <span className="text-blue-700">⚖️</span>
            <span className="text-sm font-medium">Modération</span>
          </Link>
          <Link
            href="/admin/audit"
            className="flex items-center gap-3 p-4 rounded-xl border border-[#e1e8f0] bg-white hover:bg-[#f6f8fb] transition-colors"
          >
            <span className="text-blue-700">📋</span>
            <span className="text-sm font-medium">Journaux d&apos;audit</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
