'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Lock, KeyRound, ShieldAlert, MessageCircle, CheckCircle2 } from 'lucide-react';
import { supabasePublic } from '@/lib/supabase/public';
import type { Gremio, RondaSorteo, AporteRonda, OrigenEntrada } from '@/lib/types/identicard';

type AporteConEstado = AporteRonda & {
  estado_pago?: 'pendiente' | 'validado' | 'rechazado';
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

  const [gremios, setGremios] = useState<Gremio[]>([]);
  const [rondas, setRondas] = useState<RondaSorteo[]>([]);
  const [rondaActivaId, setRondaActivaId] = useState('');
  const [aportes, setAportes] = useState<AporteConEstado[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [avisadosWhatsApp, setAvisadosWhatsApp] = useState<Record<string, boolean>>({});

  // Nueva ronda
  const [codigoRonda, setCodigoRonda] = useState('');
  const [tipoRonda, setTipoRonda] = useState<'pozo_diario' | 'jueves_estelar'>('pozo_diario');

  // Nuevo aporte
  const [nombreParticipante, setNombreParticipante] = useState('');
  const [contactoParticipante, setContactoParticipante] = useState('');
  const [gremioId, setGremioId] = useState('');
  const [origenEntrada, setOrigenEntrada] = useState<OrigenEntrada>('aporte_diario_s2');
  const [referenciaPago, setReferenciaPago] = useState('');

  // Nueva Identicard anual (S/ 60, 33% = S/ 20 comisión)
  const [codigoCarnet, setCodigoCarnet] = useState('');
  const [codigoRefPropio, setCodigoRefPropio] = useState('');
  const [nombreSocio, setNombreSocio] = useState('');
  const [telefonoSocio, setTelefonoSocio] = useState('');
  const [placaUnidad, setPlacaUnidad] = useState('');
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
    const [{ data: gData }, { data: rData }] = await Promise.all([
      supabasePublic.from('gremios').select('*').eq('activo', true).order('nombre'),
      supabasePublic.from('rondas_sorteo').select('*').order('created_at', { ascending: false }),
    ]);

    const listaGremios = (gData ?? []) as Gremio[];
    const listaRondas = (rData ?? []) as RondaSorteo[];
    setGremios(listaGremios);
    setRondas(listaRondas);

    if (listaGremios.length > 0 && !gremioId) {
      setGremioId(listaGremios[0].id);
    }

    const seleccionada = rondaActivaId || listaRondas[0]?.id || '';
    if (seleccionada) {
      setRondaActivaId(seleccionada);
      const { data: aData } = await supabasePublic
        .from('aportes_ronda')
        .select('*')
        .eq('ronda_id', seleccionada)
        .order('numero_ticket', { ascending: false });
      setAportes((aData ?? []) as AporteConEstado[]);
    }
  }

  useEffect(() => {
    if (!autorizado) return;
    cargarDatos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autorizado, rondaActivaId]);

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

  async function handleCrearRonda(e: React.FormEvent) {
    e.preventDefault();
    const codigoFinal =
      codigoRonda.trim() ||
      `${tipoRonda === 'jueves_estelar' ? 'JUEVES' : 'POZO'}-${new Date().toISOString().slice(0, 10)}-${Date.now().toString().slice(-3)}`;

    const data = await llamarApi({
      accion: 'crear_ronda',
      codigo_ronda: codigoFinal,
      tipo_ronda: tipoRonda,
    });
    if (data) {
      setRondaActivaId(data.id);
      setCodigoRonda('');
      setStatusMsg(`Ronda ${data.codigo_ronda} creada y abierta.`);
    }
  }

  async function handleRegistrarAporte(e: React.FormEvent) {
    e.preventDefault();
    if (!rondaActivaId) {
      setErrorMsg('Selecciona o crea una ronda primero.');
      return;
    }
    const data = await llamarApi({
      accion: 'registrar_aporte',
      ronda_id: rondaActivaId,
      gremio_id: gremioId || null,
      participante_nombre: nombreParticipante,
      participante_contacto: contactoParticipante,
      origen_entrada: origenEntrada,
      referencia_pago: referenciaPago || null,
      notificar_telegram: true,
    });
    if (data && Array.isArray(data) && data[0]) {
      setStatusMsg(data[0].mensaje);
      setNombreParticipante('');
      setContactoParticipante('');
      setReferenciaPago('');
    }
  }

  async function handleActivarIdenticard(e: React.FormEvent) {
    e.preventDefault();
    const data = await llamarApi({
      accion: 'activar_carnet',
      codigo_carnet: codigoCarnet,
      codigo_referido_propio: codigoRefPropio,
      nombre_completo: nombreSocio,
      telefono: telefonoSocio || null,
      gremio_id: gremioId || null,
      placa_o_unidad: placaUnidad || null,
      referido_por_codigo: referidoPor || null,
      monto_pagado: 60,
      notificar_telegram: true,
    });
    if (data && Array.isArray(data) && data[0]) {
      const row = data[0];
      setStatusMsg(
        `Identicard ${row.codigo_carnet} activada (365 días + 30 pases de pozo). Comisión generada: S/ ${Number(row.comision_generada).toFixed(2)}`
      );
      setCodigoCarnet('');
      setCodigoRefPropio('');
      setNombreSocio('');
      setTelefonoSocio('');
      setPlacaUnidad('');
      setReferidoPor('');
    }
  }

  async function handleCerrarRonda(marcarComo: 'cerrada' | 'sorteada') {
    if (!rondaActivaId) return;
    const data = await llamarApi({
      accion: 'cerrar_ronda',
      ronda_id: rondaActivaId,
      marcar_como: marcarComo,
    });
    if (data && Array.isArray(data) && data[0]) {
      const r = data[0];
      setStatusMsg(
        `Ronda ${r.estado.toUpperCase()} · Recaudado: S/ ${Number(r.total_recaudado).toFixed(2)} · Premios: S/ ${Number(r.bolsa_premios).toFixed(2)} · Operación: S/ ${Number(r.aporte_operacion).toFixed(2)} · BMH: S/ ${Number(r.aporte_bmh).toFixed(2)}`
      );
    }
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
            Uso exclusivo de administración para validar pagos, comercios, transportistas y rondas
            del Pozo.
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

  const rondaActual = rondas.find((r) => r.id === rondaActivaId) || null;
  const totalRecaudado = Number(rondaActual?.total_recaudado ?? 0);
  const bolsaPremios = Number(rondaActual?.bolsa_premios ?? 0);
  const aporteOperacion = Number(rondaActual?.aporte_operacion ?? 0);
  const aporteBmh = Number(rondaActual?.aporte_bmh ?? 0);

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-emerald-400 font-semibold">
              IDENTICARD.ME · Consola Operativa (Admin)
            </p>
            <h1 className="text-2xl md:text-3xl font-bold text-white">
              Rondas, Validación de Pagos, Motorizados e Identicard
            </h1>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Link
              href="/cuenta"
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700"
            >
              Mi Identicard
            </Link>
            <Link
              href="/pozo"
              className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold"
            >
              Vista Pública Pozo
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

        {rondaActual && (
          <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
              <p className="text-xs text-slate-400">Recaudado Validado</p>
              <p className="text-xl font-bold text-white mt-1">
                S/ {totalRecaudado.toFixed(2)}
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
              <p className="text-xs text-emerald-300">Bolsa Premios ({rondaActual.pct_premios}%)</p>
              <p className="text-xl font-bold text-emerald-300 mt-1">
                S/ {bolsaPremios.toFixed(2)}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
              <p className="text-xs text-slate-400">Operación ({rondaActual.pct_operacion}%)</p>
              <p className="text-xl font-bold text-white mt-1">
                S/ {aporteOperacion.toFixed(2)}
              </p>
            </div>
            <div className="rounded-2xl border border-sky-500/30 bg-sky-500/10 p-4">
              <p className="text-xs text-sky-300">Fondo Comunitario ({rondaActual.pct_bmh}%)</p>
              <p className="text-xl font-bold text-sky-300 mt-1">
                S/ {aporteBmh.toFixed(2)}
              </p>
            </div>
          </section>
        )}

        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex-1 space-y-1">
              <label className="text-xs text-slate-400 block">Ronda seleccionada</label>
              <select
                value={rondaActivaId}
                onChange={(e) => setRondaActivaId(e.target.value)}
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2.5 text-sm text-white"
              >
                {rondas.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.codigo_ronda} ({r.tipo_ronda}) · {r.estado.toUpperCase()} · S/{' '}
                    {Number(r.total_recaudado).toFixed(2)}
                  </option>
                ))}
              </select>
            </div>

            {rondaActual && (
              <div className="flex flex-wrap gap-2 pt-2 md:pt-5">
                <button
                  type="button"
                  onClick={() => handleCerrarRonda('cerrada')}
                  className="px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-sm font-semibold"
                >
                  Cerrar y Calcular Reparto
                </button>
                <button
                  type="button"
                  onClick={() => handleCerrarRonda('sorteada')}
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-semibold"
                >
                  Marcar Sorteada
                </button>
              </div>
            )}
          </div>

          <form
            onSubmit={handleCrearRonda}
            className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-800"
          >
            <input
              type="text"
              value={codigoRonda}
              onChange={(e) => setCodigoRonda(e.target.value)}
              placeholder="Código ronda (opcional, se genera solo)"
              className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
            />
            <select
              value={tipoRonda}
              onChange={(e) => setTipoRonda(e.target.value as 'pozo_diario' | 'jueves_estelar')}
              className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
            >
              <option value="pozo_diario">Pozo Diario (8:00 PM)</option>
              <option value="jueves_estelar">Jueves Estelar</option>
            </select>
            <button
              type="submit"
              className="rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 px-4 py-2 text-sm font-semibold"
            >
              + Abrir Nueva Ronda
            </button>
          </form>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={handleRegistrarAporte}
            className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-3"
          >
            <h2 className="text-lg font-bold text-white">Registrar Aporte / Entrada a Ronda</h2>
            <p className="text-xs text-slate-400">
              S/ 2 público · S/ 3 motorizado · o 1 pase de cortesía.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={nombreParticipante}
                onChange={(e) => setNombreParticipante(e.target.value)}
                placeholder="Nombre completo"
                className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
              />
              <input
                type="text"
                required
                value={contactoParticipante}
                onChange={(e) => setContactoParticipante(e.target.value)}
                placeholder="DNI o celular"
                className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                value={origenEntrada}
                onChange={(e) => setOrigenEntrada(e.target.value as OrigenEntrada)}
                className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
              >
                <option value="aporte_diario_s2">Aporte Diario Persona (S/ 2.00)</option>
                <option value="aporte_motorizado_s3">Aporte Motorizado (S/ 3.00)</option>
                <option value="pase_anual_30d">Usar 1 Pase de Cortesía</option>
                <option value="ticket_jueves">Entrada Especial</option>
              </select>

              <select
                value={gremioId}
                onChange={(e) => setGremioId(e.target.value)}
                className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
              >
                {gremios.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.nombre}
                  </option>
                ))}
              </select>
            </div>

            <input
              type="text"
              value={referenciaPago}
              onChange={(e) => setReferenciaPago(e.target.value)}
              placeholder="Ref. Plin / Dale / Yape (opcional)"
              className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
            />

            <button
              type="submit"
              className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold py-2.5 text-sm transition"
            >
              Registrar Ticket y Alertar a Telegram
            </button>
          </form>

          <form
            onSubmit={handleActivarIdenticard}
            className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-3"
          >
            <h2 className="text-lg font-bold text-white">Activar Identicard Anual (S/ 60)</h2>
            <p className="text-xs text-slate-400">
              365 días de beneficios + 30 pases de pozo + comisión de S/ 20 si hay promotor.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={nombreSocio}
                onChange={(e) => setNombreSocio(e.target.value)}
                placeholder="Nombre del socio / conductor"
                className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
              />
              <input
                type="text"
                value={telefonoSocio}
                onChange={(e) => setTelefonoSocio(e.target.value)}
                placeholder="Teléfono / WhatsApp"
                className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={placaUnidad}
                onChange={(e) => setPlacaUnidad(e.target.value)}
                placeholder="Placa o unidad mototaxi (opcional)"
                className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
              />
              <input
                type="text"
                value={referidoPor}
                onChange={(e) => setReferidoPor(e.target.value)}
                placeholder="Código promotor que refirió (opcional)"
                className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold py-2.5 text-sm transition"
            >
              Activar Identicard y Calcular Comisión (S/ 20)
            </button>
          </form>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-3">
          <h2 className="text-lg font-bold text-white">Tickets de la Ronda ({aportes.length})</h2>
          {aportes.length === 0 ? (
            <p className="text-sm text-slate-400">Aún no hay tickets registrados en esta ronda.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2 pr-4"># Ticket</th>
                    <th className="py-2 pr-4">Participante</th>
                    <th className="py-2 pr-4">Contacto</th>
                    <th className="py-2 pr-4">Pago</th>
                    <th className="py-2 pr-4">Monto</th>
                    <th className="py-2">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {aportes.map((ap) => {
                    const estadoPago = ap.estado_pago || 'validado';
                    const enlaceWa = construirEnlaceWhatsApp(
                      ap.participante_contacto,
                      ap.participante_nombre || 'participante',
                      `tu ticket #${ap.numero_ticket} está ${estadoPago.toUpperCase()} en el Pozo de las 8:00 PM`
                    );
                    const yaAvisado = Boolean(avisadosWhatsApp[ap.id]);

                    return (
                      <tr key={ap.id}>
                        <td className="py-2.5 pr-4 font-mono text-emerald-400 font-bold">
                          #{ap.numero_ticket}
                        </td>
                        <td className="py-2.5 pr-4">{ap.participante_nombre}</td>
                        <td className="py-2.5 pr-4 text-slate-400">{ap.participante_contacto}</td>
                        <td className="py-2.5 pr-4">
                          <span
                            className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                              estadoPago === 'validado'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : estadoPago === 'rechazado'
                                  ? 'bg-rose-500/20 text-rose-300'
                                  : 'bg-amber-500/20 text-amber-300'
                            }`}
                          >
                            {estadoPago.toUpperCase()}
                          </span>
                        </td>
                        <td className="py-2.5 pr-4">S/ {Number(ap.monto_pagado).toFixed(2)}</td>
                        <td className="py-2.5 flex flex-wrap items-center gap-1.5">
                          {estadoPago !== 'validado' && (
                            <button
                              type="button"
                              onClick={() =>
                                llamarApi({ accion: 'validar_aporte', aporte_id: ap.id })
                              }
                              className="text-xs px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold"
                            >
                              Aceptar Pago
                            </button>
                          )}
                          {estadoPago !== 'rechazado' && (
                            <button
                              type="button"
                              onClick={() =>
                                llamarApi({ accion: 'rechazar_aporte', aporte_id: ap.id })
                              }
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
                              onClick={() =>
                                marcarWhatsAppEnviado(
                                  ap.id,
                                  ap.participante_nombre || 'participante'
                                )
                              }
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
                          {estadoPago === 'validado' &&
                            (ap.es_ganador ? (
                              <span className="text-xs font-semibold text-amber-300 py-1">
                                Ganador (S/ {Number(ap.premio_asignado).toFixed(2)})
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  llamarApi({
                                    accion: 'marcar_ganador',
                                    aporte_id: ap.id,
                                    es_ganador: true,
                                    premio_asignado: rondaActual?.bolsa_premios ?? 0,
                                  })
                                }
                                className="text-xs px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40"
                              >
                                Marcar Ganador
                              </button>
                            ))}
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