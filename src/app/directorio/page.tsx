'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  MapPin,
  Store,
  Bike,
  MessageCircle,
  CheckCircle2,
  ShieldCheck,
  Search,
  Sparkles,
} from 'lucide-react';
import { supabasePublic } from '@/lib/supabase/public';

type BeneficioItem = {
  id: string;
  business_id: string;
  title: string;
  description: string | null;
  is_active: boolean;
};

type NegocioAprobado = {
  id: string;
  name: string;
  slug: string;
  category: string;
  description: string | null;
  address: string | null;
  whatsapp: string | null;
  logo_url?: string | null;
  photo_url?: string | null;
  status: string;
  benefits?: BeneficioItem[];
};

type TransportistaActivoHoy = {
  id: string;
  nombre_completo: string;
  tipo_vehiculo: string;
  placa: string;
  zona_operacion: string;
  whatsapp: string;
  fecha_jornada: string;
};

const CATEGORIAS_FILTRO = [
  { id: 'todos', label: 'Todos' },
  { id: 'restaurante', label: 'Restaurantes' },
  { id: 'hotel', label: 'Hoteles' },
  { id: 'farmacia', label: 'Farmacias' },
  { id: 'tienda', label: 'Tiendas' },
  { id: 'agencia', label: 'Agencias' },
  { id: 'artesano', label: 'Artesanos' },
  { id: 'guia', label: 'Guías' },
  { id: 'eventos', label: 'Eventos' },
];

const ETIQUETA_CATEGORIA: Record<string, string> = {
  restaurante: 'Restaurante / Gastronomía',
  hotel: 'Hotel / Hospedaje',
  farmacia: 'Farmacia / Salud',
  tienda: 'Tienda / Comercio',
  comercio: 'Comercio Local',
  agencia: 'Agencia de Viajes',
  artesano: 'Artesano / Taller',
  guia: 'Guía Local',
  eventos: 'Eventos y Espectáculos',
};

