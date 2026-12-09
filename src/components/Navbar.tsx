'use client';

import Link from 'next/link';
import { MobileMenu } from './MobileMenu';

export function Navbar() {
  return (
    <header className="sticky top-0 z-30 bg-[#FAF8F5]/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 h-[69px] flex items-center justify-between gap-4">
        <Link href="/" className="font-extrabold text-lg tracking-tight text-[#0B1F3A]">
          IDENTICARD<span className="text-[#EA580C]">.ME</span>
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-700">
          <Link href="/#destinos" className="hover:text-[#0B1F3A] transition">
            Destinos
          </Link>
          <Link href="/#identicards" className="hover:text-[#0B1F3A] transition">
            Planes
          </Link>
          <Link href="/#ecosistema" className="hover:text-[#0B1F3A] transition">
            Comunidad
          </Link>
          <Link href="/directorio" className="hover:text-[#0B1F3A] transition">
            Directorio
          </Link>
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <Link
            href="/cuenta"
            className="px-4 py-2 rounded-xl bg-[#0B1F3A] hover:bg-slate-800 text-white text-xs font-extrabold transition"
          >
            Mi Comunidad
          </Link>
          {/* QUITAR ESTE BOTÓN:
          <Link href="/participar" ...>Activar ahora</Link>
          */}
        </div>

        <MobileMenu />
      </div>
    </header>
  );
}