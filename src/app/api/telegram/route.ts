import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

function normalizarTelefonoPeru(raw?: string | null): string {
  if (!raw) return '';
  const digitos = raw.replace(/\D/g, '');
  if (!digitos) return '';
  if (digitos.startsWith('51') && digitos.length >= 11) return digitos.slice(0, 11);
  if (digitos.length === 9) return `51${digitos}`;
  return digitos;
}

function sumarDiasFecha(fechaBaseIso: string, dias: number): string {
  const base = new Date(`${fechaBaseIso}T12:00:00Z`);
  if (Number.isNaN(base.getTime())) {
    const hoy = new Date();
    hoy.setDate(hoy.getDate() + dias);
    return hoy.toISOString().slice(0, 10);
  }
  base.setUTCDate(base.getUTCDate() + dias);
  return base.toISOString().slice(0, 10);
}

async function responderCallback(token: string, callbackQueryId: string, text: string) {
  await fetch(`https://api.telegram.org/bot${token}/answerCallbackQuery`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ callback_query_id: callbackQueryId, text }),
  }).catch(() => {});
}

async function editarMensajeTelegram(
  token: string,
  chatId: number | string,
  messageId: number,
  textoOriginal: string,
  etiquetaEstado: string
) {
  const nuevoTexto = `${textoOriginal}\n\n<b>${etiquetaEstado}</b>`;
  await fetch(`https://api.telegram.org/bot${token}/editMessageText`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      message_id: messageId,
      text: nuevoTexto,
      parse_mode: 'HTML',
    }),
  }).catch(() => {});
}

async function asegurarIdenticardTransportista(
  unidad: {
    id: string;
    nombre_completo: string;
    placa: string;
    telefono_normalizado: string | null;
    whatsapp: string | null;
    referido_por_codigo?: string | null;
  },
  fechaJornada: string
): Promise<string | null> {
  const telNorm = normalizarTelefonoPeru(unidad.telefono_normalizado || unidad.whatsapp);
  const vigenciaHasta = sumarDiasFecha(fechaJornada, 7);
  const placaLimpia = String(unidad.placa || 'UNI').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');

  if (telNorm) {
    const { data: carnetExistente } = await supabaseAdmin
      .from('carnets')
      .select('id, codigo_carnet')
      .eq('telefono_normalizado', telNorm)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (carnetExistente?.id) {
      await supabaseAdmin
        .from('carnets')
        .update({
          estado_pago: 'validado',
          estado_membresia: 'activo',
          placa_o_unidad: unidad.placa,
          fecha_vencimiento_anual: vigenciaHasta,
          pases_pozo_restantes: 0,
        })
        .eq('id', carnetExistente.id);

      return String(carnetExistente.codigo_carnet);
    }
  }

  const sufijo = Math.random().toString(36).slice(2, 6).toUpperCase();
  const codigoCarnet = `TR-${placaLimpia.slice(0, 7) || 'MOV'}-${sufijo}`;
  const codigoReferidoPropio = `REF-${placaLimpia.slice(0, 6) || 'TR'}-${sufijo}`;

  const { data: creado, error } = await supabaseAdmin
    .from('carnets')
    .insert({
      codigo_carnet: codigoCarnet,
      codigo_referido_propio: codigoReferidoPropio,
      nombre_completo: unidad.nombre_completo,
      telefono: unidad.whatsapp || telNorm || null,
      telefono_normalizado: telNorm || null,
      placa_o_unidad: unidad.placa,
      referido_por_codigo: unidad.referido_por_codigo || null,
      monto_pagado: 2.0,
      saldo_comisiones: 0,
      comision_pendiente: 0,
      pases_pozo_restantes: 0,
      estado_pago: 'validado',
      estado_membresia: 'activo',
      fecha_vencimiento_anual: vigenciaHasta,
    })
    .select('codigo_carnet')
    .single();

  if (error || !creado) {
    return null;
  }

  return String(creado.codigo_carnet);
}