function fechaHoyLima(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function limpiarUrlImagen(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const limpia = raw.trim();
  if (!limpia) return null;
  if (limpia.startsWith('http://') || limpia.startsWith('https://') || limpia.startsWith('/')) {
    return limpia;
  }
  return null;
}

function construirUrlWhatsApp(rawTelefono: string | null | undefined, mensaje: string): string | null {
  if (!rawTelefono) return null;
  const digitos = rawTelefono.replace(/\D/g, '');
  if (!digitos) return null;
  const numero =
    digitos.startsWith('51') && digitos.length >= 11
      ? digitos.slice(0, 11)
      : digitos.length === 9
        ? `51${digitos}`
        : digitos;
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;
}

export default function DirectorioPage() {
  const [vista, setVista] = useState<'comercios' | 'transporte'>('comercios');
  const [categoriaFiltro, setCategoriaFiltro] = useState<string>('todos');
  const [busqueda, setBusqueda] = useState('');

  const [negocios, setNegocios] = useState<NegocioAprobado[]>([]);
  const [transportistasHoy, setTransportistasHoy] = useState<TransportistaActivoHoy[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [imagenesRotas, setImagenesRotas] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const params =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const destinoQuery = params?.get('destino')?.trim();
    if (destinoQuery) {
      setBusqueda(destinoQuery);
    }
    const catQuery = params?.get('categoria')?.trim().toLowerCase();
    if (catQuery) {
      setCategoriaFiltro(catQuery);
    }
    const vistaQuery = params?.get('vista')?.trim().toLowerCase();
    if (vistaQuery === 'transporte') {
      setVista('transporte');
    }

    async function cargarDirectorio() {
      setCargando(true);
      setErrorCarga(null);

      try {
        const { data: bizData, error: errBiz } = await supabasePublic
          .from('businesses')
          .select(
            'id, name, slug, category, description, address, whatsapp, logo_url, photo_url, status'
          )
          .eq('status', 'active')
          .order('created_at', { ascending: false });

        if (errBiz) {
          setErrorCarga(errBiz.message);
          setNegocios([]);
        } else {
          const listaBiz = (bizData ?? []) as NegocioAprobado[];
          const idsBiz = listaBiz.map((b) => b.id);

          const beneficiosPorNegocio: Record<string, BeneficioItem[]> = {};
          if (idsBiz.length > 0) {
            const { data: benData } = await supabasePublic
              .from('business_benefits')
              .select('id, business_id, title, description, is_active')
              .in('business_id', idsBiz);

            for (const ben of (benData ?? []) as BeneficioItem[]) {
              if (!beneficiosPorNegocio[ben.business_id]) {
                beneficiosPorNegocio[ben.business_id] = [];
              }
              beneficiosPorNegocio[ben.business_id].push(ben);
            }
          }

          setNegocios(
            listaBiz.map((b) => ({
              ...b,
              logo_url: limpiarUrlImagen(b.logo_url),
              photo_url: limpiarUrlImagen(b.photo_url),
              benefits: beneficiosPorNegocio[b.id] ?? [],
            }))
          );
        }

        const hoy = fechaHoyLima();
        const { data: jornadasValidas, error: errJornadas } = await supabasePublic
          .from('jornadas_transportista')
          .select('transportista_id, fecha_jornada')
          .eq('fecha_jornada', hoy)
          .eq('estado_pago', 'validado');

        if (errJornadas) {
          setErrorCarga((prev) =>
            prev ? `${prev} · Transporte: ${errJornadas.message}` : `Transporte: ${errJornadas.message}`
          );
          setTransportistasHoy([]);
        } else {
          const idsValidos = Array.from(
            new Set((jornadasValidas ?? []).map((j) => j.transportista_id).filter(Boolean))
          );

          if (idsValidos.length > 0) {
            const { data: transpData, error: errTransp } = await supabasePublic
              .from('transportistas')
              .select('id, nombre_completo, tipo_vehiculo, placa, zona_operacion, whatsapp')
              .in('id', idsValidos)
              .eq('activo', true);

            if (errTransp) {
              setErrorCarga((prev) =>
                prev
                  ? `${prev} · Unidades: ${errTransp.message}`
                  : `Unidades: ${errTransp.message}`
              );
              setTransportistasHoy([]);
            } else {
              const listaActivos: TransportistaActivoHoy[] = (transpData ?? []).map((t) => ({
                ...t,
                fecha_jornada: hoy,
              }));
              setTransportistasHoy(listaActivos);
            }
          } else {
            setTransportistasHoy([]);
          }
        }
      } catch (err) {
        setErrorCarga(err instanceof Error ? err.message : 'Error al cargar el directorio.');
      } finally {
        setCargando(false);
      }
    }

    cargarDirectorio();
  }, []);

  const negociosFiltrados = negocios.filter((biz) => {
    const coincideCat =
      categoriaFiltro === 'todos' ||
      biz.category === categoriaFiltro ||
      (categoriaFiltro === 'tienda' && biz.category === 'comercio');

    const q = busqueda.trim().toLowerCase();
    const coincideTexto =
      !q ||
      biz.name.toLowerCase().includes(q) ||
      (biz.address ?? '').toLowerCase().includes(q) ||
      (biz.description ?? '').toLowerCase().includes(q) ||
      biz.category.toLowerCase().includes(q);
    return coincideCat && coincideTexto;
  });

  const transporteFiltrado = transportistasHoy.filter((t) => {
    const q = busqueda.trim().toLowerCase();
    return (
      !q ||
      t.nombre_completo.toLowerCase().includes(q) ||
      t.placa.toLowerCase().includes(q) ||
      t.zona_operacion.toLowerCase().includes(q) ||
      t.tipo_vehiculo.toLowerCase().includes(q)
    );
  });

  function marcarImagenRota(clave: string) {
    setImagenesRotas((prev) => (prev[clave] ? prev : { ...prev, [clave]: true }));
  }

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#FAF8F5] text-slate-900 px-4 py-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-5">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-700">
              <ShieldCheck className="w-4 h-4" />
              Directorio Verificado · Identicard.me
            </span>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-[#0B1F3A]">
              Hoteles, Restaurantes, Tours y Transporte Activo
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
              Filtra por rubro para encontrar hospedajes, gastronomía, farmacias, artesanos o
              motorizados con jornada del día validada.
            </p>
          </div>

          <Link
            href="/cuenta?tab=oficinas"
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#0B1F3A] hover:bg-slate-800 text-white font-extrabold px-5 py-3 text-xs sm:text-sm transition shrink-0"
          >
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>Registrar mi Oficina / Negocio</span>
          </Link>
        </header>

        {errorCarga && (
          <div className="rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-800 font-medium">
            {errorCarga}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5 rounded-2xl bg-white border border-slate-200 p-1.5 shadow-sm">
          <button
            type="button"
            onClick={() => setVista('comercios')}
            className={`py-3 px-4 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 transition ${
              vista === 'comercios'
                ? 'bg-[#0B1F3A] text-white shadow'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Store className="w-4 h-4 shrink-0" />
            <span>Comercios, Tours y Oficinas ({negocios.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setVista('transporte')}
            className={`py-3 px-4 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 transition ${
              vista === 'transporte'
                ? 'bg-emerald-600 text-white shadow'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Bike className="w-4 h-4 shrink-0" />
            <span>Transporte Activo Hoy ({transportistasHoy.length})</span>
          </button>
        </div>

        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder={
                vista === 'comercios'
                  ? 'Buscar por destino (Catacaos, Piura, Lobitos...), hotel, plato o beneficio...'
                  : 'Buscar por placa, zona o tipo de unidad (mototaxi, moto, taxi)...'
              }
              className="w-full rounded-2xl bg-white border border-slate-300 pl-10 pr-4 py-2.5 text-sm text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
            />
          </div>

          {vista === 'comercios' && (
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIAS_FILTRO.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoriaFiltro(cat.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                    categoriaFiltro === cat.id
                      ? 'bg-[#EA580C] border-[#EA580C] text-white shadow-sm'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {cargando ? (
          <div className="rounded-3xl bg-white border border-slate-200 p-8 text-sm text-slate-500">
            Cargando registros verificados...
          </div>
        ) : vista === 'comercios' ? (
          negociosFiltrados.length === 0 ? (
            <div className="rounded-3xl bg-white border border-slate-200 p-8 text-center space-y-3">
              <p className="text-sm font-bold text-[#0B1F3A]">
                Aún no hay establecimientos aprobados en este filtro.
              </p>
              <p className="text-xs text-slate-600">
                Prueba seleccionando &quot;Todos&quot; o limpia el texto de búsqueda.
              </p>
            </div>
          ) : (
            <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {negociosFiltrados.map((biz) => {
                const beneficioActivo =
                  biz.benefits?.find((b) => b.is_active) ?? biz.benefits?.[0];
                const waUrl = construirUrlWhatsApp(
                  biz.whatsapp,
                  `Hola ${biz.name}, vi su perfil en IDENTICARD.ME y quisiera consultar por su servicio y beneficios.`
                );
                const etiquetaCat = ETIQUETA_CATEGORIA[biz.category] || biz.category;
                const mostrarFoto = Boolean(biz.photo_url) && !imagenesRotas[`photo-${biz.id}`];
                const mostrarLogo = Boolean(biz.logo_url) && !imagenesRotas[`logo-${biz.id}`];

                return (
                  <article
                    key={biz.id}
                    className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-sm flex flex-col justify-between"
                  >
                    <div>
                      {mostrarFoto && (
                        <img
                          src={biz.photo_url!}
                          alt={biz.name}
                          onError={() => marcarImagenRota(`photo-${biz.id}`)}
                          className="h-44 w-full object-cover border-b border-slate-100"
                        />
                      )}

                      <div className="p-5 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold">
                            {etiquetaCat}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Verificado
                          </span>
                        </div>

                        <div className="flex items-center gap-3">
                          {mostrarLogo && (
                            <img
                              src={biz.logo_url!}
                              alt={`Logo de ${biz.name}`}
                              onError={() => marcarImagenRota(`logo-${biz.id}`)}
                              className="h-11 w-11 rounded-xl object-cover border border-slate-200 bg-slate-50 shrink-0"
                            />
                          )}
                          <div>
                            <h2 className="text-lg font-extrabold text-[#0B1F3A] leading-tight">
                              {biz.name}
                            </h2>
                            {biz.address && (
                              <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                                <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                <span>{biz.address}</span>
                              </p>
                            )}
                          </div>
                        </div>

                        {biz.description && (
                          <p className="text-xs text-slate-600 leading-relaxed">{biz.description}</p>
                        )}

                        {beneficioActivo && (
                          <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-950 font-semibold">
                            Beneficio Identicard: {beneficioActivo.title}
                          </div>
                        )}
                      </div>
                    </div>

                    {waUrl && (
                      <div className="px-5 pb-5">
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-4 text-xs inline-flex items-center justify-center gap-1.5 transition"
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span>Contactar por WhatsApp</span>
                        </a>
                      </div>
                    )}
                  </article>
                );
              })}
            </section>
          )
        ) : transporteFiltrado.length === 0 ? (
          <div className="rounded-3xl bg-white border border-slate-200 p-8 text-center space-y-2">
            <p className="text-sm font-bold text-[#0B1F3A]">
              No hay motorizados con jornada validada en este momento.
            </p>
            <p className="text-xs text-slate-600">
              Los conductores aparecen aquí automáticamente cuando su aporte diario (S/ 3) está
              validado en el sistema.
            </p>
          </div>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {transporteFiltrado.map((uni) => {
              const waUrl = construirUrlWhatsApp(
                uni.whatsapp,
                `Hola ${uni.nombre_completo}, vi tu unidad ${uni.placa} activa hoy en IDENTICARD.ME y necesito un traslado en ${uni.zona_operacion}.`
              );

              return (
                <article
                  key={uni.id}
                  className="rounded-3xl bg-white border border-emerald-200 p-5 shadow-sm flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-extrabold px-3 py-1 rounded-xl bg-[#0B1F3A] text-white">
                        {uni.placa}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-extrabold">
                        ACTIVO HOY
                      </span>
                    </div>

                    <h2 className="text-lg font-extrabold text-[#0B1F3A]">{uni.nombre_completo}</h2>
                    <p className="text-xs text-slate-600">
                      Unidad:{' '}
                      <strong className="capitalize">{uni.tipo_vehiculo.replace('_', ' ')}</strong> ·
                      Zona: <strong>{uni.zona_operacion}</strong>
                    </p>
                  </div>

                  {waUrl && (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold py-2.5 px-4 text-xs inline-flex items-center justify-center gap-1.5 transition"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Solicitar por WhatsApp</span>
                    </a>
                  )}
                </article>
              );
            })}
          </section>
        )}
      </div>
    </main>
  );
}