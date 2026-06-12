import Link from "next/link";

export default function Home() {
  return (
    <div className="relative isolate overflow-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top_left,rgba(34,197,94,0.22),transparent_32%),radial-gradient(circle_at_80%_20%,rgba(20,184,166,0.16),transparent_28%),linear-gradient(180deg,#020617_0%,#0f172a_52%,#020617_100%)]" />
      <div className="pointer-events-none absolute inset-0 -z-10 opacity-30 [background-image:linear-gradient(rgba(148,163,184,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.08)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(circle_at_50%_20%,black,transparent_72%)]" />

      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-8">
        <Link href="/" className="group flex items-center gap-3" aria-label="Caloria home">
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-emerald-400/15 ring-1 ring-emerald-300/30 transition group-hover:scale-105">
            <span className="h-4 w-4 rounded-full bg-emerald-300 shadow-[0_0_30px_rgba(52,211,153,0.8)]" />
          </span>
          <span className="text-lg font-semibold tracking-tight text-slate-100">Caloria</span>
        </Link>

        <nav className="hidden items-center gap-8 text-sm text-slate-300 md:flex">
          <a href="#como-funciona">Como funciona</a>
          <a href="#privacidade">Privacidade</a>
          <Link
            href="/app"
            className="rounded-full bg-emerald-300 px-4 py-2 font-medium text-slate-950 shadow-[0_0_28px_rgba(110,231,183,0.32)] transition hover:bg-emerald-200"
          >
            Entrar no app
          </Link>
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-7xl items-center gap-14 px-6 py-16 sm:py-24 lg:grid-cols-[1.02fr_0.98fr] lg:px-8 lg:py-28">
          <div className="max-w-3xl">
            <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-4 py-2 text-sm text-emerald-100">
              <span className="h-2 w-2 rounded-full bg-emerald-300 shadow-[0_0_16px_rgba(52,211,153,1)]" />
              IA para refeições reais, não tabelas genéricas
            </p>

            <h1 className="max-w-4xl text-5xl font-semibold tracking-tight text-white sm:text-6xl lg:text-7xl">
              Tire uma foto. Entenda as calorias.
            </h1>

            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300">
              O Caloria analisa sua refeição por imagem e transforma o prato em uma estimativa clara de calorias,
              proteínas, carboidratos e gorduras — direto no navegador, sem login e sem banco de dados.
            </p>

            <div className="mt-9 flex flex-col gap-4 sm:flex-row">
              <Link
                href="/app"
                className="inline-flex items-center justify-center rounded-full bg-emerald-300 px-7 py-4 text-base font-semibold text-slate-950 shadow-[0_0_42px_rgba(52,211,153,0.32)] transition hover:-translate-y-0.5 hover:bg-emerald-200 focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:ring-offset-2 focus:ring-offset-slate-950"
              >
                Analisar minha refeição
                <span aria-hidden="true" className="ml-2">→</span>
              </Link>
              <a
                href="#privacidade"
                className="inline-flex items-center justify-center rounded-full border border-slate-700 bg-slate-900/50 px-7 py-4 text-base font-semibold text-slate-200 transition hover:border-emerald-300/40 hover:bg-slate-900"
              >
                Ver como seus dados ficam privados
              </a>
            </div>

            <dl id="privacidade" className="mt-12 grid gap-4 sm:grid-cols-3">
              <PrivacyCard value="0" label="login necessário" />
              <PrivacyCard value="0" label="serviços externos na tela inicial" />
              <PrivacyCard value="local" label="dados no seu navegador" />
            </dl>
          </div>

          <MealMockup />
        </section>

        <section id="como-funciona" className="mx-auto max-w-7xl px-6 pb-24 lg:px-8">
          <div className="grid gap-4 md:grid-cols-3">
            <StepCard
              number="1"
              title="Envie a foto"
              text="Arraste uma imagem da refeição ou escolha no dispositivo."
            />
            <StepCard
              number="2"
              title="A IA interpreta o prato"
              text="O modelo identifica alimentos, porções e composição aproximada."
            />
            <StepCard
              number="3"
              title="Acompanhe sem conta"
              text="O histórico fica no localStorage, somente neste navegador."
            />
          </div>
        </section>
      </main>
    </div>
  );
}

