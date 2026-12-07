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
  Sparkles,
  Copy,
  Check,
} from 'lucide-react';
import { supabasePublic } from '@/lib/supabase/public';
import type { RondaSorteo } from '@/lib/types/identicard';

type Modalidad = 'pozo_s2' | 'motorizado_s3' | 'turista_s15' | 'carnet_s60';

const PAGO_NUMERO = '955537731';

export default function ParticiparPage() {
  const [modalidad, setModalidad] = useState<Modalidad>('turista_s15');
  const [rondaAbierta, setRondaAbierta] = useState<RondaSorteo | null>(null);
  const [copiado, setCopiado] = useState(false);

  const [nombre, setNombre] = useState('');
  const [contacto, setContacto] = useState('');
  const [placa, setPlaca] = useState('');
  const [referidoPor, setReferidoPor] = useState('');
  const [referenciaPago, setReferenciaPago] = useState('');

  const [enviando, setEnviando] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resultado, setResultado] = useState<{
    titulo: string;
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
  }, []);

  const etiquetaCategoria =
    modalidad === 'motorizado_s3'
      ? 'Motorizado (Mototaxi / Moto / Taxi)'
      : modalidad === 'pozo_s2'
        ? 'Participante Pozo Diario (8:00 PM)'
        : 'Viajero / Pasaporte Identicard';

  function copiarNumero() {
    navigator.clipboard.writeText(PAGO_NUMERO);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setResultado(null);
    setEnviando(true);

    try {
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
            telefono: contacto.trim(),
            placa_o_unidad: null,
            referido_por_codigo: referidoPor.trim() ? referidoPor.trim().toUpperCase() : null,
            monto_pagado: esAnual ? 60 : 15,
            dias_vigencia: esAnual ? 365 : 7,
            pases_pozo: esAnual ? 30 : 3,
            referencia_pago: referenciaPago.trim() || null,
            notificar_telegram: true,
          }),
        });

        const json = await res.json();
        if (!res.ok || !json.ok) {
          throw new Error(json.error || 'No se pudo activar el Pasaporte Identicard.');
        }

        setResultado({
          titulo: esAnual
            ? '¡Pasaporte Anual Identicard Activado!'
            : '¡Pase Turista (7 Días) Activado!',
          detalle: esAnual
            ? `Vigente por 365 días en Catacaos, Lobitos, Pimentel, Paracas y todo el Perú. Incluye 30 jugadas al Pozo de las 8:00 PM y tu código ${codigoRefPropio} (ganas S/ 20 por referido).`
            : `Vigente por 7 días con descuentos en comercios aliados, transporte verificado y 3 jugadas de cortesía al Pozo de las 8:00 PM.`,
          codigo: codigoCarnet,
          rutaVerificacion: `/cuenta?codigo=${encodeURIComponent(codigoCarnet)}`,
        });
      } else {
        if (!rondaAbierta) {
          throw new Error(
            'Aún no hay una ronda abierta para el sorteo de las 8:00 PM. Pide al administrador abrir la ronda de hoy.'
          );
        }

        const esMotorizado = modalidad === 'motorizado_s3';
        const nombreFinal = esMotorizado
          ? `${nombre.trim()} · Unidad ${placa.trim().toUpperCase()}`
          : nombre.trim();

        const res = await fetch('/api/operacion', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            accion: 'registrar_aporte',
            ronda_id: rondaAbierta.id,
            participante_nombre: nombreFinal,
            participante_contacto: contacto.trim(),
            origen_entrada: esMotorizado ? 'aporte_motorizado_s3' : 'aporte_diario_s2',
            referencia_pago: referenciaPago.trim() || null,
            notificar_telegram: true,
          }),
        });

        const json = await res.json();
        if (!res.ok || !json.ok) {
          throw new Error(json.error || 'No se pudo registrar tu participación.');
        }

        const fila = Array.isArray(json.data) ? json.data[0] : json.data;
        const ticketNum = fila?.numero_ticket ?? 'OK';

        setResultado({
          titulo: esMotorizado
            ? '¡Unidad Verificada Hoy + Ticket Pozo 8:00 PM!'
            : '¡Ticket Registrado para el Pozo de las 8:00 PM!',
          detalle: esMotorizado
            ? `Tu unidad (${placa.trim().toUpperCase()}) está verificada hoy para atender viajeros y participa en el sorteo de las 8:00 PM (Ronda ${rondaAbierta.codigo_ronda}).`
            : `Participas hoy a las 8:00 PM en la ronda ${rondaAbierta.codigo_ronda} con tu ticket #${ticketNum}.`,
          codigo: `TICKET #${ticketNum}`,
          rutaVerificacion: '/pozo',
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
    <main className="min-h-screen bg-[#FAF8F5] text-slate-900 px-4 py-6 md:py-10">
      <div className="max-w-xl mx-auto space-y-6">
        <header className="flex items-center justify-between border-b border-slate-200 pb-4">
          <Link href="/" className="flex items-center gap-2 font-extrabold text-lg text-[#0B1F3A]">
            <Sparkles className="w-5 h-5 text-emerald-600" />
            <span>
              IDENTICARD<span className="text-emerald-600">.ME</span>
            </span>
          </Link>
          <div className="flex gap-2 text-xs font-bold">
            <Link
              href="/pozo"
              className="px-3 py-1.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-[#0B1F3A]"
            >
              Pozo 8:00 PM
            </Link>
            <Link
              href="/directorio"
              className="px-3 py-1.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-[#0B1F3A]"
            >
              Destinos
            </Link>
          </div>
        </header>

        {/* Selector de 4 modalidades */}
        <section className="space-y-3">
          <div className="text-center space-y-1">
            <h1 className="text-2xl font-extrabold text-[#0B1F3A]">Elige cómo participar hoy</h1>
            <p className="text-xs text-slate-600">
              Activación inmediata desde tu celular · Sorteo diario a las 8:00 PM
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
              <span className="text-[11px] font-bold leading-tight">Pase Turista 7d</span>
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
              <span className="text-[11px] font-bold leading-tight">Pasaporte Anual</span>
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
                <strong className="text-[#0B1F3A]">Pase Turista (7 días · S/ 15):</strong> Descuentos
                en comercios, hoteles y tours + contacto con motorizados verificados +{' '}
                <strong>3 jugadas de cortesía</strong> al Pozo de las 8:00 PM.
              </p>
            )}
            {modalidad === 'carnet_s60' && (
              <p>
                <strong className="text-[#0B1F3A]">Pasaporte Anual (365 días · S/ 60):</strong>{' '}
                Beneficios todo el año en todos los destinos, <strong>30 jugadas al Pozo</strong> y{' '}
                <strong>S/ 20 de comisión</strong> por cada socio que invites.
              </p>
            )}
            {modalidad === 'pozo_s2' && (
              <p>
                <strong className="text-emerald-700">Ticket Pozo 8:00 PM (S/ 2):</strong> Obtienes{' '}
                <strong>1 ticket</strong> para el sorteo de hoy a las 8:00 PM. (Exclusivo para el
                sorteo; para descuentos turísticos elige Pase Turista o Pasaporte Anual).
              </p>
            )}
            {modalidad === 'motorizado_s3' && (
              <p>
                <strong className="text-sky-700">Motorizado (S/ 3 por día trabajado):</strong>{' '}
                Activa tu unidad verificada en el directorio para recibir pasajeros e incluye{' '}
                <strong>1 ticket automático al Pozo de las 8:00 PM</strong>.
              </p>
            )}
          </div>
        </section>

        {resultado ? (
          <section className="rounded-3xl border border-emerald-300 bg-emerald-50 p-6 space-y-4 text-center">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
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
                <span>Ver mi Constancia / Estado</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={() => {
                  setResultado(null);
                  setNombre('');
                  setContacto('');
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

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Celular o DNI
                </label>
                <input
                  type="text"
                  required
                  value={contacto}
                  onChange={(e) => setContacto(e.target.value)}
                  placeholder="Ej. 944123456"
                  className="w-full rounded-xl bg-slate-50 border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
                />
              </div>

              {/* Etiqueta fija sin selector cruzado */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Modalidad</label>
                <div className="w-full rounded-xl bg-slate-100 border border-slate-200 px-3.5 py-2.5 text-sm text-[#0B1F3A] font-bold">
                  {etiquetaCategoria}
                </div>
              </div>

              {modalidad === 'motorizado_s3' && (
                <div>
                  <label className="block text-xs font-bold text-sky-800 mb-1">
                    Placa o Número de Unidad (obligatorio)
                  </label>
                  <input
                    type="text"
                    required
                    value={placa}
                    onChange={(e) => setPlaca(e.target.value)}
                    placeholder="Ej. 4582-AB o Moto Lineal #12"
                    className="w-full rounded-xl bg-sky-50/50 border border-sky-400 px-3.5 py-2.5 text-sm text-slate-900 uppercase focus:outline-none"
                  />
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

            {/* Pago Plin / Banco Dale */}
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
                ? 'Activando...'
                : modalidad === 'carnet_s60'
                  ? 'Activar Pasaporte Anual (S/ 60)'
                  : modalidad === 'turista_s15'
                    ? 'Activar Pase Turista 7 Días (S/ 15)'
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