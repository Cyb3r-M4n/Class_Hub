import type { ReactNode } from "react";
import Link from "next/link";

export function AuthCard({ children, title, description }: {
  children: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-[#e1e8f0] bg-white p-6 shadow-[0_24px_70px_-42px_rgba(20,43,74,.35)] sm:p-8">
        <Link href="/" className="flex w-fit items-center gap-2 font-bold text-[#142b4a]">
          <span className="grid size-9 place-items-center rounded-lg bg-[#17365d] text-xs text-white">CH</span>
          ClassHub
        </Link>
        <h1 className="mt-8 text-2xl font-bold tracking-tight text-[#142b4a]">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-[#5e7189]">{description}</p>
        <div className="mt-6">{children}</div>
      </section>
    </main>
  );
}

export function AuthAlert({ children, success = false }: { children: ReactNode; success?: boolean }) {
  return (
    <p role={success ? "status" : "alert"} className={`mb-4 rounded-lg px-3 py-2.5 text-sm leading-5 ${success ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800"}`}>
      {children}
    </p>
  );
}

export const fieldClass = "mt-1.5 w-full rounded-lg border border-[#d7e1ed] bg-white px-3.5 py-2.5 text-sm text-[#142b4a] placeholder:text-[#8998aa] focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100";
export const labelClass = "block text-sm font-medium text-[#314967]";
export const submitClass = "mt-5 w-full rounded-lg bg-blue-700 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60";
