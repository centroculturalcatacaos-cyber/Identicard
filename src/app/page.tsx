import Link from 'next/link';
import {
  ShieldCheck,
  MapPin,
  Ticket,
  Bike,
  Store,
  QrCode,
  Sparkles,
  SlidersHorizontal,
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
              IDENTICARD<span className="text-emerald-400">.ME</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
            <Link
              href="/cuenta"
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 font-medium transition"
            >
              Mi Tarjeta QR
            </Link>
            <Link
              href="/directorio"
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 font-medium transition"
            >
              Comercios y Unidades
            </Link>
            <Link
              href="/participar"
              className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition"
            >
              Participar / Activar
            </Link>
          </div>
        </header>

        {/* Hero principal */}
        <section className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 md:p-10 space-y-6">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs uppercase tracking-wider text-emerald-400 font-semibold">
              Comunidad de Beneficios, Transporte Verificado y Pozo Diario
            </p>
            <h1 className="text-3xl md:text-5xl font-bold tracking-tight text-white">
              Tu tarjeta digital para ahorrar en comercios y moverte con confianza
            </h1>
            <p className="text-sm md:text-base text-slate-300 leading-relaxed">
              Conecta personas con <strong>Tarjeta Identicard Anual (S/ 60)</strong>, mototaxis,
              motos lineales y taxis verificados por QR, negocios locales con descuentos reales y
              el <strong>Pozo Diario</strong> abierto para todos desde <strong>S/ 2</strong>.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/participar"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-5 py-3.5 text-sm transition"
            >
              <QrCode className="w-4 h-4" />
              Entrar al Pozo o Activar Tarjeta
            </Link>
            <Link
              href="/pozo"
              className="inline-flex items-center gap-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-semibold px-5 py-3.5 text-sm transition"
            >
              <Ticket className="w-4 h-4 text-emerald-400" />
              Verificar Ticket del Pozo
            </Link>
          </div>
        </section>

        {/* Los 4 roles claros del ecosistema */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Link
            href="/participar"
            className="rounded-2xl border border-slate-800 bg-slate-900 hover:border-amber-500/40 p-6 space-y-2 transition"
          >
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-amber-400 text-sm font-semibold">
                <ShieldCheck className="w-4 h-4" />
                Para Personas (Civiles)
              </span>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300">
                S/ 60 / año
              </span>
            </div>
            <h2 className="text-lg font-bold text-white">Tarjeta Digital Identicard</h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Descuentos permanentes en negocios aliados, llamada directa a motorizados
              verificados, 30 pases de cortesía al Pozo y S/ 20 por cada socio que invites.
            </p>
          </Link>

          <Link
            href="/participar"
            className="rounded-2xl border border-slate-800 bg-slate-900 hover:border-emerald-500/40 p-6 space-y-2 transition"
          >
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-emerald-400 text-sm font-semibold">
                <Ticket className="w-4 h-4" />
                Para el Público en General
              </span>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300">
                S/ 2 / jugada
              </span>
            </div>
            <h2 className="text-lg font-bold text-white">Ticket Pozo Diario</h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Participación directa en el sorteo del día. Un ticket rápido y transparente sin
              necesidad de afiliación anual.
            </p>
          </Link>

          <Link
            href="/participar"
            className="rounded-2xl border border-slate-800 bg-slate-900 hover:border-sky-500/40 p-6 space-y-2 transition"
          >
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sky-400 text-sm font-semibold">
                <Bike className="w-4 h-4" />
                Mototaxi, Moto Lineal y Taxi
              </span>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-sky-500/15 text-sky-300">
                S/ 3 / día activo
              </span>
            </div>
            <h2 className="text-lg font-bold text-white">Motorizado Verificado + Pozo</h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Activa tu identificación con QR en el directorio para que los tarjetahabientes te
              llamen y entra automáticamente al Pozo Diario con tu placa.
            </p>
          </Link>

          <Link
            href="/directorio"
            className="rounded-2xl border border-slate-800 bg-slate-900 hover:border-purple-500/40 p-6 space-y-2 transition"
          >
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-purple-400 text-sm font-semibold">
                <Store className="w-4 h-4" />
                Negocios y Servicios Locales
              </span>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-purple-500/15 text-purple-300">
                Ingreso Gratis
              </span>
            </div>
            <h2 className="text-lg font-bold text-white">Comercios Aliados</h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Súmate gratis ofreciendo un beneficio real a los portadores de la Tarjeta Identicard y
              recibe clientes verificados todos los días.
            </p>
          </Link>
        </section>

        {/* Acceso discreto a administración */}
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-900 pt-6 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-slate-600" />
            <span>Identicard.me · Circuito de Confianza y Movilidad</span>
          </div>
          <Link
            href="/operacion"
            className="inline-flex items-center gap-1.5 text-slate-400 hover:text-white transition"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Consola de Operación</span>
          </Link>
        </footer>
      </div>
    </main>
  );
}