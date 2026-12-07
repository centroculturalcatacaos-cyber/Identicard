'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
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
    <main className="min-h-screen bg-slate-950 text-white p-4 md:p-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-emerald-400">Identicard.me</p>
            <h1 className="text-2xl md:text-3xl font-bold">Pozo Diario y Sorteo Semanal</h1>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Link
              href="/cuenta"
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700"
            >
              Cuenta Unificada
            </Link>
            <Link
              href="/directorio"
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700"
            >
              Circuito
            </Link>
          </div>
        </header>

        {cargando ? (
          <p className="text-slate-400">Cargando ronda...</p>
        ) : !ronda ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 text-slate-300">
            Aún no hay rondas registradas. Ábrelas desde el Panel de Operación.
          </div>
        ) : (
          <>
            <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
                <p className="text-xs text-slate-400">Total Recaudado</p>
                <p className="text-xl font-bold mt-1">
                  S/ {Number(ronda.total_recaudado).toFixed(2)}
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                <p className="text-xs text-emerald-300">Bolsa Premios</p>
                <p className="text-xl font-bold text-emerald-300 mt-1">
                  S/ {Number(ronda.bolsa_premios).toFixed(2)}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
                <p className="text-xs text-slate-400">Operación</p>
                <p className="text-xl font-bold mt-1">
                  S/ {Number(ronda.aporte_operacion).toFixed(2)}
                </p>
              </div>
              <div className="rounded-2xl border border-sky-500/30 bg-sky-500/10 p-4">
                <p className="text-xs text-sky-300">Fondo Comunitario</p>
                <p className="text-xl font-bold text-sky-300 mt-1">
                  S/ {Number(ronda.aporte_bmh).toFixed(2)}
                </p>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-200 mb-2">
                  Consulta tu participación o ganador (por # ticket, DNI/contacto o nombre)
                </label>
                <input
                  type="text"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Ej. 1 o 70123456"
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-4 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-400"
                />
              </div>

              {filtrados.length === 0 ? (
                <p className="text-sm text-slate-400">
                  {busqueda.trim()
                    ? 'No se encontraron coincidencias en esta ronda.'
                    : 'Aún no hay ganadores marcados (o escribe tu número/DNI para verificar tu ticket).'}
                </p>
              ) : (
                <ul className="divide-y divide-slate-800">
                  {filtrados.map((ap) => (
                    <li key={ap.id} className="py-3 flex items-center justify-between text-sm">
                      <div>
                        <span className="font-mono text-emerald-400 font-semibold mr-2">
                          #{ap.numero_ticket}
                        </span>
                        <span className="font-medium">{ap.participante_nombre}</span>
                        <span className="text-slate-400 ml-2">({ap.participante_contacto})</span>
                      </div>
                      {ap.es_ganador && (
                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300">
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