export async function POST(req: NextRequest) {
  const token = process.env.IDENTICARD_TELEGRAM_BOT_TOKEN?.trim();
  if (!token) {
    return NextResponse.json({ ok: true });
  }

  try {
    const update = await req.json();
    const cb = update?.callback_query;
    if (!cb?.data || !cb?.message) {
      return NextResponse.json({ ok: true });
    }

    const [accion, id] = String(cb.data).split(':');
    const chatId = cb.message.chat.id;
    const messageId = cb.message.message_id;
    const textoBase = cb.message.text || '';

    if (accion === 'validar_jornada' && id) {
      const { data: jornadaActual, error: errRead } = await supabaseAdmin
        .from('jornadas_transportista')
        .select('id, fecha_jornada, transportista_id, estado_pago')
        .eq('id', id)
        .single();

      if (errRead || !jornadaActual) {
        await responderCallback(token, cb.id, 'Jornada no encontrada');
        return NextResponse.json({ ok: true });
      }

      const yaEstabaValidada = jornadaActual.estado_pago === 'validado';

      if (!yaEstabaValidada) {
        const { error: errUpdate } = await supabaseAdmin
          .from('jornadas_transportista')
          .update({ estado_pago: 'validado' })
          .eq('id', id);

        if (errUpdate) {
          await responderCallback(token, cb.id, 'Error al validar jornada');
          return NextResponse.json({ ok: true });
        }
      }

      const { data: unidad } = await supabaseAdmin
        .from('transportistas')
        .select(
          'id, nombre_completo, placa, telefono_normalizado, whatsapp, referido_por_codigo'
        )
        .eq('id', jornadaActual.transportista_id)
        .maybeSingle();

      let codigoCarnetConductor: string | null = null;
      let comisionPromotorAbonada = false;

      if (unidad) {
        await supabaseAdmin
          .from('transportistas')
          .update({ activo: true })
          .eq('id', unidad.id);

        codigoCarnetConductor = await asegurarIdenticardTransportista(
          unidad,
          String(jornadaActual.fecha_jornada)
        );

        if (!yaEstabaValidada && unidad.referido_por_codigo) {
          const codigoPromotor = String(unidad.referido_por_codigo).trim().toUpperCase();
          const { data: promotorCarnet } = await supabaseAdmin
            .from('carnets')
            .select('id, saldo_comisiones')
            .eq('codigo_referido_propio', codigoPromotor)
            .maybeSingle();

          if (promotorCarnet?.id) {
            const nuevoSaldo = Number(promotorCarnet.saldo_comisiones ?? 0) + 1.0;
            await supabaseAdmin
              .from('carnets')
              .update({ saldo_comisiones: nuevoSaldo })
              .eq('id', promotorCarnet.id);
            comisionPromotorAbonada = true;
          }
        }
      }

      const resumenExtras = [
        '✅ JORNADA VALIDADA · VISIBLE EN DIRECTORIO',
        codigoCarnetConductor ? `• Identicard conductor: <code>${codigoCarnetConductor}</code>` : null,
        comisionPromotorAbonada && unidad?.referido_por_codigo
          ? `• +S/ 1.00 abonado a promotor <code>${unidad.referido_por_codigo}</code> (S/ 2.00 operación)`
          : '• S/ 2.00 operación Identicard',
      ]
        .filter(Boolean)
        .join('\n');

      await responderCallback(token, cb.id, 'Jornada validada e Identicard activa');
      await editarMensajeTelegram(token, chatId, messageId, textoBase, resumenExtras);
    } else if (accion === 'rechazar_jornada' && id) {
      const { data: jornada, error } = await supabaseAdmin
        .from('jornadas_transportista')
        .update({ estado_pago: 'rechazado' })
        .eq('id', id)
        .select('id, fecha_jornada')
        .single();

      if (error || !jornada) {
        await responderCallback(token, cb.id, 'Jornada no encontrada');
        return NextResponse.json({ ok: true });
      }

      await responderCallback(token, cb.id, 'Jornada rechazada');
      await editarMensajeTelegram(token, chatId, messageId, textoBase, '❌ JORNADA RECHAZADA');
    } else if (accion === 'validar_carnet' && id) {
      const { data: carnet, error } = await supabaseAdmin
        .from('carnets')
        .select('id, codigo_carnet, referido_por_codigo, comision_pendiente, estado_pago')
        .eq('id', id)
        .single();

      if (error || !carnet) {
        await responderCallback(token, cb.id, 'Identicard no encontrada');
        return NextResponse.json({ ok: true });
      }

      if (carnet.estado_pago !== 'validado') {
        const comision = Number(carnet.comision_pendiente ?? 0);
        if (carnet.referido_por_codigo && comision > 0) {
          const { data: padrino } = await supabaseAdmin
            .from('carnets')
            .select('id, saldo_comisiones')
            .eq('codigo_referido_propio', carnet.referido_por_codigo)
            .maybeSingle();

          if (padrino) {
            await supabaseAdmin
              .from('carnets')
              .update({ saldo_comisiones: Number(padrino.saldo_comisiones ?? 0) + comision })
              .eq('id', padrino.id);
          }
        }
      }

      await supabaseAdmin
        .from('carnets')
        .update({
          estado_pago: 'validado',
          estado_membresia: 'activo',
          comision_pendiente: 0,
          pases_pozo_restantes: 0,
        })
        .eq('id', id);

      await responderCallback(token, cb.id, `Identicard ${carnet.codigo_carnet} activada`);
      await editarMensajeTelegram(
        token,
        chatId,
        messageId,
        textoBase,
        '✅ IDENTICARD VALIDADA Y ACTIVA'
      );
    } else if (accion === 'rechazar_carnet' && id) {
      await supabaseAdmin
        .from('carnets')
        .update({
          estado_pago: 'rechazado',
          estado_membresia: 'suspendido',
          comision_pendiente: 0,
          pases_pozo_restantes: 0,
        })
        .eq('id', id);

      await responderCallback(token, cb.id, 'Identicard rechazada');
      await editarMensajeTelegram(token, chatId, messageId, textoBase, '❌ IDENTICARD RECHAZADA');
    } else if (accion === 'aprobar_negocio' && id) {
      const { data: biz, error } = await supabaseAdmin
        .from('businesses')
        .update({ status: 'active' })
        .eq('id', id)
        .select('id, name')
        .single();

      if (error || !biz) {
        await responderCallback(token, cb.id, 'Oficina / negocio no encontrado');
        return NextResponse.json({ ok: true });
      }

      try {
        await supabaseAdmin
          .from('business_benefits')
          .update({ is_active: true })
          .eq('business_id', biz.id);
      } catch {}

      try {
        await supabaseAdmin
          .from('benefits')
          .update({ is_active: true })
          .eq('business_id', biz.id);
      } catch {}

      try {
        await supabaseAdmin
          .from('aliados_territoriales')
          .update({ activo: true, verificado: true })
          .eq('business_id', biz.id);
      } catch {}

      await responderCallback(token, cb.id, `${biz.name} aprobado y visible`);
      await editarMensajeTelegram(
        token,
        chatId,
        messageId,
        textoBase,
        '✅ OFICINA / NEGOCIO APROBADO · VISIBLE EN DIRECTORIO'
      );
    } else if (accion === 'rechazar_negocio' && id) {
      await supabaseAdmin.from('businesses').update({ status: 'rejected' }).eq('id', id);

      try {
        await supabaseAdmin
          .from('aliados_territoriales')
          .update({ activo: false, verificado: false })
          .eq('business_id', id);
      } catch {}

      await responderCallback(token, cb.id, 'Oficina / negocio rechazado');
      await editarMensajeTelegram(
        token,
        chatId,
        messageId,
        textoBase,
        '❌ OFICINA / NEGOCIO RECHAZADO'
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}
