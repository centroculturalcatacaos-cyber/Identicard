import Link from 'next/link';
import {
  ShieldCheck,
  MapPin,
  Ticket,
  Bike,
  Store,
  Compass,
  QrCode,
  Sparkles,
  Clock,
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
    aliados: 'Picanterías, chicheríos, joyería y mototaxis verificadas',
    color: 'from-amber-600 to-orange-700',
  },
  {
    nombre: 'Lobitos',
    region: 'Talara · Piura',
    etiqueta: 'Surf, Playa y Olas',
    aliados: 'Hospedajes, escuelas de surf, cafés y movilidad local',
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
    <main className="min-h-screen bg-[#FAF8F5] text-slate-900 selection:bg-orange-500 selection:text-white">
      {/* Barra superior limpia y confiable */}
      <header className="sticky top-0 z-30 bg-[#FAF8F5]/95 backdrop-blur border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-[#0B1F3A] flex items-center justify-center text-amber-400 shadow-sm">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <span className="font-extrabold tracking-tight text-lg text-[#0B1F3A] block leading-none">
                IDENTICARD<span className="text-emerald-600">.ME</span>
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                Pasaporte Viajero Perú
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-700">
            <a href="#destinos" className="hover:text-[#0B1F3A] transition">
              Destinos
            </a>
            <a href="#pasaportes" className="hover:text-[#0B1F3A] transition">
              Pasaportes
            </a>
            <a href="#ecosistema" className="hover:text-[#0B1F3A] transition">
              Comunidad
            </a>
            <Link href="/pozo" className="hover:text-emerald-700 transition">
              Pozo 8:00 PM
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/cuenta"
              className="hidden sm:inline-flex px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-[#0B1F3A] transition"
            >
              Mi Pasaporte
            </Link>
            <Link
              href="/participar"
              className="px-4 py-2.5 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-xs sm:text-sm font-extrabold shadow-md shadow-orange-600/20 transition"
            >
              Activar Ahora
            </Link>
          </div>
        </div>
      </header>

      {/* HERO PRINCIPAL (Azul profundo + botón Coral de alto contraste) */}
      <section className="bg-[#0B1F3A] text-white relative overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 py-12 md:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-amber-300 text-xs font-bold">
              <MapPin className="w-3.5 h-3.5" />
              <span>Catacaos · Lobitos · Pimentel · Paracas y todo el Perú</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.12]">
              Viaja, consume y muévete con{' '}
              <span className="text-amber-400">precio justo y confianza</span> en cada destino.
            </h1>

            <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl">
              Con tu <strong>Pasaporte Identicard</strong> accedes a descuentos reales en
              restaurantes, hoteles y tours, llamas directo a{' '}
              <strong>mototaxis y taxis verificados por QR</strong>, y participas todos los días
              en el <strong>Pozo de las 8:00 PM</strong>.
            </p>

            {/* Botones principales con jerarquía visual clara */}
            <div className="flex flex-col sm:flex-row gap-3.5 pt-1">
              <Link
                href="/participar"
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#EA580C] hover:bg-orange-600 text-white font-extrabold px-6 py-4 text-base shadow-lg shadow-orange-600/30 transition"
              >
                <QrCode className="w-5 h-5" />
                <span>Obtener Pasaporte o Entrar al Pozo</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                href="/directorio"
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-bold px-6 py-4 text-base transition"
              >
                <Compass className="w-5 h-5 text-emerald-400" />
                <span>Explorar Comercios y Tours</span>
              </Link>
            </div>

            {/* Indicadores rápidos de confianza */}
            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/10 text-xs sm:text-sm">
              <div>
                <p className="font-extrabold text-amber-400 text-lg sm:text-xl">Desde S/ 15</p>
                <p className="text-slate-300">Pase Turista 7 días</p>
              </div>
              <div>
                <p className="font-extrabold text-emerald-400 text-lg sm:text-xl">100% QR</p>
                <p className="text-slate-300">Unidades y locales reales</p>
              </div>
              <div>
                <p className="font-extrabold text-sky-300 text-lg sm:text-xl">8:00 PM</p>
                <p className="text-slate-300">Pozo diario desde S/ 2</p>
              </div>
            </div>
          </div>

          {/* Tarjeta visual del Pasaporte Digital (Efecto Dotación) */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-[#102A4C] to-emerald-950 border border-white/20 p-6 sm:p-7 shadow-2xl space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-widest text-amber-300 font-bold">
                    Pasaporte Digital Oficial
                  </p>
                  <h2 className="text-xl font-extrabold text-white">IDENTICARD.ME</h2>
                </div>
                <span className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-bold">
                  ACTIVO · PERÚ
                </span>
              </div>

              <div className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-2.5 text-xs text-slate-200">
                <div className="flex items-center gap-2.5">
                  <BadgePercent className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Descuentos directos en picanterías, hoteles y artesanías</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Bike className="w-4 h-4 text-sky-400 shrink-0" />
                  <span>Directorio de mototaxis, motos y taxis verificados</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Compass className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Tarifa preferencial en tours y agencias aliadas</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Ticket className="w-4 h-4 text-orange-400 shrink-0" />
                  <span>Jugadas incluidas para el Pozo Diario de las 8:00 PM</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-white/10">
                <div>
                  <p className="text-[11px] text-slate-400">Membresía Anual</p>
                  <p className="text-2xl font-extrabold text-white">
                    S/ 60 <span className="text-xs font-normal text-slate-300">/ 365 días</span>
                  </p>
                </div>
                <Link
                  href="/participar"
                  className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs transition"
                >
                  Activar mi Pasaporte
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
              Un solo pasaporte para disfrutar lo mejor de cada destino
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
              href="/directorio"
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

      {/* COMPARADOR DE PASAPORTES (Efecto Ancla: Turista 7 días vs. Anual) */}
      <section id="pasaportes" className="bg-white border-y border-slate-200 py-14 px-4">
        <div className="max-w-5xl mx-auto space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-amber-600">
              Para Viajeros y Vecinos
            </p>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-[#0B1F3A]">
              Elige tu Pasaporte Identicard
            </h2>
            <p className="text-sm text-slate-600">
              Ahorra desde tu primer consumo o traslado. Sin renovaciones ocultas ni letras
              pequeñas.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            {/* Opción 1: Pase Turista 7 días */}
            <div className="rounded-3xl border border-slate-200 bg-[#FAF8F5] p-7 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-full bg-sky-100 text-sky-800 text-xs font-extrabold">
                    IDEAL ESCAPADA
                  </span>
                  <span className="text-xs font-bold text-slate-500">Vigencia: 7 días</span>
                </div>
                <div>
                  <h3 className="text-2xl font-extrabold text-[#0B1F3A]">Pase Turista</h3>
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
                    <span>Contacto directo con mototaxis y taxis verificados</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      Incluye <strong>3 jugadas de cortesía</strong> al Pozo de las 8:00 PM
                    </span>
                  </li>
                </ul>
              </div>

              <Link
                href="/participar"
                className="w-full text-center rounded-2xl bg-[#0B1F3A] hover:bg-slate-800 text-white font-extrabold py-3.5 text-sm transition"
              >
                Activar Pase Turista (S/ 15)
              </Link>
            </div>

            {/* Opción 2: Pasaporte Anual (Más elegido - borde dorado y botón coral) */}
            <div className="rounded-3xl border-2 border-amber-500 bg-white p-7 shadow-xl flex flex-col justify-between space-y-6 relative">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold">
                    MÁS ELEGIDO · AHORRO TOTAL
                  </span>
                  <span className="text-xs font-bold text-emerald-700">365 días</span>
                </div>
                <div>
                  <h3 className="text-2xl font-extrabold text-[#0B1F3A]">Pasaporte Anual</h3>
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
                    <span>
                      Incluye <strong>30 jugadas de cortesía</strong> al Pozo de las 8:00 PM
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>Gana S/ 20</strong> por cada amigo o turista que active su Pasaporte
                      Anual con tu código
                    </span>
                  </li>
                </ul>
              </div>

              <Link
                href="/participar"
                className="w-full text-center rounded-2xl bg-[#EA580C] hover:bg-orange-700 text-white font-extrabold py-3.5 text-sm shadow-md shadow-orange-600/20 transition"
              >
                Obtener Pasaporte Anual (S/ 60)
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* EL POZO DIARIO DE LAS 8:00 PM (Motor de tráfico diario para todo el Perú) */}
      <section className="max-w-6xl mx-auto px-4 py-14">
        <div className="rounded-3xl bg-gradient-to-r from-emerald-800 to-[#0B1F3A] text-white p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-lg">
          <div className="lg:col-span-8 space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 text-xs font-extrabold">
              <Clock className="w-3.5 h-3.5" />
              <span>SORTEO TODOS LOS DÍAS · 8:00 PM EN PUNTO</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold">
              ¿Aún no viajas? Participa hoy en el Pozo Diario por solo S/ 2
            </h2>
            <p className="text-sm sm:text-base text-slate-200 max-w-2xl leading-relaxed">
              Cualquier persona en el Perú puede comprar su ticket del día por{' '}
              <strong>S/ 2</strong> (y los motorizados activos entran automático con sus{' '}
              <strong>S/ 3</strong>). Transparencia total en vivo y apoyo directo a campañas
              sociales comunitarias.
            </p>
          </div>

          <div className="lg:col-span-4 flex flex-col gap-3">
            <Link
              href="/participar"
              className="w-full text-center rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold py-4 px-5 text-sm shadow-md transition"
            >
              Comprar Ticket Pozo Hoy (S/ 2)
            </Link>
            <Link
              href="/pozo"
              className="w-full text-center rounded-2xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-bold py-3 px-5 text-xs transition"
            >
              Ver Pozo Acumulado y Ganadores
            </Link>
          </div>
        </div>
      </section>

      {/* LOS 4 ACTORES DEL ECOSISTEMA (Cómo crecen y ganan todos) */}
      <section id="ecosistema" className="max-w-6xl mx-auto px-4 pb-16 space-y-8">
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
              Activan su <strong>Pasaporte Identicard</strong> (S/ 15 turista o S/ 60 anual) para
              ahorrar en cada parada y ganar S/ 20 por cada socio referido.
            </p>
          </div>

          <div className="rounded-3xl bg-white border border-slate-200 p-6 space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center">
              <Bike className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-lg text-[#0B1F3A]">2. Motorizados</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Mototaxis, motos lineales y taxis activan su ficha verificada por{' '}
              <strong>S/ 3 el día trabajado</strong> y entran automático al Pozo de las 8:00 PM.
            </p>
          </div>

          <div className="rounded-3xl bg-white border border-slate-200 p-6 space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Store className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-lg text-[#0B1F3A]">3. Negocios Locales</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Ingresan <strong>gratis</strong> ofreciendo un beneficio real. Si desean aparecer
              primeros en el mapa turístico, acceden al plan destacado (S/ 30/mes).
            </p>
          </div>

          <div className="rounded-3xl bg-white border border-slate-200 p-6 space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-lg text-[#0B1F3A]">4. Agencias de Viaje</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Publican sus tours y full days sin costo fijo, conectando directo con viajeros
              activos en Catacaos, Lobitos, Pimentel y Paracas.
            </p>
          </div>
        </div>
      </section>

      {/* Pie de página */}
      <footer className="bg-[#0B1F3A] text-slate-400 py-8 px-4 text-xs">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>
            <strong className="text-white">IDENTICARD.ME</strong> · Comunidad de Turismo,
            Movilidad Verificada y Beneficios Locales.
          </p>
          <div className="flex items-center gap-4">
            <Link href="/pozo" className="hover:text-white transition">
              Pozo 8:00 PM
            </Link>
            <Link href="/directorio" className="hover:text-white transition">
              Directorio
            </Link>
            <Link href="/operacion" className="hover:text-white transition">
              Operación
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}