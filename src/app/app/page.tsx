import type { Metadata } from "next";
import Link from "next/link";
import { AnalyzerClient } from "@/components/analyzer-client";

export const metadata: Metadata = {
  title: "Caloria — Analisador de refeições",
  description: "Envie uma foto da sua refeição para analisar calorias com IA.",
};

export default function AnalyzerPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-slate-950">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_20%_10%,rgba(34,197,94,0.18),transparent_30%),radial-gradient(circle_at_85%_0%,rgba(20,184,166,0.12),transparent_28%),linear-gradient(180deg,#020617,#0f172a)]" />

      <div className="mx-auto flex min-h-screen max-w-7xl flex-col px-6 py-6 lg:px-8">
        <header className="flex items-center justify-between gap-4 py-4">
          <Link href="/" className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-emerald-300/10 ring-1 ring-emerald-300/20">
              <span className="h-4 w-4 rounded-full bg-emerald-300 shadow-[0_0_22px_rgba(52,211,153,0.9)]" />
            </span>
            <span className="text-lg font-semibold text-white">Caloria</span>
          </Link>
          <span className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-slate-400">
            dados locais
          </span>
        </header>

        <AnalyzerClient />
      </div>
    </main>
  );
}
