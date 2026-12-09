import Link from 'next/link';
import {
  ShieldCheck,
  MapPin,
  CarFront,
  Store,
  Compass,
  QrCode,
  CheckCircle2,
  ArrowRight,
  BadgePercent,
  Users,
} from 'lucide-react';

const DESTINOS = [
  {
    nombre: 'Catacaos',
    region: 'Piura',
    etiqueta: 'Gastronomía y Filigrana',
    aliados: 'Picanterías, chicheríos, joyería y transporte seguro verificado',
    color: 'from-amber-600 to-orange-700',
  },
  {
    nombre: 'Lobitos',
    region: 'Talara · Piura',
    etiqueta: 'Surf, Playa y Olas',
    aliados: 'Hospedajes, escuelas de surf, cafés y transporte local',
    color: 'from-sky-600 to-blue-800',
  },
  {
    nombre: 'Pimentel',
    region: 'Chiclayo · Lambayeque',
    etiqueta: 'Muelle, Mar y Caballitos',
    aliados: 'Restaurantes marinos, tours y transporte seguro',
    color: 'from-teal-600 to-emerald-800',
  },
  {
    nombre: 'Paracas',
    region: 'Ica',
    etiqueta: 'Reserva y Náutica',
    aliados: 'Agencias de viaje, full days, hoteles y gastronomía',
    color: 'from-indigo-600 to-slate-900',
  },
];

