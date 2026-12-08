'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import {
  ShieldCheck,
  Ticket,
  Bike,
  Compass,
  CheckCircle2,
  QrCode,
  ArrowRight,
  Copy,
  Check,
  KeyRound,
} from 'lucide-react';
import { supabasePublic } from '@/lib/supabase/public';
import type { RondaSorteo } from '@/lib/types/identicard';

type Modalidad = 'pozo_s2' | 'motorizado_s3' | 'turista_s15' | 'carnet_s60';

const PAGO_NUMERO = '955537731';
const STORAGE_TEL_KEY = 'identicard_sesion_tel';
const STORAGE_PIN_KEY = 'identicard_sesion_pin';

function normalizarTelefono(raw: string): string {
  const digitos = raw.replace(/\D/g, '');
  if (!digitos) return '';
  if (digitos.startsWith('51') && digitos.length >= 11) return digitos.slice(0, 11);
  if (digitos.length === 9) return `51${digitos}`;
  return digitos;
}

function guardarSesionLocal(telefono: string, pin: string) {
  if (typeof window === 'undefined') return;
  try {
    const telNorm = normalizarTelefono(telefono);
    if (telNorm) window.localStorage.setItem(STORAGE_TEL_KEY, telNorm);
    if (/^\d{4}$/.test(pin)) window.localStorage.setItem(STORAGE_PIN_KEY, pin);
  } catch {
    // Ignorar restricciones de storage
  }
}

