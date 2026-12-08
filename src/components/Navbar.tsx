'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Menu, X, Sparkles } from 'lucide-react';

export function Navbar() {
  const [abierto, setAbierto] = useState(false);

  return (
    <header className="sticky top-0 z-30 bg-[#FAF8F5]/95 backdrop-blur border-b border-slate-200/80 overflow-x-clip">
      <div className="max-w-6xl mx-auto px-4 py-3.5 flex items-center justify-between gap-2">
        <Link href="/" onClick={() => setAbierto(false)} className="flex items-center gap-2 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-[#0B1F3A] flex items-center justify-center text-amber-400 shadow-sm">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <span className="font-extrabold tracking-tight text-base sm:text-lg text-[#0B1F3A] block leading-none">
              IDENTICARD<span className="text-emerald-600">.ME</span>
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">
              Identicard Perú
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-700">
          <Link href="/#destinos" className="hover:text-[#0B1F3A] transition">
            Destinos
          </Link>
          <Link href="/#identicards" className="hover:text-[#0B1F3A] transition">
            Planes
          </Link>
          <Link href="/directorio" className="hover:text-[#0B1F3A] transition">
            Directorio
          </Link>
          <Link href="/pozo" className="hover:text-emerald-700 transition">
            Pozo 8:00 PM
          </Link>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/cuenta"
            className="hidden md:inline-flex px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-[#0B1F3A] transition whitespace-nowrap"
          >
            Mi Identicard
          </Link>
          <Link
            href="/participar"
            className="px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white text-xs sm:text-sm font-extrabold shadow-md shadow-orange-600/20 transition whitespace-nowrap"
          >
            Activar Ahora
          </Link>

          <button
            type="button"
            onClick={() => setAbierto((prev) => !prev)}
            aria-label={abierto ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={abierto}
            className="md:hidden w-10 h-10 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#0B1F3A] flex items-center justify-center transition shrink-0"
          >
            {abierto ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {abierto && (
        <div className="md:hidden fixed inset-x-0 top-[69px] z-40 bg-[#FAF8F5] border-b border-slate-200 shadow-xl px-4 py-4 space-y-2">
          <Link
            href="/cuenta"
            onClick={() => setAbierto(false)}
            className="block w-full px-4 py-3 rounded-xl bg-white border border-slate-200 text-sm font-extrabold text-[#0B1F3A] hover:bg-slate-50"
          >
            Mi Identicard
          </Link>
          <Link
            href="/directorio"
            onClick={() => setAbierto(false)}
            className="block w-full px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            Directorio y Transporte
          </Link>
          <Link
            href="/pozo"
            onClick={() => setAbierto(false)}
            className="block w-full px-4 py-2.5 rounded-xl text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
          >
            Pozo 8:00 PM
          </Link>
          <Link
            href="/#destinos"
            onClick={() => setAbierto(false)}
            className="block w-full px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            Destinos
          </Link>
          <Link
            href="/#identicards"
            onClick={() => setAbierto(false)}
            className="block w-full px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            Planes
          </Link>
        </div>
      )}
    </header>
  );
}