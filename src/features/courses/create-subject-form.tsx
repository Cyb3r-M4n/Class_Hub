"use client";

import { useActionState } from "react";
import { createSubjectAdminAction } from "@/features/courses/subject-admin-actions";

export interface PromotionOption {
  id: string;
  nom: string;
}

export function CreateSubjectForm({ promotions }: { promotions: PromotionOption[] }) {
  const [state, formAction, pending] = useActionState(createSubjectAdminAction, null);

  return (
    <section className="mb-6 rounded-2xl border border-[#e1e8f0] bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5">
        <p className="text-[10px] font-bold uppercase tracking-[.14em] text-[#8793a1]">Catalogue pédagogique</p>
        <h2 className="mt-1 text-xl font-bold tracking-tight text-[#142b4a]">Ajouter une matière</h2>
        <p className="mt-1 text-sm text-[#718198]">Associe-la à une promotion pour la rendre disponible lors du dépôt des documents.</p>
      </div>
      {state?.error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{subjectError(state.error)}</p>}
      {state?.created && <p role="status" className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">La matière a été ajoutée au catalogue.</p>}
      {promotions.length === 0 ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Aucune promotion n’est configurée. Ajoute d’abord une promotion pour pouvoir lui associer des matières.</p>
      ) : (
        <form action={formAction} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1.2fr_auto] lg:items-end">
          <label htmlFor="subject-name" className="text-sm font-semibold text-[#314967]">Nom de la matière
            <input id="subject-name" name="name" required minLength={2} maxLength={100} placeholder="Ex. Algorithmique" className="mt-1.5 w-full rounded-xl border border-[#d7e1ed] px-3.5 py-3 text-sm font-normal text-[#142b4a]" />
          </label>
          <label htmlFor="subject-code" className="text-sm font-semibold text-[#314967]">Code
            <input id="subject-code" name="code" required minLength={2} maxLength={20} pattern="[A-Za-z0-9][A-Za-z0-9_-]*" placeholder="Ex. INFO201" className="mt-1.5 w-full rounded-xl border border-[#d7e1ed] px-3.5 py-3 text-sm font-normal uppercase text-[#142b4a]" />
          </label>
          <label htmlFor="subject-promotion" className="text-sm font-semibold text-[#314967]">Promotion
            <select id="subject-promotion" name="promotion_id" required defaultValue="" className="mt-1.5 w-full rounded-xl border border-[#d7e1ed] bg-white px-3.5 py-3 text-sm font-normal text-[#142b4a]">
              <option value="" disabled>Choisir une promotion</option>
              {promotions.map((promotion) => <option key={promotion.id} value={promotion.id}>{promotion.nom}</option>)}
            </select>
          </label>
          <button type="submit" disabled={pending} className="min-h-11 rounded-xl bg-[#18385a] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#102844] disabled:cursor-wait disabled:opacity-60">
            {pending ? "Ajout…" : "Ajouter la matière"}
          </button>
        </form>
      )}
    </section>
  );
}

function subjectError(code: string) {
  switch (code) {
    case "forbidden": return "Seul un administrateur peut ajouter une matière.";
    case "invalid-input": return "Vérifie le nom, le code et la promotion sélectionnée.";
    case "promotion-not-found": return "Cette promotion n’existe plus. Actualise la page et réessaie.";
    case "duplicate": return "Ce code existe déjà dans cette promotion.";
    case "save-failed": return "La matière n’a pas pu être enregistrée. Réessaie.";
    default: return "Le catalogue est momentanément indisponible.";
  }
}
