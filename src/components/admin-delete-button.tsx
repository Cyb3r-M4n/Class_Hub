"use client";

import { deleteAdminRecordAction } from "@/features/auth/admin-actions";

export function AdminDeleteButton({
  kind,
  id,
  confirmation,
  disabled = false,
}: {
  kind: string;
  id: string;
  confirmation: string;
  disabled?: boolean;
}) {
  return (
    <form
      action={deleteAdminRecordAction.bind(null, kind, id)}
      onSubmit={(event) => {
        if (!window.confirm(confirmation)) event.preventDefault();
      }}
    >
      <button
        type="submit"
        disabled={disabled}
        className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        Supprimer
      </button>
    </form>
  );
}
