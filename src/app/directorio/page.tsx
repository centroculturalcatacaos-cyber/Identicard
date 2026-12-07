'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabasePublic } from '@/lib/supabase/public';
import type { AliadoTerritorial, CategoriaAliado } from '@/lib/types/identicard';

const CATEGORIAS: { label: string; value: 'todas' | CategoriaAliado }[] = [
  { label: 'Todos', value: 'todas' },
  { label: 'Hospedajes', value: 'hospedaje' },
  { label: 'Gastronomía', value: 'gastronomia' },
  { label: 'Comercios', value: 'comercio' },
  { label: 'Turismo', value: 'turismo' },
  { label: 'Talleres / Repuestos', value: 'taller_repuestos' },
  { label: 'Salud', value: 'salud' },
];

export default function DirectorioTerritorialPage() {
  const [aliados, setAliados] = useState<AliadoTerritorial[]>([]);
  const [categoria, setCategoria] = useState<'todas' | CategoriaAliado>('todas');
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    async function cargar() {
      setCargando(true);
      const { data } = await supabasePublic
        .from('aliados_territoriales')
        .select('*')
        .eq('activo', true)
        .order('nombre_comercial');
      setAliados((data ?? []) as AliadoTerritorial[]);
      setCargando(false);
    }
    cargar();
  }, []);

  const visibles =
    categoria === 'todas' ? aliados : aliados.filter((a) => a.categoria === categoria);

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-amber-400 font-semibold">
              Circuito Territorial Identicard.me
            </p>
            <h1 className="text-2xl md:text-3xl font-bold text-white">
              Hospedajes, Gastronomía, Comercios y Turismo
            </h1>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Link
              href="/cuenta"
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700"
            >
              Mi Pasaporte
            </Link>
            <Link
              href="/pozo"
              className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold"
            >
              Pozo del Día
            </Link>
          </div>
        </header>

        <div className="flex flex-wrap gap-2">
          {CATEGORIAS.map((cat) => (
            <button
              key={cat.value}
              type="button"
              onClick={() => setCategoria(cat.value)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                categoria === cat.value
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-900 text-slate-300 border border-slate-700 hover:bg-slate-800'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {cargando ? (
          <p className="text-slate-400">Cargando circuito territorial...</p>
        ) : visibles.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 text-slate-300 space-y-2">
            <p className="font-semibold">Aún no hay aliados registrados en esta vista.</p>
            <p className="text-xs text-slate-400">
              Puedes agregar hospedajes, restaurantes, talleres o comercios en la tabla{' '}
              <code>aliados_territoriales</code> de Supabase.
            </p>
          </div>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibles.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs uppercase font-semibold text-amber-400">
                    {item.categoria} · {item.territorio}
                  </span>
                  {item.verificado && (
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300">
                      Verificado
                    </span>
                  )}
                </div>
                <h2 className="text-lg font-bold text-white">{item.nombre_comercial}</h2>
                <p className="text-sm text-emerald-300 font-medium">{item.beneficio_pasaporte}</p>
                {item.direccion && (
                  <p className="text-xs text-slate-400">{item.direccion}</p>
                )}
              </article>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}