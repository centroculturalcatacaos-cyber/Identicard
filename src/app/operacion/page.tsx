'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Lock,
  KeyRound,
  ShieldAlert,
  MessageCircle,
  CheckCircle2,
  Store,
  Bike,
  CreditCard,
  RefreshCw,
} from 'lucide-react';
import { supabasePublic } from '@/lib/supabase/public';

type NegocioAdmin = {
  id: string;
  name: string;
  category: string;
  address: string | null;
  whatsapp: string | null;
  description: string | null;
  status: string;
};

type JornadaAdmin = {
  id: string;
  transportista_id: string;
  fecha_jornada: string;
  monto_pagado: number;
  estado_pago: 'pendiente' | 'validado' | 'rechazado';
  transportistas?: {
    nombre_completo: string;
    placa: string;
    tipo_vehiculo: string;
    zona_operacion: string;
    whatsapp: string | null;
    telefono_normalizado: string | null;
  } | null;
};

const STORAGE_ADMIN_KEY = 'identicard_admin_unlocked';
const PIN_CORRECTO = process.env.NEXT_PUBLIC_ADMIN_OPERACION_PIN?.trim() || '2026';

function limpiarTelefonoPeru(contacto?: string | null): string {
  if (!contacto) return '';
  const soloDigitos = contacto.replace(/\D/g, '');
  if (!soloDigitos) return '';
  if (soloDigitos.startsWith('51') && soloDigitos.length >= 11) {
    return soloDigitos;
  }
  if (soloDigitos.length === 9) {
    return `51${soloDigitos}`;
  }
  return soloDigitos;
}

function construirEnlaceWhatsApp(
  contacto: string | null | undefined,
  nombre: string,
  detalle: string
): string | null {
  const telefono = limpiarTelefonoPeru(contacto);
  if (!telefono) return null;
  const texto = encodeURIComponent(
    `Hola ${nombre}, te escribimos desde IDENTICARD.ME: ${detalle}. Revisa tu cuenta en https://www.identicard.me/cuenta`
  );
  return `https://wa.me/${telefono}?text=${texto}`;
}

