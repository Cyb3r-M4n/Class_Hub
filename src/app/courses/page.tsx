import Link from "next/link";
import { requireClassHubUser } from "@/lib/auth/current-user";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { WorkspaceHeader } from "@/components/workspace-header";

export const dynamic = "force-dynamic";

export default async function CoursesPage() {
  const user = await requireClassHubUser();

  const supabase = await createSupabaseServerClient();

  const [subjectsResult, documentsResult] = await Promise.all([
    supabase.from("subjects").select("id,nom,code").order("nom").limit(500),
    supabase
      .from("documents")
      .select("id,titre,type_document,created_at,subjects(nom)")
      .eq("statut_validation", "VALIDATED")
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  const subjects = subjectsResult.data ?? [];
  const documents = documentsResult.data ?? [];

  return (
    <main className="workspace-page">
      <WorkspaceHeader user={user} active="/courses" />
      <header className="courses-page-header mx-auto flex max-w-6xl items-center justify-between border-b border-[#e1e8f0] pb-6 mb-8">
        <div>
          <Link href="/" className="text-sm text-[#536175] hover:text-blue-700">
            ← Retour à l&apos;accueil
          </Link>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">Bibliothèque pédagogique</h1>
        </div>
        <Link href="/courses/upload" className="courses-upload-action inline-flex h-10 items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800">Nouveau document</Link>
      </header>

      <section className="mx-auto max-w-6xl">
        <div className="grid gap-6 mb-8 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((subject) => (
            <Card key={subject.id}>
              <CardHeader>
                <CardTitle>{subject.nom}</CardTitle>
                <CardDescription>{subject.code}</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-[#536175]">
                  Consulter les ressources de {subject.nom}
                </p>
              </CardContent>
              <CardFooter>
                <Link
                  href={`/courses/subject/${subject.id}`}
                  className="text-sm text-blue-700 hover:underline font-medium"
                >
                  Voir les documents →
                </Link>
              </CardFooter>
            </Card>
          ))}
        </div>

        <h2 className="text-xl font-bold text-[#142b4a] mb-4">Derniers documents</h2>
        <div className="documents-table-desktop rounded-xl border border-[#e1e8f0] bg-white shadow-sm overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-[#e1e8f0] bg-[#f6f8fb]">
                <th className="px-4 py-3 text-sm font-semibold text-[#536175]">Titre</th>
                <th className="px-4 py-3 text-sm font-semibold text-[#536175]">Type</th>
                <th className="px-4 py-3 text-sm font-semibold text-[#536175]">Matière</th>
                <th className="px-4 py-3 text-sm font-semibold text-[#536175]">Date</th>
                <th className="px-4 py-3 text-sm font-semibold text-[#536175]">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e1e8f0]">
              {documents.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-[#536175]">
                    Aucun document validé pour le moment.
                  </td>
                </tr>
              ) : (
                documents.map((doc) => (
                  <tr key={doc.id}>
                    <td className="px-4 py-3 text-sm font-medium">{doc.titre}</td>
                    <td className="px-4 py-3 text-sm">
                      <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-700 text-xs">
                        {doc.type_document}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm">{doc.subjects?.[0]?.nom || "—"}</td>
                    <td className="px-4 py-3 text-sm text-[#536175]">
                      {new Date(doc.created_at).toLocaleDateString("fr-FR")}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <Link
                        href={`/courses/document/${doc.id}/download`}
                        className="text-blue-700 hover:underline text-sm font-medium"
                      >
                        Télécharger
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="documents-card-list">
          {documents.length === 0 ? (
            <p className="rounded-xl border border-[#e1e8f0] bg-white p-5 text-center text-sm text-[#536175]">
              Aucun document validé pour le moment.
            </p>
          ) : (
            documents.map((doc) => (
              <article key={doc.id} className="document-mobile-card">
                <div className="document-mobile-card-heading">
                  <h3>{doc.titre}</h3>
                  <span>{doc.type_document}</span>
                </div>
                <dl className="document-mobile-card-meta">
                  <div>
                    <dt>Matière</dt>
                    <dd>{doc.subjects?.[0]?.nom || "—"}</dd>
                  </div>
                  <div>
                    <dt>Date</dt>
                    <dd>{new Date(doc.created_at).toLocaleDateString("fr-FR")}</dd>
                  </div>
                </dl>
                <Link
                  href={`/courses/document/${doc.id}/download`}
                  className="document-mobile-download"
                >
                  Télécharger
                </Link>
              </article>
            ))
          )}
        </div>
      </section>
    </main>
  );
}
