'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Ticket,
  Clock,
  Search,
  Trophy,
  Sparkles,
  PlusCircle,
  CheckCircle2,
} from 'lucide-react';
import { supabasePublic } from '@/lib/supabase/public';
import type { RondaSorteo, AporteRonda } from '@/lib/types/identicard';

export default function PozoPage() {
  const [ronda, setRonda] = useState<RondaSorteo | null>(null);
  const [aportes, setAportes] = useState<AporteRonda[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    async function cargar() {
      setCargando(true);
      const { data: rondasData } = await supabasePublic
        .from('rondas_sorteo')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1);

      const actual = (rondasData?.[0] as RondaSorteo | undefined) ?? null;
      setRonda(actual);

      if (actual) {
        const { data: ticketsData } = await supabasePublic
          .from('aportes_ronda')
          .select('*')
          .eq('ronda_id', actual.id)
          .order('numero_ticket', { ascending: true });

        setAportes((ticketsData ?? []) as AporteRonda[]);
      }
      setCargando(false);
    }
    cargar();
  }, []);

  const totalRecaudado = Number(ronda?.total_recaudado ?? 0);
  const pctPremios = Number(ronda?.pct_premios ?? 45);
  const pctOperacion = Number(ronda?.pct_operacion ?? 35);
  const pctBmh = Number(ronda?.pct_bmh ?? 20);

  const bolsaPremios =
    Number(ronda?.bolsa_premios ?? 0) > 0
      ? Number(ronda?.bolsa_premios)
      : Number(((totalRecaudado * pctPremios) / 100).toFixed(2));

  const aporteOperacion =
    Number(ronda?.aporte_operacion ?? 0) > 0
      ? Number(ronda?.aporte_operacion)
      : Number(((totalRecaudado * pctOperacion) / 100).toFixed(2));

  const aporteBmh =
    Number(ronda?.aporte_bmh ?? 0) > 0
      ? Number(ronda?.aporte_bmh)
      : Number((totalRecaudado - bolsaPremios - aporteOperacion).toFixed(2));

  const filtrados = aportes.filter((item) => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return item.es_ganador;
    return (
      String(item.numero_ticket) === q ||
      item.participante_contacto.toLowerCase().includes(q) ||
      item.participante_nombre.toLowerCase().includes(q)
    );
  });

  return (
    <main className="min-h-screen bg-[#FAF8F5] text-slate-900 p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-5">
          <div className="space-y-1">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-700"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Identicard.me · Pozo Diario</span>
            </Link>
            <h1 className="text-2xl md:text-3xl font-extrabold text-[#0B1F3A]">
              Pozo Diario · Sorteo 8:00 PM
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#EA580C]" />
              <span>
                Participa desde <strong>S/ 2</strong> (o <strong>S/ 3</strong> motorizados
                activos) · {aportes.length} {aportes.length === 1 ? 'ticket' : 'tickets'} en
                ronda
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
            <Link
              href="/participar"
              className="px-4 py-2 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white font-extrabold flex items-center gap-1.5 shadow-sm transition"
            >
              <PlusCircle className="w-4 h-4" />
              Comprar Ticket
            </Link>
            <Link
              href="/cuenta"
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 font-bold text-[#0B1F3A] transition"
            >
              Mi Pasaporte
            </Link>
            <Link
              href="/directorio"
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 font-bold text-[#0B1F3A] transition"
            >
              Destinos
            </Link>
          </div>
        </header>

        {cargando ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-8 text-slate-500 text-sm">
            Cargando ronda del pozo...
          </div>
        ) : !ronda ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-7 text-slate-700 space-y-3 shadow-sm">
            <p className="font-extrabold text-[#0B1F3A] text-base">
              Aún no hay rondas registradas.
            </p>
            <p className="text-xs text-slate-600">
              Abre la ronda de hoy desde el Panel de Operación para empezar a recibir tickets.
            </p>
            <Link
              href="/operacion"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B1F3A] text-white text-xs font-bold"
            >
              Ir a Operación
            </Link>
          </div>
        ) : (
          <>
            {/* Estado de la ronda */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#0B1F3A] text-white px-5 py-3.5 text-xs">
              <div className="flex items-center gap-2">
                <Ticket className="w-4 h-4 text-amber-400" />
                <span>
                  Ronda: <strong className="font-mono text-amber-300">{ronda.codigo_ronda}</strong>{' '}
                  · Fecha: <strong>{ronda.fecha_ronda}</strong>
                </span>
              </div>
              <span className="px-3 py-1 rounded-full font-extrabold uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                Estado: {ronda.estado}
              </span>
            </div>

            {/* Tarjetas de reparto transparente */}
            <section className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <p className="text-xs font-semibold text-slate-500">Total Recaudado</p>
                <p className="text-xl sm:text-2xl font-extrabold text-[#0B1F3A] mt-1">
                  S/ {totalRecaudado.toFixed(2)}
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 shadow-sm">
                <p className="text-xs font-bold text-emerald-800">
                  Bolsa Premios ({pctPremios}%)
                </p>
                <p className="text-xl sm:text-2xl font-extrabold text-emerald-700 mt-1">
                  S/ {bolsaPremios.toFixed(2)}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <p className="text-xs font-semibold text-slate-500">
                  Operación ({pctOperacion}%)
                </p>
                <p className="text-xl sm:text-2xl font-extrabold text-slate-800 mt-1">
                  S/ {aporteOperacion.toFixed(2)}
                </p>
              </div>
              <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4 shadow-sm">
                <p className="text-xs font-bold text-sky-800">
                  Fondo Comunitario ({pctBmh}%)
                </p>
                <p className="text-xl sm:text-2xl font-extrabold text-sky-700 mt-1">
                  S/ {aporteBmh.toFixed(2)}
                </p>
              </div>
            </section>

            {/* Buscador de ticket y ganadores */}
            <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 shadow-sm">
              <div>
                <label className="block text-sm font-extrabold text-[#0B1F3A] mb-2">
                  Consulta tu ticket o ganador (por # ticket, celular/DNI o nombre)
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    placeholder="Ej. 1, 944123456 o tu nombre"
                    className="w-full rounded-xl bg-slate-50 border border-slate-300 pl-10 pr-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#0B1F3A]"
                  />
                </div>
              </div>

              {filtrados.length === 0 ? (
                <div className="rounded-2xl bg-[#FAF8F5] border border-slate-200/80 p-4 text-xs sm:text-sm text-slate-600">
                  {busqueda.trim() ? (
                    'No se encontraron tickets con ese dato en esta ronda.'
                  ) : (
                    <span>
                      Aún no se han publicado ganadores de esta ronda. Escribe tu{' '}
                      <strong>número de ticket</strong>, <strong>celular/DNI</strong> o{' '}
                      <strong>nombre</strong> arriba para verificar que tu jugada esté activa.
                    </span>
                  )}
                </div>
              ) : (
                <ul className="divide-y divide-slate-200">
                  {filtrados.map((ap) => (
                    <li
                      key={ap.id}
                      className="py-3.5 flex flex-wrap items-center justify-between gap-2 text-sm"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono px-2.5 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 font-extrabold text-xs">
                          #{ap.numero_ticket}
                        </span>
                        <span className="font-bold text-[#0B1F3A]">{ap.participante_nombre}</span>
                        <span className="text-slate-500 text-xs">
                          ({ap.participante_contacto})
                        </span>
                        {!ap.es_ganador && busqueda.trim() && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Ticket activo
                          </span>
                        )}
                      </div>
                      {ap.es_ganador && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-amber-100 text-amber-800 border border-amber-300">
                          <Trophy className="w-3.5 h-3.5" />
                          Ganador · S/ {Number(ap.premio_asignado).toFixed(2)}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}