export default function ParticiparPage() {
  const [modalidad, setModalidad] = useState<Modalidad>('turista_s15');
  const [rondaAbierta, setRondaAbierta] = useState<RondaSorteo | null>(null);
  const [copiado, setCopiado] = useState(false);

  const [nombre, setNombre] = useState('');
  const [contacto, setContacto] = useState('');
  const [pinPersonal, setPinPersonal] = useState('');
  const [tipoVehiculo, setTipoVehiculo] = useState('mototaxi');
  const [zonaOperacion, setZonaOperacion] = useState('Catacaos');
  const [placa, setPlaca] = useState('');
  const [referidoPor, setReferidoPor] = useState('');
  const [referenciaPago, setReferenciaPago] = useState('');

  const [enviando, setEnviando] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resultado, setResultado] = useState<{
    titulo: string;
    estadoTexto: string;
    detalle: string;
    codigo: string;
    rutaVerificacion: string;
  } | null>(null);

  useEffect(() => {
    async function cargarRonda() {
      const { data: rData } = await supabasePublic
        .from('rondas_sorteo')
        .select('*')
        .eq('estado', 'abierta')
        .order('created_at', { ascending: false })
        .limit(1);

      setRondaAbierta((rData?.[0] as RondaSorteo | undefined) ?? null);
    }
    cargarRonda();

    try {
      const telGuardado = window.localStorage.getItem(STORAGE_TEL_KEY);
      const pinGuardado = window.localStorage.getItem(STORAGE_PIN_KEY);
      if (telGuardado) setContacto(telGuardado.startsWith('51') ? telGuardado.slice(2) : telGuardado);
      if (pinGuardado) setPinPersonal(pinGuardado);
    } catch {
      // Ignorar
    }
  }, []);

  const etiquetaCategoria =
    modalidad === 'motorizado_s3'
      ? 'Motorizado (Mototaxi / Moto / Taxi)'
      : modalidad === 'pozo_s2'
        ? 'Participante Pozo Diario (8:00 PM)'
        : 'Viajero / Identicard';

  function copiarNumero() {
    navigator.clipboard.writeText(PAGO_NUMERO);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setResultado(null);

    if (!/^\d{4}$/.test(pinPersonal.trim())) {
      setErrorMsg('Crea un PIN personal de 4 dígitos para entrar luego desde tu celular o laptop.');
      return;
    }

    setEnviando(true);

    try {
      const telNorm = normalizarTelefono(contacto);
      const pinLimpio = pinPersonal.trim();

      if (modalidad === 'carnet_s60' || modalidad === 'turista_s15') {
        const esAnual = modalidad === 'carnet_s60';
        const sufijo = Math.random().toString(36).substring(2, 6).toUpperCase();
        const num = Date.now().toString().slice(-3);
        const codigoCarnet = `${esAnual ? 'MEM' : 'TUR'}-${sufijo}-${num}`;
        const codigoRefPropio = `ID${sufijo}`;

        const res = await fetch('/api/operacion', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            accion: 'activar_carnet',
            codigo_carnet: codigoCarnet,
            codigo_referido_propio: codigoRefPropio,
            nombre_completo: nombre.trim(),
            telefono: telNorm || contacto.trim(),
            placa_o_unidad: null,
            referido_por_codigo: referidoPor.trim() ? referidoPor.trim().toUpperCase() : null,
            monto_pagado: esAnual ? 60 : 15,
            dias_vigencia: esAnual ? 365 : 7,
            pases_pozo: esAnual ? 30 : 3,
            referencia_pago: referenciaPago.trim() || null,
            requiere_validacion: true,
            notificar_telegram: true,
          }),
        });

        const json = await res.json();
        if (!res.ok || !json.ok) {
          throw new Error(json.error || 'No se pudo activar tu Identicard.');
        }

        await fetch('/api/auth-pin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            accion: 'registrar_pin',
            telefono: telNorm,
            pin: pinLimpio,
            nombre_completo: nombre.trim(),
            codigo_carnet: codigoCarnet,
          }),
        });

        guardarSesionLocal(telNorm, pinLimpio);

        setResultado({
          titulo: esAnual
            ? '¡Identicard Anual Enviada a Validación!'
            : '¡Identicard Turista (7 Días) Enviada a Validación!',
          estadoTexto: 'En validación (enviado)',
          detalle: esAnual
            ? `Queda en estado "En validación (enviado)" hasta que se confirme tu pago. Al aprobarse, se activa por 365 días, 30 jugadas al Pozo y tu código ${codigoRefPropio} (S/ 20 por referido). Puedes verla en Mi Identicard con tu celular y PIN.`
            : `Queda en estado "En validación (enviado)" hasta que se confirme tu pago. Al aprobarse, tendrás 7 días de beneficios, transporte verificado y 3 jugadas al Pozo. Puedes verla en Mi Identicard con tu celular y PIN.`,
          codigo: codigoCarnet,
          rutaVerificacion: '/cuenta?tab=tarjeta',
        });
      } else {
        if (!rondaAbierta) {
          throw new Error(
            'Aún no hay una ronda abierta para el sorteo de las 8:00 PM. Pide al administrador abrir la ronda de hoy.'
          );
        }

        const esMotorizado = modalidad === 'motorizado_s3';
        const placaLimpia = placa.trim().toUpperCase();
        const nombreFinal = esMotorizado
          ? `${nombre.trim()} · Unidad ${placaLimpia}`
          : nombre.trim();

        const res = await fetch('/api/operacion', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            accion: 'registrar_aporte',
            ronda_id: rondaAbierta.id,
            participante_nombre: nombreFinal,
            participante_contacto: telNorm || contacto.trim(),
            origen_entrada: esMotorizado ? 'aporte_motorizado_s3' : 'aporte_diario_s2',
            referencia_pago: referenciaPago.trim() || null,
            requiere_validacion: true,
            notificar_telegram: true,
          }),
        });

        const json = await res.json();
        if (!res.ok || !json.ok) {
          throw new Error(json.error || 'No se pudo registrar tu participación.');
        }

        const fila = Array.isArray(json.data) ? json.data[0] : json.data;
        const ticketNum = fila?.numero_ticket ?? 'OK';

        if (esMotorizado && placaLimpia) {
          await supabasePublic.from('transportistas').upsert(
            {
              telefono_normalizado: telNorm,
              whatsapp: telNorm,
              nombre_completo: nombre.trim(),
              tipo_vehiculo: tipoVehiculo,
              placa: placaLimpia,
              zona_operacion: zonaOperacion.trim() || 'Catacaos',
              activo: true,
            },
            { onConflict: 'placa' }
          );
        }

        await fetch('/api/auth-pin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            accion: 'registrar_pin',
            telefono: telNorm,
            pin: pinLimpio,
            nombre_completo: nombre.trim(),
          }),
        });

        guardarSesionLocal(telNorm, pinLimpio);

        setResultado({
          titulo: esMotorizado
            ? '¡Jornada de Motorizado Enviada a Validación!'
            : '¡Ticket Enviado a Validación · Pozo 8:00 PM!',
          estadoTexto: 'En validación (enviado)',
          detalle: esMotorizado
            ? `Tu unidad (${placaLimpia}) y ticket #${ticketNum} están "En validación (enviado)". Solo cuando se valide tu pago aparecerás visible al público para recibir pasajeros en el directorio.`
            : `Tu ticket #${ticketNum} en la ronda ${rondaAbierta.codigo_ronda} está "En validación (enviado)" y entra al sorteo de las 8:00 PM al confirmar el pago.`,
          codigo: esMotorizado ? `${placaLimpia} · TICKET #${ticketNum}` : `TICKET #${ticketNum}`,
          rutaVerificacion: esMotorizado ? '/cuenta?tab=transporte' : '/pozo',
        });
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error inesperado al registrar.');
    } finally {
      setEnviando(false);
    }
  }

  const montoActual =
    modalidad === 'pozo_s2'
      ? 'S/ 2.00'
      : modalidad === 'motorizado_s3'
        ? 'S/ 3.00'
        : modalidad === 'turista_s15'
          ? 'S/ 15.00'
          : 'S/ 60.00';

  const qrPagoTexto = `PLIN-DALE|${PAGO_NUMERO}|IDENTICARD|${montoActual}|${contacto || 'VIAJERO'}`;

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#FAF8F5] text-slate-900 px-4 py-6 md:py-10">
      <div className="max-w-xl mx-auto space-y-6">
        <section className="space-y-3">
          <div className="text-center space-y-1">
            <h1 className="text-2xl font-extrabold text-[#0B1F3A]">Elige cómo participar hoy</h1>
            <p className="text-xs text-slate-600">
              Acceso en laptop y celular con tu número + PIN de 4 dígitos · Pozo 8:00 PM
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              type="button"
              onClick={() => {
                setModalidad('turista_s15');
                setPlaca('');
                setResultado(null);
              }}
              className={`rounded-2xl p-3 text-center border transition flex flex-col items-center justify-between gap-1 ${
                modalidad === 'turista_s15'
                  ? 'bg-[#0B1F3A] border-[#0B1F3A] text-white shadow-md'
                  : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
              }`}
            >
              <Compass
                className={`w-5 h-5 ${
                  modalidad === 'turista_s15' ? 'text-amber-400' : 'text-sky-600'
                }`}
              />
              <span className="text-[11px] font-bold leading-tight">Identicard Turista 7d</span>
              <span className="text-sm font-extrabold text-amber-500">S/ 15</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setModalidad('carnet_s60');
                setPlaca('');
                setResultado(null);
              }}
              className={`rounded-2xl p-3 text-center border transition flex flex-col items-center justify-between gap-1 ${
                modalidad === 'carnet_s60'
                  ? 'bg-[#0B1F3A] border-[#0B1F3A] text-white shadow-md'
                  : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
              }`}
            >
              <ShieldCheck
                className={`w-5 h-5 ${
                  modalidad === 'carnet_s60' ? 'text-amber-400' : 'text-amber-600'
                }`}
              />
              <span className="text-[11px] font-bold leading-tight">Identicard Anual</span>
              <span className="text-sm font-extrabold text-amber-500">S/ 60</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setModalidad('pozo_s2');
                setPlaca('');
                setResultado(null);
              }}
              className={`rounded-2xl p-3 text-center border transition flex flex-col items-center justify-between gap-1 ${
                modalidad === 'pozo_s2'
                  ? 'bg-[#0B1F3A] border-[#0B1F3A] text-white shadow-md'
                  : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
              }`}
            >
              <Ticket
                className={`w-5 h-5 ${
                  modalidad === 'pozo_s2' ? 'text-emerald-400' : 'text-emerald-600'
                }`}
              />
              <span className="text-[11px] font-bold leading-tight">Pozo 8:00 PM</span>
              <span className="text-sm font-extrabold text-emerald-500">S/ 2</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setModalidad('motorizado_s3');
                setResultado(null);
              }}
              className={`rounded-2xl p-3 text-center border transition flex flex-col items-center justify-between gap-1 ${
                modalidad === 'motorizado_s3'
                  ? 'bg-[#0B1F3A] border-[#0B1F3A] text-white shadow-md'
                  : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
              }`}
            >
              <Bike
                className={`w-5 h-5 ${
                  modalidad === 'motorizado_s3' ? 'text-sky-300' : 'text-sky-600'
                }`}
              />
              <span className="text-[11px] font-bold leading-tight">Motorizado</span>
              <span className="text-sm font-extrabold text-sky-400">S/ 3 / día</span>
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 text-xs text-slate-700 leading-relaxed shadow-sm">
            {modalidad === 'turista_s15' && (
              <p>
                <strong className="text-[#0B1F3A]">Identicard Turista (7 días · S/ 15):</strong>{' '}
                Descuentos en comercios, hoteles y tours + contacto con motorizados verificados +{' '}
                <strong>3 jugadas de cortesía</strong> al Pozo de las 8:00 PM.
              </p>
            )}
            {modalidad === 'carnet_s60' && (
              <p>
                <strong className="text-[#0B1F3A]">Identicard Anual (365 días · S/ 60):</strong>{' '}
                Beneficios todo el año en todos los destinos, <strong>30 jugadas al Pozo</strong> y{' '}
                <strong>S/ 20 de comisión</strong> por cada socio que invites.
              </p>
            )}
            {modalidad === 'pozo_s2' && (
              <p>
                <strong className="text-emerald-700">Ticket Pozo 8:00 PM (S/ 2):</strong> Obtienes{' '}
                <strong>1 ticket</strong> para el sorteo de hoy a las 8:00 PM.
              </p>
            )}
            {modalidad === 'motorizado_s3' && (
              <p>
                <strong className="text-sky-700">Motorizado (S/ 3 por día trabajado):</strong>{' '}
                Quedas guardado para renovar tu jornada diaria y, una vez validado tu pago, apareces
                visible al público para recibir pasajeros + <strong>1 ticket al Pozo 8:00 PM</strong>.
              </p>
            )}
          </div>
        </section>

        {resultado ? (
          <section className="rounded-3xl border border-amber-300 bg-amber-50 p-6 space-y-4 text-center">
            <CheckCircle2 className="w-12 h-12 text-amber-600 mx-auto" />
            <span className="inline-block px-3 py-1 rounded-full bg-amber-200/80 text-amber-950 text-xs font-extrabold">
              {resultado.estadoTexto}
            </span>
            <div className="space-y-1">
              <h2 className="text-xl font-extrabold text-[#0B1F3A]">{resultado.titulo}</h2>
              <p className="font-mono text-lg font-extrabold text-emerald-700">
                {resultado.codigo}
              </p>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">{resultado.detalle}</p>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <Link
                href={resultado.rutaVerificacion}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#EA580C] hover:bg-orange-700 text-white font-extrabold py-3.5 text-sm transition"
              >
                <span>Ir a Mi Identicard</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={() => {
                  setResultado(null);
                  setNombre('');
                  setPlaca('');
                  setReferenciaPago('');
                }}
                className="rounded-2xl bg-white hover:bg-slate-50 border border-slate-300 px-4 py-3 text-xs font-bold text-[#0B1F3A]"
              >
                Registrar otro
              </button>
            </div>
          </section>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 shadow-sm"
          >
            {errorMsg && (
              <div className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 font-medium">
                {errorMsg}
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nombre completo
                </label>
                <input
                  type="text"
                  required
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Ej. Carlos Mendoza"
                  className="w-full rounded-xl bg-slate-50 border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Celular (WhatsApp)
                  </label>
                  <input
                    type="tel"
                    required
                    value={contacto}
                    onChange={(e) => setContacto(e.target.value)}
                    placeholder="Ej. 944123456"
                    className="w-full rounded-xl bg-slate-50 border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                    <KeyRound className="w-3.5 h-3.5 text-emerald-700" />
                    <span>PIN personal (4 dígitos)</span>
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    pattern="\d{4}"
                    required
                    value={pinPersonal}
                    onChange={(e) => setPinPersonal(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="Ej. 1234"
                    className="w-full rounded-xl bg-slate-50 border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 font-mono tracking-widest focus:border-[#0B1F3A] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Modalidad</label>
                <div className="w-full rounded-xl bg-slate-100 border border-slate-200 px-3.5 py-2.5 text-sm text-[#0B1F3A] font-bold">
                  {etiquetaCategoria}
                </div>
              </div>

              {modalidad === 'motorizado_s3' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-sky-800 mb-1">Vehículo</label>
                    <select
                      value={tipoVehiculo}
                      onChange={(e) => setTipoVehiculo(e.target.value)}
                      className="w-full rounded-xl bg-sky-50/50 border border-sky-400 px-3 py-2.5 text-sm text-slate-900"
                    >
                      <option value="mototaxi">Mototaxi</option>
                      <option value="moto_lineal">Moto lineal</option>
                      <option value="taxi">Taxi / Auto</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-sky-800 mb-1">
                      Placa / Unidad *
                    </label>
                    <input
                      type="text"
                      required
                      value={placa}
                      onChange={(e) => setPlaca(e.target.value)}
                      placeholder="Ej. 4582-AB"
                      className="w-full rounded-xl bg-sky-50/50 border border-sky-400 px-3 py-2.5 text-sm text-slate-900 uppercase focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-sky-800 mb-1">Destino / Zona</label>
                    <input
                      type="text"
                      value={zonaOperacion}
                      onChange={(e) => setZonaOperacion(e.target.value)}
                      placeholder="Catacaos"
                      className="w-full rounded-xl bg-sky-50/50 border border-sky-400 px-3 py-2.5 text-sm text-slate-900"
                    />
                  </div>
                </div>
              )}

              {(modalidad === 'carnet_s60' || modalidad === 'turista_s15') && (
                <div>
                  <label className="block text-xs font-bold text-amber-800 mb-1">
                    Código de promotor / embajador (opcional)
                  </label>
                  <input
                    type="text"
                    value={referidoPor}
                    onChange={(e) => setReferidoPor(e.target.value)}
                    placeholder="Ej. ID4A9B (si nadie te invitó, déjalo vacío)"
                    className="w-full rounded-xl bg-slate-50 border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 uppercase focus:border-amber-500 focus:outline-none"
                  />
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-[#FAF8F5] p-4 space-y-3">
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <div className="bg-white p-2 rounded-xl border border-slate-200 shrink-0">
                  <QRCodeSVG value={qrPagoTexto} size={84} />
                </div>
                <div className="space-y-1 text-center sm:text-left flex-1">
                  <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700">
                    <QrCode className="w-3.5 h-3.5" />
                    <span>Pagar {montoActual} por Plin o Banco Dale</span>
                  </div>
                  <p className="text-xs text-slate-700">
                    Número: <strong className="font-mono text-sm text-[#0B1F3A]">{PAGO_NUMERO}</strong>
                    <button
                      type="button"
                      onClick={copiarNumero}
                      className="ml-2 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-200 hover:bg-slate-300 text-[11px] font-bold text-[#0B1F3A]"
                    >
                      {copiado ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiado ? 'Copiado' : 'Copiar'}</span>
                    </button>
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Desde Yape u otros bancos: <strong>Otros Bancos → Banco Dale</strong> al{' '}
                    <strong>{PAGO_NUMERO}</strong>.
                  </p>
                </div>
              </div>

              <input
                type="text"
                value={referenciaPago}
                onChange={(e) => setReferenciaPago(e.target.value)}
                placeholder="N° de operación Plin / Dale (opcional)"
                className="w-full rounded-xl bg-white border border-slate-300 px-3 py-2 text-xs text-slate-900"
              />
            </div>

            <button
              type="submit"
              disabled={enviando}
              className="w-full rounded-2xl bg-[#EA580C] hover:bg-orange-700 disabled:opacity-50 text-white font-extrabold py-4 text-sm shadow-md shadow-orange-600/20 transition"
            >
              {enviando
                ? 'Enviando...'
                : modalidad === 'carnet_s60'
                  ? 'Activar Identicard Anual (S/ 60)'
                  : modalidad === 'turista_s15'
                    ? 'Activar Identicard Turista 7 Días (S/ 15)'
                    : modalidad === 'motorizado_s3'
                      ? 'Activar Motorizado + Pozo 8:00 PM (S/ 3)'
                      : 'Comprar Ticket Pozo 8:00 PM (S/ 2)'}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}