export default function OperacionPage() {
  const [autorizado, setAutorizado] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [errorPin, setErrorPin] = useState<string | null>(null);

  const [negocios, setNegocios] = useState<NegocioAdmin[]>([]);
  const [jornadas, setJornadas] = useState<JornadaAdmin[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [avisadosWhatsApp, setAvisadosWhatsApp] = useState<Record<string, boolean>>({});

  // Activar Identicard (S/ 60 anual o S/ 15 turista)
  const [planCarnet, setPlanCarnet] = useState<'anual_60' | 'turista_15'>('anual_60');
  const [codigoCarnet, setCodigoCarnet] = useState('');
  const [codigoRefPropio, setCodigoRefPropio] = useState('');
  const [nombreSocio, setNombreSocio] = useState('');
  const [telefonoSocio, setTelefonoSocio] = useState('');
  const [referidoPor, setReferidoPor] = useState('');

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(STORAGE_ADMIN_KEY) === '1') {
        setAutorizado(true);
      }
    } catch {
      // Ignorar restricciones de almacenamiento
    }
  }, []);

  function verificarPin(e: React.FormEvent) {
    e.preventDefault();
    if (pinInput.trim() === PIN_CORRECTO) {
      setErrorPin(null);
      setAutorizado(true);
      try {
        window.sessionStorage.setItem(STORAGE_ADMIN_KEY, '1');
      } catch {
        // Ignorar
      }
    } else {
      setErrorPin('PIN de administración incorrecto.');
    }
  }

  async function cargarDatos() {
    const [{ data: bData }, { data: jData }] = await Promise.all([
      supabasePublic
        .from('businesses')
        .select('id, name, category, address, whatsapp, description, status')
        .order('created_at', { ascending: false })
        .limit(40),
      supabasePublic
        .from('jornadas_transportista')
        .select(
          'id, transportista_id, fecha_jornada, monto_pagado, estado_pago, transportistas(nombre_completo, placa, tipo_vehiculo, zona_operacion, whatsapp, telefono_normalizado)'
        )
        .order('fecha_jornada', { ascending: false })
        .limit(40),
    ]);

    setNegocios((bData ?? []) as NegocioAdmin[]);
    setJornadas((jData ?? []) as unknown as JornadaAdmin[]);
  }

  useEffect(() => {
    if (!autorizado) return;
    cargarDatos();
  }, [autorizado]);

  async function llamarApi(payload: Record<string, unknown>) {
    setStatusMsg(null);
    setErrorMsg(null);
    const res = await fetch('/api/operacion', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      setErrorMsg(json.error || 'Ocurrió un error en la operación');
      return null;
    }
    await cargarDatos();
    return json.data;
  }

  async function handleActivarIdenticard(e: React.FormEvent) {
    e.preventDefault();
    const esAnual = planCarnet === 'anual_60';
    const data = await llamarApi({
      accion: 'activar_carnet',
      codigo_carnet: codigoCarnet,
      codigo_referido_propio: codigoRefPropio,
      nombre_completo: nombreSocio,
      telefono: telefonoSocio || null,
      referido_por_codigo: referidoPor || null,
      monto_pagado: esAnual ? 60 : 15,
      dias_vigencia: esAnual ? 365 : 7,
      requiere_validacion: false,
      notificar_telegram: true,
    });

    if (data && Array.isArray(data) && data[0]) {
      const row = data[0];
      setStatusMsg(
        `Identicard ${row.codigo_carnet} activada (${esAnual ? '365 días' : '7 días'}). Comisión generada: S/ ${Number(row.comision_generada).toFixed(2)}`
      );
      setCodigoCarnet('');
      setCodigoRefPropio('');
      setNombreSocio('');
      setTelefonoSocio('');
      setReferidoPor('');
    }
  }

  async function cambiarEstadoNegocio(negocioId: string, nuevoEstado: 'active' | 'rejected') {
    const { error } = await supabasePublic
      .from('businesses')
      .update({ status: nuevoEstado })
      .eq('id', negocioId);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    try {
      await supabasePublic
        .from('aliados_territoriales')
        .update({
          activo: nuevoEstado === 'active',
          verificado: nuevoEstado === 'active',
        })
        .eq('business_id', negocioId);
    } catch {
      // Ignorar si no aplica
    }

    setStatusMsg(
      nuevoEstado === 'active'
        ? 'Comercio / oficina aprobado y publicado en el directorio.'
        : 'Comercio / oficina marcado como rechazado.'
    );
    await cargarDatos();
  }

  async function cambiarEstadoJornada(
    jornadaId: string,
    nuevoEstado: 'validado' | 'rechazado'
  ) {
    const { error } = await supabasePublic
      .from('jornadas_transportista')
      .update({ estado_pago: nuevoEstado })
      .eq('id', jornadaId);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setStatusMsg(
      nuevoEstado === 'validado'
        ? 'Jornada de motorizado validada y visible al público.'
        : 'Jornada de motorizado rechazada.'
    );
    await cargarDatos();
  }

  function marcarWhatsAppEnviado(id: string, nombre: string) {
    setAvisadosWhatsApp((prev) => ({ ...prev, [id]: true }));
    setStatusMsg(`Aviso por WhatsApp preparado para ${nombre}.`);
  }

  if (!autorizado) {
    return (
      <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-sm rounded-3xl border border-slate-800 bg-slate-900 p-6 space-y-5 shadow-2xl">
          <div className="flex items-center gap-2.5 text-amber-400">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Acceso Restringido
              </p>
              <h1 className="text-lg font-extrabold text-white">Consola de Operación</h1>
            </div>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            Uso exclusivo de administración para validar pagos, comercios, oficinas y jornadas de
            transporte.
          </p>

          <form onSubmit={verificarPin} className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                PIN de Administrador
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  inputMode="numeric"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="Ingresa tu PIN"
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 pl-10 pr-4 py-2.5 text-sm text-white focus:border-emerald-400 focus:outline-none"
                />
              </div>
            </div>

            {errorPin && (
              <p className="text-xs text-rose-300 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{errorPin}</span>
              </p>
            )}

            <button
              type="submit"
              className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold py-2.5 text-sm transition"
            >
              Ingresar a Operación
            </button>
          </form>
        </div>
      </main>
    );
  }

  const negociosPendientes = negocios.filter((n) => n.status === 'pending').length;
  const jornadasPendientes = jornadas.filter((j) => j.estado_pago === 'pendiente').length;

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-emerald-400 font-semibold">
              IDENTICARD.ME · Consola Operativa (Admin)
            </p>
            <h1 className="text-2xl md:text-3xl font-bold text-white">
              Identicard, Comercios y Transporte Verificado
            </h1>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <button
              type="button"
              onClick={cargarDatos}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Actualizar
            </button>
            <Link
              href="/cuenta"
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700"
            >
              Mi Identicard
            </Link>
            <Link
              href="/directorio"
              className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold"
            >
              Ver Directorio
            </Link>
          </div>
        </header>

        {statusMsg && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-sm text-emerald-200">
            {statusMsg}
          </div>
        )}
        {errorMsg && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">
            {errorMsg}
          </div>
        )}

        <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <p className="text-xs text-slate-400">Oficinas / Comercios Pendientes</p>
            <p className="text-2xl font-bold text-amber-300 mt-1">{negociosPendientes}</p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <p className="text-xs text-slate-400">Jornadas Transporte Pendientes</p>
            <p className="text-2xl font-bold text-cyan-300 mt-1">{jornadasPendientes}</p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <p className="text-xs text-slate-400">Registros en Directorio</p>
            <p className="text-2xl font-bold text-emerald-300 mt-1">{negocios.length}</p>
          </div>
        </section>

        {/* ACTIVAR IDENTICARD */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-3">
          <div className="flex items-center gap-2 text-white">
            <CreditCard className="w-5 h-5 text-sky-400" />
            <h2 className="text-lg font-bold">Activar Identicard (Anual S/ 60 o Turista S/ 15)</h2>
          </div>
          <p className="text-xs text-slate-400">
            Activa beneficios de socio o viajero y calcula S/ 20 de comisión si hay código de
            embajador.
          </p>

          <form onSubmit={handleActivarIdenticard} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={planCarnet}
                onChange={(e) => setPlanCarnet(e.target.value as 'anual_60' | 'turista_15')}
                className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
              >
                <option value="anual_60">Identicard Anual (S/ 60 · 365 días)</option>
                <option value="turista_15">Identicard Turista (S/ 15 · 7 días)</option>
              </select>

              <input
                type="text"
                required
                value={codigoCarnet}
                onChange={(e) => setCodigoCarnet(e.target.value)}
                placeholder="Código Identicard (ej. MEM-ZJ3AF-090)"
                className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
              />

              <input
                type="text"
                required
                value={codigoRefPropio}
                onChange={(e) => setCodigoRefPropio(e.target.value)}
                placeholder="Código referido propio (ej. NET020)"
                className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={nombreSocio}
                onChange={(e) => setNombreSocio(e.target.value)}
                placeholder="Nombre completo del titular"
                className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
              />

              <input
                type="text"
                value={telefonoSocio}
                onChange={(e) => setTelefonoSocio(e.target.value)}
                placeholder="Teléfono / WhatsApp"
                className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
              />

              <input
                type="text"
                value={referidoPor}
                onChange={(e) => setReferidoPor(e.target.value)}
                placeholder="Código embajador que refirió (opcional)"
                className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold py-2.5 text-sm transition"
            >
              Activar Identicard y Notificar a Telegram
            </button>
          </form>
        </section>

        {/* COMERCIOS Y OFICINAS */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-3">
          <div className="flex items-center gap-2 text-white">
            <Store className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg font-bold">Comercios y Oficinas ({negocios.length})</h2>
          </div>

          {negocios.length === 0 ? (
            <p className="text-sm text-slate-400">No hay comercios u oficinas registrados.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2 pr-4">Nombre</th>
                    <th className="py-2 pr-4">Rubro</th>
                    <th className="py-2 pr-4">WhatsApp</th>
                    <th className="py-2 pr-4">Estado</th>
                    <th className="py-2">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {negocios.map((biz) => {
                    const enlaceWa = construirEnlaceWhatsApp(
                      biz.whatsapp,
                      biz.name,
                      `tu registro "${biz.name}" está en estado ${biz.status.toUpperCase()}`
                    );
                    const yaAvisado = Boolean(avisadosWhatsApp[biz.id]);

                    return (
                      <tr key={biz.id}>
                        <td className="py-2.5 pr-4 font-semibold text-white">{biz.name}</td>
                        <td className="py-2.5 pr-4 text-slate-300">{biz.category}</td>
                        <td className="py-2.5 pr-4 text-slate-400">{biz.whatsapp || '—'}</td>
                        <td className="py-2.5 pr-4">
                          <span
                            className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                              biz.status === 'active'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : biz.status === 'rejected'
                                  ? 'bg-rose-500/20 text-rose-300'
                                  : 'bg-amber-500/20 text-amber-300'
                            }`}
                          >
                            {biz.status.toUpperCase()}
                          </span>
                        </td>
                        <td className="py-2.5 flex flex-wrap items-center gap-1.5">
                          {biz.status !== 'active' && (
                            <button
                              type="button"
                              onClick={() => cambiarEstadoNegocio(biz.id, 'active')}
                              className="text-xs px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold"
                            >
                              Aprobar
                            </button>
                          )}
                          {biz.status !== 'rejected' && (
                            <button
                              type="button"
                              onClick={() => cambiarEstadoNegocio(biz.id, 'rejected')}
                              className="text-xs px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40"
                            >
                              Rechazar
                            </button>
                          )}
                          {enlaceWa && (
                            <a
                              href={enlaceWa}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => marcarWhatsAppEnviado(biz.id, biz.name)}
                              className={`text-xs px-2.5 py-1 rounded-lg border inline-flex items-center gap-1 font-semibold ${
                                yaAvisado
                                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                  : 'bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border-sky-500/30'
                              }`}
                            >
                              {yaAvisado ? (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5" /> Avisado WA
                                </>
                              ) : (
                                <>
                                  <MessageCircle className="w-3.5 h-3.5" /> Avisar WA
                                </>
                              )}
                            </a>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* JORNADAS DE TRANSPORTE */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-3">
          <div className="flex items-center gap-2 text-white">
            <Bike className="w-5 h-5 text-cyan-400" />
            <h2 className="text-lg font-bold">Jornadas de Motorizados ({jornadas.length})</h2>
          </div>

          {jornadas.length === 0 ? (
            <p className="text-sm text-slate-400">No hay jornadas de transporte registradas.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2 pr-4">Fecha</th>
                    <th className="py-2 pr-4">Motorizado / Placa</th>
                    <th className="py-2 pr-4">Monto</th>
                    <th className="py-2 pr-4">Estado</th>
                    <th className="py-2">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {jornadas.map((j) => {
                    const transp = j.transportistas;
                    const nombreMot = transp?.nombre_completo || 'Motorizado';
                    const placaMot = transp?.placa || 'S/P';
                    const telMot = transp?.whatsapp || transp?.telefono_normalizado;
                    const enlaceWa = construirEnlaceWhatsApp(
                      telMot,
                      nombreMot,
                      `tu jornada del ${j.fecha_jornada} (unidad ${placaMot}) está ${j.estado_pago.toUpperCase()}`
                    );
                    const yaAvisado = Boolean(avisadosWhatsApp[j.id]);

                    return (
                      <tr key={j.id}>
                        <td className="py-2.5 pr-4 font-mono text-xs text-slate-300">
                          {j.fecha_jornada}
                        </td>
                        <td className="py-2.5 pr-4">
                          <span className="font-semibold text-white">{nombreMot}</span>{' '}
                          <span className="font-mono text-xs text-cyan-300">({placaMot})</span>
                        </td>
                        <td className="py-2.5 pr-4">S/ {Number(j.monto_pagado).toFixed(2)}</td>
                        <td className="py-2.5 pr-4">
                          <span
                            className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                              j.estado_pago === 'validado'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : j.estado_pago === 'rechazado'
                                  ? 'bg-rose-500/20 text-rose-300'
                                  : 'bg-amber-500/20 text-amber-300'
                            }`}
                          >
                            {j.estado_pago.toUpperCase()}
                          </span>
                        </td>
                        <td className="py-2.5 flex flex-wrap items-center gap-1.5">
                          {j.estado_pago !== 'validado' && (
                            <button
                              type="button"
                              onClick={() => cambiarEstadoJornada(j.id, 'validado')}
                              className="text-xs px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold"
                            >
                              Validar
                            </button>
                          )}
                          {j.estado_pago !== 'rechazado' && (
                            <button
                              type="button"
                              onClick={() => cambiarEstadoJornada(j.id, 'rechazado')}
                              className="text-xs px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40"
                            >
                              Rechazar
                            </button>
                          )}
                          {enlaceWa && (
                            <a
                              href={enlaceWa}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => marcarWhatsAppEnviado(j.id, nombreMot)}
                              className={`text-xs px-2.5 py-1 rounded-lg border inline-flex items-center gap-1 font-semibold ${
                                yaAvisado
                                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                  : 'bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border-sky-500/30'
                              }`}
                            >
                              {yaAvisado ? (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5" /> Avisado WA
                                </>
                              ) : (
                                <>
                                  <MessageCircle className="w-3.5 h-3.5" /> Avisar WA
                                </>
                              )}
                            </a>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}