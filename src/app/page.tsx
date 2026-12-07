import Link from 'next/link';
import {
  ShieldCheck,
  MapPin,
  Ticket,
  SlidersHorizontal,
  QrCode,
  Sparkles,
} from 'lucide-react';

export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 px-4 py-8 md:px-8 md:py-12">
      <div className="max-w-5xl mx-auto space-y-10">
        {/* Encabezado */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-emerald-400" />
            <span className="font-bold tracking-tight text-lg text-white">
              IDENTICARD.ME
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
            <Link
              href="/cuenta"
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 font-medium transition"
            >
              Pasaporte QR
            </Link>
            <Link
              href="/directorio"
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 font-medium transition"
            >
              Circuito Territorial
            </Link>
            <Link
              href="/pozo"
              className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold transition"
            >
              Pozo del Día
            </Link>
          </div>
        </header>

        {/* Hero principal */}
        <section className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 md:p-10 space-y-6">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs uppercase tracking-wider text-emerald-400 font-semibold">
              Identidad, Confianza, Movilidad y Circuito Local
            </p>
            <h1 className="text-3xl md:text-5xl font-bold tracking-tight text-white">
              Tu pasaporte digital para movilidad, aliados y pozo comunitario
            </h1>
            <p className="text-sm md:text-base text-slate-300 leading-relaxed">
              Conecta unidades de transporte con verificación QR, beneficios en comercios y
              servicios del territorio, pases anuales con red de embajadores y rondas del pozo
              diario y sorteo de los jueves.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/cuenta"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold px-5 py-3 text-sm transition"
            >
              <QrCode className="w-4 h-4" />
              Abrir Cuenta y QR
            </Link>
            <Link
              href="/operacion"
              className="inline-flex items-center gap-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-semibold px-5 py-3 text-sm transition"
            >
              <SlidersHorizontal className="w-4 h-4 text-sky-400" />
              Panel de Operación
            </Link>
          </div>
        </section>

        {/* Accesos rápidos a módulos */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <Link
            href="/cuenta"
            className="rounded-2xl border border-slate-800 bg-slate-900 hover:border-emerald-500/40 p-6 space-y-2 transition"
          >
            <div className="flex items-center gap-2 text-emerald-400 text-sm font-semibold">
              <ShieldCheck className="w-4 h-4" />
              Pasaporte y Embajadores
            </div>
            <h2 className="text-lg font-bold text-white">Cuenta Unificada</h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Consulta tu código QR, vigencia anual, pases de pozo restantes, estado con Confiaf
              y comisiones por referidos.
            </p>
          </Link>

          <Link
            href="/directorio"
            className="rounded-2xl border border-slate-800 bg-slate-900 hover:border-amber-500/40 p-6 space-y-2 transition"
          >
            <div className="flex items-center gap-2 text-amber-400 text-sm font-semibold">
              <MapPin className="w-4 h-4" />
              Aliados Locales
            </div>
            <h2 className="text-lg font-bold text-white">Circuito Territorial</h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Explora hospedajes, gastronomía, comercios, turismo y talleres verificados con
              beneficios activos.
            </p>
          </Link>

          <Link
            href="/pozo"
            className="rounded-2xl border border-slate-800 bg-slate-900 hover:border-sky-500/40 p-6 space-y-2 transition"
          >
            <div className="flex items-center gap-2 text-sky-400 text-sm font-semibold">
              <Ticket className="w-4 h-4" />
              Rondas y Resultados
            </div>
            <h2 className="text-lg font-bold text-white">Pozo Diario y Jueves</h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Revisa recaudación, bolsa de premios, fondo comunitario y busca tickets o
              ganadores por número o contacto.
            </p>
          </Link>
        </section>
      </div>
    </main>
  );
}