'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Clock,
  Trophy,
  Sparkles,
  PlusCircle,
} from 'lucide-react';
import { supabasePublic } from '@/lib/supabase/public';
import type { RondaSorteo, AporteRonda } from '@/lib/types/identicard';

export default function PozoPage() {
  const [ronda, setRonda] = useState<RondaSorteo | null>(null);
  const [ganadores, setGanadores] = useState<AporteRonda[]>([]);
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
        const { data: ganadoresData } = await supabasePublic
          .from('aportes_ronda')
          .select('*')
          .eq('ronda_id', actual.id)
          .eq('es_ganador', true)
          .order('numero_ticket', { ascending: true });

        setGanadores((ganadoresData ?? []) as AporteRonda[]);
      }
      setCargando(false);
    }
    cargar();
  }, []);

  const totalRecaudado = Number(ronda?.total_recaudado ?? 0);
  const pctPremios = Number(ronda?.pct_premios ?? 45);
  const bolsaPremios =
    Number(ronda?.bolsa_premios ?? 0) > 0
      ? Number(ronda?.bolsa_premios)
      : Number(((totalRecaudado * pctPremios) / 100).toFixed(2));

  return (
    <main className="min-h-screen bg-[#FAF8F5] text-slate-900 p-4 md:p-8">
      <div className="max-w-3xl mx-auto space-y-6">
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
              Premio y Ganadores · 8:00 PM
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#EA580C]" />
              <span>Sorteo diario a las 8:00 PM · Tickets desde S/ 2</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
            <Link
              href="/participar"
              className="px-4 py-2 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white font-extrabold flex items-center gap-1.5 shadow-sm transition"
            >
              <PlusCircle className="w-4 h-4" />
              Participar Hoy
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
            Cargando premio del día...
          </div>
        ) : !ronda ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-7 text-slate-700 space-y-2 shadow-sm">
            <p className="font-extrabold text-[#0B1F3A] text-base">
              Aún no hay una ronda activa hoy.
            </p>
            <p className="text-xs text-slate-600">
              Vuelve más tarde o entra a <strong>Participar Hoy</strong> para activar tu pase o
              ticket.
            </p>
          </div>
        ) : (
          <>
            {/* Bolsa de Premio Principal */}
            <section className="rounded-3xl bg-gradient-to-r from-emerald-800 to-[#0B1F3A] text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-md">
              <div className="space-y-1">
                <p className="text-xs uppercase tracking-wider text-amber-300 font-extrabold">
                  Ronda {ronda.codigo_ronda} · {ronda.fecha_ronda}
                </p>
                <h2 className="text-lg sm:text-xl font-bold text-white">
                  Bolsa de Premio del Pozo
                </h2>
                <p className="text-xs text-slate-300">
                  Estado actual: <strong className="uppercase">{ronda.estado}</strong>
                </p>
              </div>

              <div className="text-left sm:text-right">
                <p className="text-xs text-emerald-200 font-semibold">Premio Acumulado</p>
                <p className="text-3xl sm:text-4xl font-extrabold text-amber-300 mt-0.5">
                  S/ {bolsaPremios.toFixed(2)}
                </p>
              </div>
            </section>

            {/* Ganadores Publicados */}
            <section className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4 shadow-sm">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-600" />
                <h2 className="text-base sm:text-lg font-extrabold text-[#0B1F3A]">
                  Ganadores de la Ronda
                </h2>
              </div>

              {ganadores.length === 0 ? (
                <div className="rounded-2xl bg-[#FAF8F5] border border-slate-200/80 p-5 text-xs sm:text-sm text-slate-600">
                  Aún no hay ganadores registrados para esta ronda. El sorteo se realiza todos los
                  días a las <strong>8:00 PM</strong>.
                </div>
              ) : (
                <ul className="divide-y divide-slate-200">
                  {ganadores.map((ap) => (
                    <li
                      key={ap.id}
                      className="py-3.5 flex flex-wrap items-center justify-between gap-2 text-sm"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono px-2.5 py-0.5 rounded-lg bg-amber-100 text-amber-900 font-extrabold text-xs">
                          Ticket #{ap.numero_ticket}
                        </span>
                        <span className="font-bold text-[#0B1F3A]">{ap.participante_nombre}</span>
                      </div>
                      <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200">
                        Premio: S/ {Number(ap.premio_asignado).toFixed(2)}
                      </span>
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