export default function HomePage() {
  return (
    <main className="min-h-screen overflow-x-hidden bg-[#FAF8F5] text-slate-900 selection:bg-orange-500 selection:text-white">
      {/* HERO PRINCIPAL */}
      <section className="bg-[#0B1F3A] text-white relative overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 py-12 md:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6 min-w-0">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-amber-300 text-xs font-bold">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>Catacaos · Lobitos · Pimentel · Paracas y todo el Perú</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.12]">
              Viaja, consume y muévete con{' '}
              <span className="text-amber-400">precio justo y confianza</span> en cada destino.
            </h1>

            <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl">
              Con tu <strong>Identicard</strong> accedes a descuentos reales en restaurantes,
              hoteles y tours, y contactas directo a nuestra red de{' '}
              <strong>transporte seguro (mototaxis, motos lineales y taxis verificados)</strong>{' '}
              con atención por WhatsApp y QR.
            </p>

            <div className="flex flex-col sm:flex-row gap-3.5 pt-1">
              <Link
                href="/participar"
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#EA580C] hover:bg-orange-600 text-white font-extrabold px-6 py-4 text-base shadow-lg shadow-orange-600/30 transition"
              >
                <QrCode className="w-5 h-5 shrink-0" />
                <span>Activar Mi Identicard</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </Link>

              <Link
                href="/directorio"
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-bold px-6 py-4 text-base transition"
              >
                <Compass className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>Explorar Comercios y Tours</span>
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/10 text-xs sm:text-sm">
              <div>
                <p className="font-extrabold text-amber-400 text-lg sm:text-xl">Desde S/ 15</p>
                <p className="text-slate-300">Identicard Turista 7 días</p>
              </div>
              <div>
                <p className="font-extrabold text-emerald-400 text-lg sm:text-xl">100% QR</p>
                <p className="text-slate-300">Explora comercios y tours con tu Identicard.</p>
              </div>
              <div>
                <p className="font-extrabold text-sky-300 text-lg sm:text-xl">Comunidad</p>
                <p className="text-slate-300">El turismo local depende de nosotros mismos</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 min-w-0">
            <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-[#102A4C] to-emerald-950 border border-white/20 p-6 sm:p-7 shadow-2xl space-y-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] uppercase tracking-widest text-amber-300 font-bold">
                    Mi Identicard Digital
                  </p>
                  <h2 className="text-xl font-extrabold text-white">IDENTICARD.ME</h2>
                </div>
                <span className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-bold shrink-0">
                  ACTIVO · PERÚ
                </span>
              </div>

              <div className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-2.5 text-xs text-slate-200">
                <div className="flex items-center gap-2.5">
                  <BadgePercent className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Descuentos directos en restaurantes, hoteles y negocios locales</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <CarFront className="w-4 h-4 text-sky-400 shrink-0" />
                  <span>Directorio de transporte seguro: mototaxis, motos lineales y taxis verificados</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Compass className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Tarifa preferencial en tours y agencias aliadas</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Users className="w-4 h-4 text-orange-400 shrink-0" />
                  <span>Enlace de Embajador con S/ 20 por socio anual referido</span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                <div>
                  <p className="text-[11px] text-slate-400">Identicard Anual</p>
                  <p className="text-2xl font-extrabold text-white">
                    S/ 60 <span className="text-xs font-normal text-slate-300">/ 365 días</span>
                  </p>
                </div>
                <Link
                  href="/participar"
                  className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs transition shrink-0"
                >
                  Activar Mi Identicard
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECCIÓN DE DESTINOS EMBLEMÁTICOS */}
      <section id="destinos" className="max-w-6xl mx-auto px-4 py-14 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
              Rutas y Comunidades Activas
            </p>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-[#0B1F3A]">
              Tu Identicard en cada destino para disfrutar lo mejor del lugar
            </h2>
          </div>
          <Link
            href="/directorio"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#EA580C] hover:underline"
          >
            <span>Ver todos los locales y rutas</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {DESTINOS.map((dest) => (
            <Link
              key={dest.nombre}
              href={`/directorio?destino=${encodeURIComponent(dest.nombre)}`}
              className="group rounded-3xl overflow-hidden bg-white border border-slate-200 shadow-sm hover:shadow-xl transition flex flex-col justify-between"
            >
              <div className={`bg-gradient-to-br ${dest.color} p-6 text-white space-y-2`}>
                <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-black/25">
                  {dest.region}
                </span>
                <h3 className="text-2xl font-extrabold">{dest.nombre}</h3>
                <p className="text-xs font-semibold text-white/90">{dest.etiqueta}</p>
              </div>
              <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
                <p className="text-xs text-slate-600 leading-relaxed">{dest.aliados}</p>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0B1F3A] group-hover:text-[#EA580C] transition">
                  <span>Explorar beneficios</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* COMPARADOR DE IDENTICARD */}
      <section id="identicards" className="bg-white border-y border-slate-200 py-14 px-4">
        <div className="max-w-5xl mx-auto space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-amber-600">
              Para Viajeros y Vecinos
            </p>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-[#0B1F3A]">
              Elige Tu Identicard
            </h2>
            <p className="text-sm text-slate-600">
              Queremos que los viajeros y residentes puedan disfrutar de los mejores lugares y servicios locales con facilidades.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            <div className="rounded-3xl border border-slate-200 bg-[#FAF8F5] p-7 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-full bg-sky-100 text-sky-800 text-xs font-extrabold">
                    IDEAL ESCAPADA
                  </span>
                  <span className="text-xs font-bold text-slate-500">Vigencia: 7 días</span>
                </div>
                <div>
                  <h3 className="text-2xl font-extrabold text-[#0B1F3A]">Identicard Turista</h3>
                  <p className="text-3xl font-extrabold text-slate-900 mt-2">
                    S/ 15 <span className="text-xs font-normal text-slate-500">pago único</span>
                  </p>
                </div>
                <ul className="space-y-2.5 text-sm text-slate-700">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Descuentos en comercios, hoteles y tours por 7 días</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Contacto directo con unidades de transporte seguro (mototaxis, motos lineales y taxis verificados)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Acceso digital desde celular o laptop con tu PIN</span>
                  </li>
                </ul>
              </div>

              <Link
                href="/participar"
                className="w-full text-center rounded-2xl bg-[#0B1F3A] hover:bg-slate-800 text-white font-extrabold py-3.5 text-sm transition"
              >
                Activar Identicard Turista (S/ 15)
              </Link>
            </div>

            <div className="rounded-3xl border-2 border-amber-500 bg-white p-7 shadow-xl flex flex-col justify-between space-y-6 relative">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold">
                    MÁS ELEGIDO · AHORRO TOTAL
                  </span>
                  <span className="text-xs font-bold text-emerald-700">365 días</span>
                </div>
                <div>
                  <h3 className="text-2xl font-extrabold text-[#0B1F3A]">Identicard Anual</h3>
                  <p className="text-3xl font-extrabold text-slate-900 mt-2">
                    S/ 60{' '}
                    <span className="text-xs font-normal text-slate-500">
                      (equivale a S/ 5 al mes)
                    </span>
                  </p>
                </div>
                <ul className="space-y-2.5 text-sm text-slate-700">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Beneficios ilimitados todo el año en todos los destinos del Perú</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Directorio priorizado de comercios, agencias y transporte seguro</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>Gana S/ 20</strong> por cada amigo o turista que active su Identicard
                      Anual con tu código
                    </span>
                  </li>
                </ul>
              </div>

              <Link
                href="/participar"
                className="w-full text-center rounded-2xl bg-[#EA580C] hover:bg-orange-700 text-white font-extrabold py-3.5 text-sm shadow-md shadow-orange-600/20 transition"
              >
                Activar Identicard Anual (S/ 60)
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* LOS 4 ACTORES DEL ECOSISTEMA */}
      <section id="ecosistema" className="max-w-6xl mx-auto px-4 py-14 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
            Ecosistema Colaborativo
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B1F3A]">
            Una comunidad donde todos ganan
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="rounded-3xl bg-white border border-slate-200 p-6 space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-lg text-[#0B1F3A]">1. Viajeros y Vecinos</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Activan su <strong>Identicard</strong> (S/ 15 turista o S/ 60 anual) para ahorrar en
              cada parada y ganar S/ 20 por cada socio referido.
            </p>
          </div>

          <div className="rounded-3xl bg-white border border-slate-200 p-6 space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center">
              <CarFront className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-lg text-[#0B1F3A]">2. Transporte Seguro</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Mototaxis, motos lineales y taxis verificados se activan y obtienen su ficha de
              identificación dentro de nuestra área de transporte seguro para la comunidad.
            </p>
          </div>

          <div className="rounded-3xl bg-white border border-slate-200 p-6 space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Store className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-lg text-[#0B1F3A]">3. Negocios Locales</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Ingresan <strong>a nuestra comunidad</strong> ofreciendo un beneficio a nuestros socios y
              visitantes, integrando parte del circuito turístico que promovemos.
            </p>
          </div>

          <div className="rounded-3xl bg-white border border-slate-200 p-6 space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-lg text-[#0B1F3A]">4. Agencias y Guías</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Son parte de nuestra comunidad, quienes ofrecen sus rutas, tours y experiencias, conectando directo con
              viajeros en Catacaos, Lobitos, Pimentel, Paracas y cualquier destino.
            </p>
          </div>
        </div>
      </section>

      {/* Pie de página sin enlace público a /operacion */}
      <footer className="bg-[#0B1F3A] text-slate-400 py-8 px-4 text-xs">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>
            <strong className="text-white">IDENTICARD.ME</strong> · Identicard Perú, Transporte
            Seguro y Beneficios Locales.
          </p>
          <div className="flex items-center gap-4">
            <Link href="/cuenta" className="hover:text-white transition">
              Mi Identicard
            </Link>
            <Link href="/directorio" className="hover:text-white transition">
              Directorio
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}