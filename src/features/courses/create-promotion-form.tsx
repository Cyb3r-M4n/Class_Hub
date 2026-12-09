"use client";

import { useActionState } from "react";
import { createPromotionAdminAction } from "@/features/courses/subject-admin-actions";

export function CreatePromotionForm() {
  const [state, formAction, pending] = useActionState(createPromotionAdminAction, null);

  return (
    <section className="mb-6 rounded-2xl border border-[#e1e8f0] bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5">
        <p className="text-[10px] font-bold uppercase tracking-[.14em] text-[#8793a1]">Organisation</p>
        <h2 className="mt-1 text-xl font-bold tracking-tight text-[#142b4a]">Créer une promotion</h2>
        <p className="mt-1 text-sm text-[#718198]">Les matières sont rattachées à une promotion.</p>
      </div>
      {state?.error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{promotionError(state.error)}</p>}
      {state?.created && <p role="status" className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">La promotion a été ajoutée.</p>}
      <form action={formAction} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_.7fr_auto] lg:items-end">
        <label htmlFor="promotion-name" className="text-sm font-semibold text-[#314967]">Nom de la promotion
          <input id="promotion-name" name="name" required minLength={2} maxLength={100} placeholder="Ex. Informatique L1" className="mt-1.5 w-full rounded-xl border border-[#d7e1ed] px-3.5 py-3 text-sm font-normal text-[#142b4a]" />
        </label>
        <label htmlFor="promotion-code" className="text-sm font-semibold text-[#314967]">Code
          <input id="promotion-code" name="code" required minLength={2} maxLength={20} pattern="[A-Za-z0-9][A-Za-z0-9_-]*" placeholder="Ex. INFO-L1" className="mt-1.5 w-full rounded-xl border border-[#d7e1ed] px-3.5 py-3 text-sm font-normal uppercase text-[#142b4a]" />
        </label>
        <label htmlFor="promotion-level" className="text-sm font-semibold text-[#314967]">Niveau
          <input id="promotion-level" name="level" required minLength={1} maxLength={10} placeholder="Ex. L1" className="mt-1.5 w-full rounded-xl border border-[#d7e1ed] px-3.5 py-3 text-sm font-normal text-[#142b4a]" />
        </label>
        <button type="submit" disabled={pending} className="min-h-11 rounded-xl border border-[#d5dee7] bg-[#f8fafb] px-5 py-3 text-sm font-semibold text-[#18385a] transition hover:bg-[#edf2f6] disabled:cursor-wait disabled:opacity-60">
          {pending ? "Ajout…" : "Ajouter la promotion"}
        </button>
      </form>
    </section>
  );
}

function promotionError(code: string) {
  switch (code) {
    case "forbidden": return "Seul un administrateur peut ajouter une promotion.";
    case "invalid-input": return "Vérifie le nom, le code et le niveau.";
    case "duplicate": return "Ce code de promotion existe déjà.";
    case "save-failed": return "La promotion n’a pas pu être enregistrée. Réessaie.";
    default: return "Le catalogue est momentanément indisponible.";
  }
}
