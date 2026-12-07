import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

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
        .select('id, ronda_id, numero_ticket')
        .eq('id', id)
        .single();

      if (aporte) {
        await supabaseAdmin
          .from('aportes_ronda')
          .update({ estado_pago: 'validado' })
          .eq('id', id);
        await supabaseAdmin.rpc('recalcular_ronda_validada', { p_ronda_id: aporte.ronda_id });
        await responderCallback(token, cb.id, `Ticket #${aporte.numero_ticket} validado`);
        await editarMensajeTelegram(token, chatId, messageId, textoBase, '✅ PAGO VALIDADO · TICKET ACTIVO');
      } else {
        await responderCallback(token, cb.id, 'Ticket no encontrado');
      }
    } else if (accion === 'rechazar_aporte' && id) {
      const { data: aporte } = await supabaseAdmin
        .from('aportes_ronda')
        .select('id, ronda_id, numero_ticket, carnet_id, origen_entrada, estado_pago')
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
        await responderCallback(token, cb.id, `Ticket #${aporte.numero_ticket} rechazado`);
        await editarMensajeTelegram(token, chatId, messageId, textoBase, '❌ PAGO RECHAZADO');
      }
    } else if (accion === 'validar_carnet' && id) {
      const { data: carnet } = await supabaseAdmin
        .from('carnets')
        .select('id, codigo_carnet, referido_por_codigo, monto_pagado, comision_pendiente, estado_pago')
        .eq('id', id)
        .single();

      if (carnet) {
        if (carnet.estado_pago !== 'validado') {
          const comision = Number(carnet.comision_pendiente ?? (Number(carnet.monto_pagado) >= 60 ? 20 : 0));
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

        await responderCallback(token, cb.id, `Pasaporte ${carnet.codigo_carnet} activado`);
        await editarMensajeTelegram(token, chatId, messageId, textoBase, '✅ PASAPORTE VALIDADO Y ACTIVO');
      }
    } else if (accion === 'rechazar_carnet' && id) {
      await supabaseAdmin
        .from('carnets')
        .update({
          estado_pago: 'rechazado',
          estado_membresia: 'suspendido',
          comision_pendiente: 0,
        })
        .eq('id', id);

      await responderCallback(token, cb.id, 'Pasaporte rechazado');
      await editarMensajeTelegram(token, chatId, messageId, textoBase, '❌ PASAPORTE RECHAZADO');
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}