function PrivacyCard({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur">
      <dt className="text-3xl font-semibold tracking-tight text-emerald-200">{value}</dt>
      <dd className="mt-2 text-sm leading-6 text-slate-400">{label}</dd>
    </div>
  );
}

function StepCard({ number, title, text }: { number: string; title: string; text: string }) {
  return (
    <div className="group rounded-3xl border border-white/10 bg-slate-900/50 p-6 transition hover:-translate-y-1 hover:border-emerald-300/30 hover:bg-slate-900/80">
      <div className="mb-6 grid h-11 w-11 place-items-center rounded-2xl bg-emerald-300/10 font-mono text-sm text-emerald-200 ring-1 ring-emerald-300/20">
        {number}
      </div>
      <h2 className="text-xl font-semibold text-white">{title}</h2>
      <p className="mt-3 leading-7 text-slate-400">{text}</p>
    </div>
  );
}

function MealMockup() {
  return (
    <div className="relative mx-auto w-full max-w-xl">
      <div className="absolute -left-10 top-10 h-40 w-40 rounded-full bg-emerald-400/20 blur-3xl" />
      <div className="absolute -right-8 bottom-8 h-52 w-52 rounded-full bg-teal-400/10 blur-3xl" />

      <div className="relative rounded-[2.5rem] border border-white/10 bg-slate-900/70 p-4 shadow-2xl shadow-black/40 backdrop-blur-xl">
        <div className="rounded-[2rem] border border-white/10 bg-gradient-to-b from-slate-900 to-slate-950 p-5">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div>
              <p className="text-sm text-slate-400">Análise estimada</p>
              <p className="text-2xl font-semibold text-white">Almoço completo</p>
            </div>
            <span className="rounded-full bg-emerald-300/10 px-3 py-1 text-sm text-emerald-200 ring-1 ring-emerald-300/20">
              IA pronta
            </span>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-[1fr_0.78fr]">
            <div className="relative min-h-[360px] overflow-hidden rounded-[1.75rem] bg-slate-800 p-5 ring-1 ring-white/10">
              <div className="absolute inset-4 rounded-[1.5rem] bg-slate-950" />
              <div className="relative mx-auto mt-8 h-72 w-72 rounded-full bg-slate-900 ring-1 ring-white/10 shadow-[inset_0_0_70px_rgba(15,23,42,1)]">
                <div className="absolute left-14 top-14 h-36 w-36 rounded-full bg-orange-300/80 blur-[1px]" />
                <div className="absolute right-12 top-20 h-32 w-32 rounded-full bg-emerald-400/80 blur-[1px]" />
                <div className="absolute bottom-16 left-24 h-28 w-44 rounded-full bg-amber-300/80 blur-[1px]" />
                <div className="absolute left-1/2 top-1/2 h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-white/20" />
                <div className="absolute inset-x-8 bottom-8 rounded-2xl bg-black/45 p-4 backdrop-blur">
                  <p className="text-sm text-slate-300">Foto da refeição</p>
                  <p className="mt-1 text-xs text-slate-500">drag & drop / botão de upload</p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <MacroCard label="Calorias" value="642" unit="kcal" color="bg-emerald-300" />
              <MacroCard label="Proteínas" value="38" unit="g" color="bg-teal-300" />
              <MacroCard label="Carboidratos" value="72" unit="g" color="bg-amber-300" />
              <MacroCard label="Gorduras" value="21" unit="g" color="bg-rose-300" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MacroCard({
  label,
  value,
  unit,
  color,
}: {
  label: string;
  value: string;
  unit: string;
  color: string;
}) {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{label}</p>
        <span className={`h-2.5 w-2.5 rounded-full ${color}`} />
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-white">
        {value} <span className="text-base font-medium text-slate-500">{unit}</span>
      </p>
    </div>
  );
}
