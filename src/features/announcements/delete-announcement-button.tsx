"use client";

import { deleteAnnouncementAction } from "@/features/announcements/actions";

export function DeleteAnnouncementButton({ id }: { id: string }) {
  return <form action={deleteAnnouncementAction.bind(null, id)} onSubmit={(event) => {
    if (!window.confirm("Supprimer cette annonce ? Cette action est irréversible.")) event.preventDefault();
  }}><button type="submit" className="text-sm text-red-600 hover:underline">Supprimer</button></form>;
}
