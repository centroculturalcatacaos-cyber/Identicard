'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  MapPin,
  Ticket,
  ShieldCheck,
  Sparkles,
  BadgePercent,
  CheckCircle2,
  Compass,
} from 'lucide-react';
import { supabasePublic } from '@/lib/supabase/public';
import type { AliadoTerritorial, CategoriaAliado } from '@/lib/types/identicard';

const CATEGORIAS: { label: string; value: 'todas' | CategoriaAliado }[] = [
  { label: 'Todos', value: 'todas' },
  { label: 'Agencias y Tours', value: 'turismo' },
  { label: 'Gastronomía', value: 'gastronomia' },
  { label: 'Hospedajes', value: 'hospedaje' },
  { label: 'Comercios', value: 'comercio' },
  { label: 'Talleres / Repuestos', value: 'taller_repuestos' },
  { label: 'Salud', value: 'salud' },
];

export default function DirectorioTerritorialPage() {
  const [aliados, setAliados] = useState<AliadoTerritorial[]>([]);
  const [categoria, setCategoria] = useState<'todas' | CategoriaAliado>('todas');
  const [territorio, setTerritorio] = useState<string>('todos');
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

  const territoriosDisponibles = useMemo(() => {
    const base = ['Catacaos', 'Lobitos', 'Pimentel', 'Paracas'];
    const desdeDb = aliados
      .map((a) => a.territorio?.trim())
      .filter((t): t is string => Boolean(t));
    return Array.from(new Set([...base, ...desdeDb]));
  }, [aliados]);

  const visibles = useMemo(() => {
    return aliados.filter((item) => {
      const matchCat = categoria === 'todas' || item.categoria === categoria;
      const matchTerr =
        territorio === 'todos' ||
        (item.territorio &&
          item.territorio.toLowerCase().includes(territorio.toLowerCase()));
      return matchCat && matchTerr;
    });
  }, [aliados, categoria, territorio]);

  return (
    <main className="min-h-screen bg-[#FAF8F5] text-slate-900 p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div className="space-y-1">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-700"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Identicard.me · Circuito Territorial</span>
            </Link>
            <h1 className="text-2xl md:text-3xl font-extrabold text-[#0B1F3A]">
              Agencias, Gastronomía, Hospedajes y Comercios
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              Presenta tu <strong>Pasaporte Identicard</strong> (S/ 15 turista · S/ 60 anual) y
              recibe tu beneficio directo.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
            <Link
              href="/participar"
              className="px-3.5 py-2 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white font-extrabold flex items-center gap-1.5 shadow-sm transition"
            >
              <ShieldCheck className="w-4 h-4" />
              Activar Pasaporte
            </Link>
            <Link
              href="/cuenta"
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 font-bold text-[#0B1F3A] transition"
            >
              Mi Pasaporte
            </Link>
            <Link
              href="/pozo"
              className="px-3.5 py-2 rounded-xl bg-[#0B1F3A] hover:bg-slate-800 text-white font-bold flex items-center gap-1.5 transition"
            >
              <Ticket className="w-4 h-4 text-amber-400" />
              Pozo 8:00 PM
            </Link>
          </div>
        </header>

        {/* Filtro por destino / territorio */}
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-600">
            <Compass className="w-4 h-4 text-sky-700" />
            <span>Destino o Ruta</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTerritorio('todos')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition ${
                territorio === 'todos'
                  ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              Todos los destinos
            </button>
            {territoriosDisponibles.map((terr) => (
              <button
                key={terr}
                type="button"
                onClick={() => setTerritorio(terr)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition ${
                  territorio === terr
                    ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
              >
                {terr}
              </button>
            ))}
          </div>
        </section>

        {/* Filtro por rubro / categoría */}
        <section className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {CATEGORIAS.map((cat) => (
              <button
                key={cat.value}
                type="button"
                onClick={() => setCategoria(cat.value)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold transition ${
                  categoria === cat.value
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </section>

        {cargando ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-8 text-slate-500 text-sm">
            Cargando circuito territorial...
          </div>
        ) : visibles.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-7 text-slate-700 space-y-3 shadow-sm">
            <p className="font-extrabold text-[#0B1F3A] text-base">
              Aún no hay aliados registrados en este filtro.
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">
              Los negocios y agencias ingresan <strong>gratis</strong> ofreciendo un beneficio a
              los portadores del Pasaporte Identicard. Puedes registrarlos en la tabla{' '}
              <code className="px-1.5 py-0.5 rounded bg-slate-100">aliados_territoriales</code>{' '}
              de Supabase o desde tu panel de operación.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => {
                  setCategoria('todas');
                  setTerritorio('todos');
                }}
                className="px-4 py-2 rounded-xl bg-[#0B1F3A] text-white text-xs font-bold"
              >
                Ver todos los registros
              </button>
            </div>
          </div>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibles.map((item) => (
              <article
                key={item.id}
                className="rounded-3xl border border-slate-200 bg-white p-5 space-y-3 shadow-sm hover:shadow-md transition"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] uppercase font-extrabold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
                    {item.categoria.replace('_', ' ')} · {item.territorio}
                  </span>
                  {item.verificado && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Verificado
                    </span>
                  )}
                </div>

                <h2 className="text-lg font-extrabold text-[#0B1F3A]">{item.nombre_comercial}</h2>

                <div className="flex items-start gap-2 rounded-2xl bg-emerald-50/80 border border-emerald-200/70 p-3 text-xs sm:text-sm text-emerald-900 font-semibold">
                  <BadgePercent className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <span>{item.beneficio_pasaporte}</span>
                </div>

                {item.direccion && (
                  <p className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{item.direccion}</span>
                  </p>
                )}
              </article>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}