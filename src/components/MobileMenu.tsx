'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';

export function MobileMenu() {
  const [abierto, setAbierto] = useState(false);

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setAbierto((prev) => !prev)}
        aria-label={abierto ? 'Cerrar menú' : 'Abrir menú'}
        aria-expanded={abierto}
        className="w-10 h-10 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#0B1F3A] flex items-center justify-center transition"
      >
        {abierto ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>

      {abierto && (
        <div className="fixed inset-x-0 top-[69px] z-40 bg-[#FAF8F5] border-b border-slate-200 shadow-xl px-4 py-4 space-y-2">
          <Link
            href="/cuenta"
            onClick={() => setAbierto(false)}
            className="block w-full px-4 py-3 rounded-xl bg-white border border-slate-200 text-sm font-extrabold text-[#0B1F3A] hover:bg-slate-50"
          >
            Mi Identicard
          </Link>
          <a
            href="#destinos"
            onClick={() => setAbierto(false)}
            className="block w-full px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            Destinos
          </a>
          <a
            href="#identicards"
            onClick={() => setAbierto(false)}
            className="block w-full px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            Planes
          </a>
          <a
            href="#ecosistema"
            onClick={() => setAbierto(false)}
            className="block w-full px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            Comunidad
          </a>
          <Link
            href="/pozo"
            onClick={() => setAbierto(false)}
            className="block w-full px-4 py-2.5 rounded-xl text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
          >
            Pozo 8:00 PM
          </Link>
          <Link
            href="/directorio"
            onClick={() => setAbierto(false)}
            className="block w-full px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            Directorio
          </Link>
        </div>
      )}
    </div>
  );
}