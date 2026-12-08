import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

function fechaHoyLimaISO(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function normalizarTelefonoPeru(raw?: string | null): string {
  if (!raw) return '';
  const digitos = raw.replace(/\D/g, '');
  if (!digitos) return '';
  if (digitos.startsWith('51') && digitos.length >= 11) return digitos.slice(0, 11);
  if (digitos.length === 9) return `51${digitos}`;
  return digitos;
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

    if (accion === 'validar_aporte' && id) {
      const { data: aporte } = await supabaseAdmin
        .from('aportes_ronda')
        .select('id, ronda_id, numero_ticket, origen_entrada, participante_contacto, monto_pagado')
        .eq('id', id)
        .single();

      if (aporte) {
        await supabaseAdmin
          .from('aportes_ronda')
          .update({ estado_pago: 'validado' })
          .eq('id', id);
        await supabaseAdmin.rpc('recalcular_ronda_validada', { p_ronda_id: aporte.ronda_id });

        // Si es jornada de motorizado (S/ 3/día), habilita la jornada del día de hoy
        const telNorm = normalizarTelefonoPeru(aporte.participante_contacto);
        if (aporte.origen_entrada === 'aporte_motorizado_s3' && telNorm) {
          const { data: transp } = await supabaseAdmin
            .from('transportistas')
            .select('id')
            .eq('telefono_normalizado', telNorm)
            .limit(1)
            .maybeSingle();

          if (transp?.id) {
            await supabaseAdmin.from('jornadas_transportista').upsert(
              {
                transportista_id: transp.id,
                fecha_jornada: fechaHoyLimaISO(),
                monto_pagado: Number(aporte.monto_pagado ?? 3),
                estado_pago: 'validado',
                aporte_ronda_id: aporte.id,
              },
              { onConflict: 'transportista_id,fecha_jornada' }
            );
          }
        }

        await responderCallback(token, cb.id, `Ticket #${aporte.numero_ticket} validado`);
        await editarMensajeTelegram(
          token,
          chatId,
          messageId,
          textoBase,
          '✅ PAGO VALIDADO · TICKET ACTIVO'
        );
      } else {
        await responderCallback(token, cb.id, 'Ticket no encontrado');
      }
    } else if (accion === 'rechazar_aporte' && id) {
      const { data: aporte } = await supabaseAdmin
        .from('aportes_ronda')
        .select(
          'id, ronda_id, numero_ticket, carnet_id, origen_entrada, estado_pago, participante_contacto'
        )
        .eq('id', id)
        .single();

      if (aporte) {
        if (
          aporte.origen_entrada === 'pase_anual_30d' &&
          aporte.carnet_id &&
          aporte.estado_pago !== 'rechazado'
        ) {
          const { data: c } = await supabaseAdmin
            .from('carnets')
            .select('pases_pozo_restantes')
            .eq('id', aporte.carnet_id)
            .single();
          if (c) {
            await supabaseAdmin
              .from('carnets')
              .update({ pases_pozo_restantes: Number(c.pases_pozo_restantes ?? 0) + 1 })
              .eq('id', aporte.carnet_id);
          }
        }

        await supabaseAdmin
          .from('aportes_ronda')
          .update({ estado_pago: 'rechazado' })
          .eq('id', id);
        await supabaseAdmin.rpc('recalcular_ronda_validada', { p_ronda_id: aporte.ronda_id });

        const telNorm = normalizarTelefonoPeru(aporte.participante_contacto);
        if (aporte.origen_entrada === 'aporte_motorizado_s3' && telNorm) {
          const { data: transp } = await supabaseAdmin
            .from('transportistas')
            .select('id')
            .eq('telefono_normalizado', telNorm)
            .limit(1)
            .maybeSingle();

          if (transp?.id) {
            await supabaseAdmin
              .from('jornadas_transportista')
              .update({ estado_pago: 'rechazado' })
              .eq('transportista_id', transp.id)
              .eq('fecha_jornada', fechaHoyLimaISO());
          }
        }

        await responderCallback(token, cb.id, `Ticket #${aporte.numero_ticket} rechazado`);
        await editarMensajeTelegram(token, chatId, messageId, textoBase, '❌ PAGO RECHAZADO');
      }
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