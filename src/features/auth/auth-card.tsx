import type { ReactNode } from "react";
import Link from "next/link";

export function AuthCard({ children, title, description }: {
  children: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <main className="auth-frame">
      <section className="auth-card">
        <Link href="/" className="auth-brand">
          <span className="auth-brand-mark">C<span>H</span></span>
          classhub<span className="auth-brand-period">.</span>
        </Link>
        <p className="auth-kicker">Espace privé de promotion</p>
        <h1>{title}</h1>
        <p className="auth-description">{description}</p>
        <div className="auth-content">{children}</div>
      </section>
      <p className="auth-footnote">ClassHub · Apprendre, partager, construire ensemble.</p>
    </main>
  );
}

export function AuthAlert({ children, success = false }: { children: ReactNode; success?: boolean }) {
  return (
    <p role={success ? "status" : "alert"} className={`mb-4 rounded-xl border px-4 py-3 text-sm leading-6 ${success ? "border-emerald-100 bg-emerald-50 text-emerald-800" : "border-red-100 bg-red-50 text-red-800"}`}>
      {children}
    </p>
  );
}

export const fieldClass = "mt-1.5 w-full rounded-xl border border-[#d7e1ed] bg-white px-3.5 py-3 text-sm text-[#142b4a] placeholder:text-[#8998aa] focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100";
export const labelClass = "block text-sm font-semibold text-[#314967]";
export const submitClass = "mt-5 w-full rounded-xl bg-[#18385a] px-4 py-3.5 text-sm font-semibold text-white transition hover:bg-[#102844] disabled:cursor-not-allowed disabled:opacity-60";
