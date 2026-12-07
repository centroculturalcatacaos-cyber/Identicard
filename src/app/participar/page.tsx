'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import {
  ShieldCheck,
  Ticket,
  Bike,
  CheckCircle2,
  QrCode,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { supabasePublic } from '@/lib/supabase/public';
import type { Gremio, RondaSorteo } from '@/lib/types/identicard';

type Modalidad = 'pozo_s2' | 'motorizado_s3' | 'carnet_s60';

export default function ParticiparPage() {
  const [modalidad, setModalidad] = useState<Modalidad>('pozo_s2');
  const [rondaAbierta, setRondaAbierta] = useState<RondaSorteo | null>(null);
  const [gremios, setGremios] = useState<Gremio[]>([]);

  // Campos del formulario
  const [nombre, setNombre] = useState('');
  const [contacto, setContacto] = useState('');
  const [placa, setPlaca] = useState('');
  const [gremioId, setGremioId] = useState('');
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
    async function cargarContexto() {
      const [{ data: rData }, { data: gData }] = await Promise.all([
        supabasePublic
          .from('rondas_sorteo')
          .select('*')
          .eq('estado', 'abierta')
          .order('created_at', { ascending: false })
          .limit(1),
        supabasePublic.from('gremios').select('*').eq('activo', true).order('nombre'),
      ]);

      setRondaAbierta((rData?.[0] as RondaSorteo | undefined) ?? null);
      const listaGremios = (gData ?? []) as Gremio[];
      setGremios(listaGremios);
      if (listaGremios.length > 0) {
        setGremioId(listaGremios[0].id);
      }
    }
    cargarContexto();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setResultado(null);
    setEnviando(true);

    try {
      if (modalidad === 'carnet_s60') {
        const sufijo = Math.random().toString(36).substring(2, 6).toUpperCase();
        const num = Date.now().toString().slice(-3);
        const codigoCarnet = `MEM-${sufijo}-${num}`;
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
            gremio_id: gremioId || null,
            placa_o_unidad: placa.trim() || null,
            referido_por_codigo: referidoPor.trim() || null,
            monto_pagado: 60,
            referencia_pago: referenciaPago.trim() || null,
          }),
        });

        const json = await res.json();
        if (!res.ok || !json.ok) {
          throw new Error(json.error || 'No se pudo activar la tarjeta anual.');
        }

        setResultado({
          titulo: '¡Tarjeta Identicard Anual Activada!',
          detalle: `Vigente por 365 días con descuentos en el Circuito Territorial, 30 pases de cortesía al Pozo y tu código de embajador ${codigoRefPropio} (ganas S/ 20 por cada referido).`,
          codigo: codigoCarnet,
          rutaVerificacion: `/cuenta?codigo=${encodeURIComponent(codigoCarnet)}`,
        });
      } else {
        if (!rondaAbierta) {
          throw new Error(
            'Aún no hay una ronda del pozo abierta hoy. Pide al administrador abrir la ronda del día.'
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
            gremio_id: gremioId || null,
            participante_nombre: nombreFinal,
            participante_contacto: contacto.trim(),
            origen_entrada: esMotorizado ? 'aporte_motorizado_s3' : 'aporte_diario_s2',
            referencia_pago: referenciaPago.trim() || null,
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
            ? '¡Unidad Verificada Hoy + Ticket del Pozo Activo!'
            : '¡Ticket del Pozo Diario Registrado!',
          detalle: esMotorizado
            ? `Tu unidad (${placa.trim().toUpperCase()}) queda verificada hoy en el directorio y participas automáticamente en el sorteo de la ronda ${rondaAbierta.codigo_ronda}. (Para descuentos personales en comercios, activa tu Identicard Anual de S/ 60).`
            : `Ya estás participando en la ronda ${rondaAbierta.codigo_ronda} con tu ticket #${ticketNum}. Recuerda: este ticket es exclusivo para el sorteo; si quieres descuentos en comercios todo el año, activa tu Identicard Anual de S/ 60.`,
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
    modalidad === 'pozo_s2' ? 'S/ 2.00' : modalidad === 'motorizado_s3' ? 'S/ 3.00' : 'S/ 60.00';

  const qrPagoTexto = `IDENTICARD.ME|${modalidad.toUpperCase()}|${montoActual}|${contacto || 'INVITADO'}`;

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 px-4 py-6 md:py-10">
      <div className="max-w-xl mx-auto space-y-6">
        {/* Cabecera */}
        <header className="flex items-center justify-between border-b border-slate-800 pb-4">
          <Link href="/" className="flex items-center gap-2 font-bold text-lg text-white">
            <Sparkles className="w-5 h-5 text-emerald-400" />
            <span>
              IDENTICARD<span className="text-emerald-400">.ME</span>
            </span>
          </Link>
          <div className="flex gap-2 text-xs">
            <Link
              href="/pozo"
              className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:bg-slate-800"
            >
              Ver Pozo
            </Link>
            <Link
              href="/directorio"
              className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:bg-slate-800"
            >
              Comercios
            </Link>
          </div>
        </header>

        {/* Selector de 3 modalidades */}
        <section className="space-y-3">
          <div className="text-center space-y-1">
            <h1 className="text-2xl font-bold text-white">Elige cómo participar hoy</h1>
            <p className="text-xs text-slate-400">
              Sin contraseñas ni trámites largos. Activa directo desde tu celular.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => {
                setModalidad('pozo_s2');
                setResultado(null);
                setErrorMsg(null);
              }}
              className={`rounded-2xl p-3 text-center border transition flex flex-col items-center justify-between gap-1.5 ${
                modalidad === 'pozo_s2'
                  ? 'bg-emerald-500/15 border-emerald-400 text-white shadow-lg shadow-emerald-500/10'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <Ticket
                className={`w-6 h-6 ${
                  modalidad === 'pozo_s2' ? 'text-emerald-400' : 'text-slate-400'
                }`}
              />
              <span className="text-xs font-semibold leading-tight">Ticket Pozo Diario</span>
              <span className="text-sm font-extrabold text-emerald-400">S/ 2</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setModalidad('motorizado_s3');
                setResultado(null);
                setErrorMsg(null);
              }}
              className={`rounded-2xl p-3 text-center border transition flex flex-col items-center justify-between gap-1.5 ${
                modalidad === 'motorizado_s3'
                  ? 'bg-sky-500/15 border-sky-400 text-white shadow-lg shadow-sky-500/10'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <Bike
                className={`w-6 h-6 ${
                  modalidad === 'motorizado_s3' ? 'text-sky-400' : 'text-slate-400'
                }`}
              />
              <span className="text-xs font-semibold leading-tight">Motorizado + Pozo</span>
              <span className="text-sm font-extrabold text-sky-400">S/ 3 / día</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setModalidad('carnet_s60');
                setResultado(null);
                setErrorMsg(null);
              }}
              className={`rounded-2xl p-3 text-center border transition flex flex-col items-center justify-between gap-1.5 ${
                modalidad === 'carnet_s60'
                  ? 'bg-amber-500/15 border-amber-400 text-white shadow-lg shadow-amber-500/10'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <ShieldCheck
                className={`w-6 h-6 ${
                  modalidad === 'carnet_s60' ? 'text-amber-400' : 'text-slate-400'
                }`}
              />
              <span className="text-xs font-semibold leading-tight">Tarjeta Identicard</span>
              <span className="text-sm font-extrabold text-amber-400">S/ 60 / año</span>
            </button>
          </div>

          {/* Explicación clara de lo que incluye cada opción */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5 text-xs text-slate-300 leading-relaxed">
            {modalidad === 'pozo_s2' && (
              <p>
                <strong className="text-emerald-400">Solo Sorteo del Día (S/ 2):</strong> Obtienes{' '}
                <strong>1 número de ticket</strong> para el Pozo Diario.{' '}
                <span className="text-slate-400">
                  (No incluye tarjeta ni descuentos en comercios; para beneficios todo el año elige
                  Tarjeta Identicard S/ 60).
                </span>
              </p>
            )}
            {modalidad === 'motorizado_s3' && (
              <p>
                <strong className="text-sky-400">
                  Mototaxi, Moto Lineal o Taxi (S/ 3 por día trabajado):
                </strong>{' '}
                Activa tu <strong>identificación verificada por QR</strong> en el directorio para que
                los tarjetahabientes te ubiquen y llamen, e incluye{' '}
                <strong>1 ticket automático al Pozo Diario</strong>.
              </p>
            )}
            {modalidad === 'carnet_s60' && (
              <p>
                <strong className="text-amber-400">
                  Tarjeta Digital Identicard (S/ 60 pago único anual):
                </strong>{' '}
                365 días de descuentos en comercios aliados, directorio de motorizados verificados,{' '}
                <strong>30 pases de cortesía al Pozo</strong> y <strong>S/ 20 de comisión</strong>{' '}
                por cada socio que invites.
              </p>
            )}
          </div>
        </section>

        {/* Mensaje de éxito */}
        {resultado ? (
          <section className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-6 space-y-4 text-center">
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-white">{resultado.titulo}</h2>
              <p className="font-mono text-lg font-extrabold text-emerald-300">
                {resultado.codigo}
              </p>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">{resultado.detalle}</p>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <Link
                href={resultado.rutaVerificacion}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-3 text-sm transition"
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
                className="rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 px-4 py-3 text-xs font-semibold"
              >
                Registrar otro
              </button>
            </div>
          </section>
        ) : (
          /* Formulario directo */
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-4"
          >
            {errorMsg && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200">
                {errorMsg}
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Nombre completo</label>
                <input
                  type="text"
                  required
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Ej. Carlos Mendoza"
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:border-emerald-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Celular o DNI</label>
                <input
                  type="text"
                  required
                  value={contacto}
                  onChange={(e) => setContacto(e.target.value)}
                  placeholder="Ej. 944123456"
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:border-emerald-400 focus:outline-none"
                />
              </div>

              {modalidad === 'motorizado_s3' && (
                <div>
                  <label className="block text-xs text-sky-300 mb-1">
                    Placa o Número de Unidad (obligatorio)
                  </label>
                  <input
                    type="text"
                    required
                    value={placa}
                    onChange={(e) => setPlaca(e.target.value)}
                    placeholder="Ej. 4582-AB o Moto Lineal #12"
                    className="w-full rounded-xl bg-slate-950 border border-sky-500/50 px-3.5 py-2.5 text-sm text-white uppercase focus:border-sky-400 focus:outline-none"
                  />
                </div>
              )}

              {modalidad === 'carnet_s60' && (
                <div>
                  <label className="block text-xs text-amber-300 mb-1">
                    Código de promotor que te invitó (opcional)
                  </label>
                  <input
                    type="text"
                    value={referidoPor}
                    onChange={(e) => setReferidoPor(e.target.value)}
                    placeholder="Ej. ID4A9B (si nadie te invitó, déjalo vacío)"
                    className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm text-white uppercase focus:border-amber-400 focus:outline-none"
                  />
                </div>
              )}

              {gremios.length > 0 && (
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Zona / Sector</label>
                  <select
                    value={gremioId}
                    onChange={(e) => setGremioId(e.target.value)}
                    className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm text-white"
                  >
                    {gremios.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.nombre}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Bloque QR de pago */}
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 flex flex-col sm:flex-row items-center gap-4">
              <div className="bg-white p-2.5 rounded-xl shrink-0">
                <QRCodeSVG value={qrPagoTexto} size={96} />
              </div>
              <div className="space-y-1.5 text-center sm:text-left flex-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                  <QrCode className="w-3.5 h-3.5" />
                  <span>Pagar {montoActual} con Yape / Plin</span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Realiza el pago por <strong>{montoActual}</strong> e ingresa los últimos dígitos
                  de tu operación para validación rápida:
                </p>
                <input
                  type="text"
                  value={referenciaPago}
                  onChange={(e) => setReferenciaPago(e.target.value)}
                  placeholder="N° operación Yape/Plin (opcional)"
                  className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-1.5 text-xs text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={enviando}
              className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold py-3.5 text-sm transition"
            >
              {enviando
                ? 'Activando...'
                : modalidad === 'carnet_s60'
                  ? 'Activar Tarjeta Identicard Anual (S/ 60)'
                  : modalidad === 'motorizado_s3'
                    ? 'Verificar Unidad Hoy + Entrar al Pozo (S/ 3)'
                    : 'Participar en el Pozo de Hoy (S/ 2)'}
            </button>
          </form>
        )}

        {/* Nota para comercios */}
        <footer className="rounded-xl border border-slate-800/80 bg-slate-900/40 p-4 text-center space-y-1">
          <p className="text-xs font-semibold text-slate-200">¿Tienes un negocio o servicio?</p>
          <p className="text-[11px] text-slate-400">
            Los comercios ingresan <strong>gratis</strong> al Circuito Territorial ofreciendo un
            beneficio a los portadores de la Tarjeta Identicard.
          </p>
        </footer>
      </div>
    </main>
  );
}