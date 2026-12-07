'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import {
  ShieldCheck,
  Users,
  Store,
  Ticket,
  MapPin,
  QrCode,
  Sparkles,
} from 'lucide-react';
import { supabasePublic } from '@/lib/supabase/public';
import type { Carnet } from '@/lib/types/identicard';

export default function CuentaUnificadaPage() {
  const [codigoBusqueda, setCodigoBusqueda] = useState('MEM-ZJ3AF-090');
  const [carnet, setCarnet] = useState<Carnet | null>(null);
  const [totalReferidos, setTotalReferidos] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [mostrarQR, setMostrarQR] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function buscarCarnet(codigo: string) {
    const limpio = codigo.trim().toUpperCase();
    if (!limpio) return;
    setCargando(true);
    setErrorMsg(null);
    setTotalReferidos(0);

    const { data, error } = await supabasePublic
      .from('carnets')
      .select(`
        *,
        gremios ( id, slug, nombre, aporte_diario )
      `)
      .eq('codigo_carnet', limpio)
      .maybeSingle();

    if (error) {
      setErrorMsg('No se pudo consultar el pasaporte.');
      setCarnet(null);
    } else if (!data) {
      setErrorMsg(`No se encontró ningún carnet con código ${limpio}.`);
      setCarnet(null);
    } else {
      const socio = data as Carnet;
      setCarnet(socio);

      if (socio.codigo_referido_propio) {
        const { count } = await supabasePublic
          .from('carnets')
          .select('id', { count: 'exact', head: true })
          .eq('referido_por_codigo', socio.codigo_referido_propio);
        setTotalReferidos(count ?? 0);
      }
    }
    setCargando(false);
  }

  useEffect(() => {
    const params =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const codigoUrl = params?.get('codigo')?.trim().toUpperCase();
    const inicial = codigoUrl || 'MEM-ZJ3AF-090';
    setCodigoBusqueda(inicial);
    buscarCarnet(inicial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const urlUnidad =
    typeof window !== 'undefined' && carnet
      ? `${window.location.origin}/unidad/${encodeURIComponent(carnet.codigo_carnet)}`
      : `/unidad/${encodeURIComponent(carnet?.codigo_carnet ?? 'MEM-ZJ3AF-090')}`;

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Barra superior de navegación territorial */}
        <nav className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-emerald-400" />
            <span className="font-bold tracking-tight text-white">IDENTICARD.ME</span>
            <span className="text-xs text-slate-400 hidden sm:inline">
              · Pasaporte, Turismo, Gremios y Pozo
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
            <Link
              href="/participar"
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700"
            >
              Participar / Activar
            </Link>
            <Link
              href="/pozo"
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 flex items-center gap-1.5"
            >
              <Ticket className="w-4 h-4 text-emerald-400" />
              Pozo 8:00 PM
            </Link>
            <Link
              href="/directorio"
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 flex items-center gap-1.5"
            >
              <MapPin className="w-4 h-4 text-sky-400" />
              Circuito Territorial
            </Link>
            <Link
              href="/operacion"
              className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold"
            >
              Panel Operación
            </Link>
          </div>
        </nav>

        {/* Buscador rápido de código de pasaporte */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={codigoBusqueda}
            onChange={(e) => setCodigoBusqueda(e.target.value)}
            placeholder="Código de pasaporte (ej. MEM-ZJ3AF-090)"
            className="flex-1 rounded-xl bg-slate-950 border border-slate-700 px-4 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-400"
          />
          <button
            type="button"
            onClick={() => buscarCarnet(codigoBusqueda)}
            className="rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 px-5 py-2.5 text-sm font-medium transition"
          >
            Cargar Pasaporte
          </button>
        </section>

        {cargando ? (
          <div className="rounded-3xl border border-slate-800 bg-slate-900 p-8 text-slate-400">
            Cargando cuenta unificada...
          </div>
        ) : errorMsg || !carnet ? (
          <div className="rounded-3xl border border-amber-500/30 bg-amber-500/10 p-6 text-amber-200 space-y-2">
            <p className="font-semibold">{errorMsg ?? 'Sin datos de pasaporte'}</p>
            <p className="text-xs text-amber-200/80">
              Tip: Puedes activar un Pasaporte Anual (S/ 60) o Pase Turista (S/ 15) desde{' '}
              <strong>/participar</strong> o el <strong>Panel Operación</strong>.
            </p>
          </div>
        ) : (
          <>
            {/* Cabecera Cuenta Unificada */}
            <section className="rounded-3xl border border-slate-800 bg-slate-900 p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-wider text-emerald-400 font-semibold">
                  Cuenta Unificada Identicard.me
                </p>
                <h1 className="text-2xl md:text-3xl font-bold text-white mt-1">
                  {carnet.nombre_completo}
                </h1>
                <p className="text-sm text-slate-400 mt-0.5">
                  {carnet.email ?? carnet.telefono ?? 'Socio registrado'}
                  {carnet.gremios?.nombre ? ` · ${carnet.gremios.nombre}` : ''}
                  {carnet.placa_o_unidad ? ` · Unidad: ${carnet.placa_o_unidad}` : ''}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMostrarQR((prev) => !prev)}
                  className="rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold px-4 py-2.5 text-sm flex items-center gap-2 transition"
                >
                  <QrCode className="w-4 h-4" />
                  {mostrarQR ? 'Ocultar QR' : 'Ver Código QR'}
                </button>
              </div>
            </section>

            {/* 3 Módulos Principales */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* 1. Pasaporte + Puente Confiaf + Pases Pozo */}
              <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4" />
                      1. Pasaporte QR
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300">
                      {carnet.estado_membresia.toUpperCase()}
                    </span>
                  </div>

                  <p className="text-sm text-slate-300 leading-relaxed">
                    Código: <strong className="font-mono text-white">{carnet.codigo_carnet}</strong>.
                    Beneficios en destinos aliados,{' '}
                    <strong className="text-emerald-300">
                      {carnet.pases_pozo_restantes} pases de pozo
                    </strong>{' '}
                    restantes y puente Confiaf{' '}
                    {carnet.puente_confiaf_activo ? 'activo' : 'inactivo'}.
                  </p>

                  <p className="text-xs text-slate-400">
                    Vence: {carnet.fecha_vencimiento_anual}
                  </p>
                </div>

                {mostrarQR && (
                  <div className="rounded-2xl bg-white p-4 flex flex-col items-center justify-center gap-2 text-slate-950">
                    <QRCodeSVG value={urlUnidad} size={136} />
                    <span className="text-[11px] font-mono text-slate-700 break-all text-center">
                      {urlUnidad}
                    </span>
                  </div>
                )}
              </div>

              {/* 2. Modo Embajador (33% / S/ 20) */}
              <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-sky-400 flex items-center gap-1.5">
                      <Users className="w-4 h-4" />
                      2. Modo Embajador
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-500/20 text-sky-300">
                      {totalReferidos} REFERIDOS
                    </span>
                  </div>

                  <p className="text-sm text-slate-300 leading-relaxed">
                    Tu código:{' '}
                    <strong className="font-mono text-white">
                      {carnet.codigo_referido_propio}
                    </strong>
                    . Saldo acumulado:{' '}
                    <strong className="text-emerald-400">
                      S/ {Number(carnet.saldo_comisiones).toFixed(2)}
                    </strong>{' '}
                    (S/ 20.00 por cada pasaporte anual de S/ 60 referido).
                  </p>
                </div>

                <Link
                  href="/participar"
                  className="block w-full text-center rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-200 font-semibold py-2.5 text-sm transition"
                >
                  Activar Nuevo Referido →
                </Link>
              </div>

              {/* 3. Circuito Territorial / Aliados / Pozo */}
              <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                      <Store className="w-4 h-4" />
                      3. Territorio y Pozo
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-300">
                      ACTIVO
                    </span>
                  </div>

                  <p className="text-sm text-slate-300 leading-relaxed">
                    Conecta conductores con QR en unidad, hospedajes, gastronomía, agencias, pozo
                    diario (S/ 2 · S/ 3 motorizados) y sorteo de las 8:00 PM.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/directorio"
                    className="text-center rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 font-semibold py-2.5 text-xs sm:text-sm transition"
                  >
                    Aliados
                  </Link>
                  <Link
                    href="/pozo"
                    className="text-center rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-200 font-semibold py-2.5 text-xs sm:text-sm transition"
                  >
                    Ver Pozo
                  </Link>
                </div>
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}