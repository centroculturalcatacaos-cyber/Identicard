import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

async function enviarAlertaTelegramIdenticard(texto: string) {
  const token = process.env.IDENTICARD_TELEGRAM_BOT_TOKEN;
  const chatId = process.env.IDENTICARD_TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;

  await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text: texto,
      parse_mode: 'HTML',
    }),
  }).catch(() => {});
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { accion } = body;

    if (accion === 'crear_ronda') {
      const { data, error } = await supabaseAdmin
        .from('rondas_sorteo')
        .insert({
          codigo_ronda: String(body.codigo_ronda).trim().toUpperCase(),
          tipo_ronda: body.tipo_ronda === 'jueves_estelar' ? 'jueves_estelar' : 'pozo_diario',
          fecha_ronda: body.fecha_ronda || new Date().toISOString().slice(0, 10),
          pct_premios: Number(body.pct_premios ?? 45),
          pct_operacion: Number(body.pct_operacion ?? 35),
          pct_bmh: Number(body.pct_bmh ?? 20),
          estado: 'abierta',
        })
        .select()
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true, data });
    }

    if (accion === 'registrar_aporte') {
      const { data, error } = await supabaseAdmin.rpc('registrar_aporte_ronda', {
        p_ronda_id: body.ronda_id,
        p_carnet_id: body.carnet_id || null,
        p_gremio_id: body.gremio_id || null,
        p_participante_nombre: body.participante_nombre || null,
        p_participante_contacto: body.participante_contacto || null,
        p_origen_entrada: body.origen_entrada || 'aporte_diario_s2',
        p_monto_pagado:
          body.monto_pagado !== undefined && body.monto_pagado !== null && body.monto_pagado !== ''
            ? Number(body.monto_pagado)
            : null,
        p_referencia_pago: body.referencia_pago || null,
      });

      if (error) return NextResponse.json({ error: error.message }, { status: 400 });

      if (body.notificar_telegram) {
        const fila = Array.isArray(data) ? data[0] : data;
        await enviarAlertaTelegramIdenticard(
          `🎟️ <b>IDENTICARD · Nuevo Ticket Pozo 8:00 PM</b>\n` +
            `• Ticket: <b>#${fila?.numero_ticket ?? '?'}</b>\n` +
            `• Participante: <b>${body.participante_nombre || 'Participante'}</b> (${body.participante_contacto || 'sin dato'})\n` +
            `• Modalidad: ${body.origen_entrada || 'aporte_diario_s2'}\n` +
            `• Pago Plin/Dale (955537731) · Ref: <code>${body.referencia_pago || 'sin ref.'}</code>`
        );
      }

      return NextResponse.json({ ok: true, data });
    }

    if (accion === 'activar_carnet') {
      const monto = Number(body.monto_pagado ?? 60);

      const { data, error } = await supabaseAdmin.rpc('activar_carnet_anual', {
        p_codigo_carnet: String(body.codigo_carnet).trim().toUpperCase(),
        p_codigo_referido_propio: String(body.codigo_referido_propio).trim().toUpperCase(),
        p_nombre_completo: String(body.nombre_completo).trim(),
        p_dni: body.dni || null,
        p_telefono: body.telefono || null,
        p_email: body.email || null,
        p_gremio_id: body.gremio_id || null,
        p_placa_o_unidad: body.placa_o_unidad || null,
        p_referido_por_codigo: body.referido_por_codigo || null,
        p_monto_pagado: monto,
        p_dias_vigencia:
          body.dias_vigencia !== undefined && body.dias_vigencia !== null
            ? Number(body.dias_vigencia)
            : null,
        p_pases_pozo:
          body.pases_pozo !== undefined && body.pases_pozo !== null
            ? Number(body.pases_pozo)
            : null,
      });

      if (error) return NextResponse.json({ error: error.message }, { status: 400 });

      if (body.notificar_telegram) {
        const fila = Array.isArray(data) ? data[0] : data;
        await enviarAlertaTelegramIdenticard(
          `💳 <b>IDENTICARD · Pasaporte Activado</b>\n` +
            `• Socio: <b>${String(body.nombre_completo).trim()}</b> (${body.telefono || 'sin tel.'})\n` +
            `• Código: <code>${fila?.codigo_carnet || body.codigo_carnet}</code> | Embajador: <code>${fila?.codigo_referido_propio || body.codigo_referido_propio}</code>\n` +
            `• Referido por: <code>${body.referido_por_codigo || 'ninguno'}</code> | Comisión: <b>S/ ${Number(fila?.comision_generada ?? 0).toFixed(2)}</b>\n` +
            `• Monto: <b>S/ ${monto.toFixed(2)}</b> · Plin/Dale (955537731) · Ref: <code>${body.referencia_pago || 'sin ref.'}</code>`
        );
      }

      return NextResponse.json({ ok: true, data });
    }

    if (accion === 'cerrar_ronda') {
      const { data, error } = await supabaseAdmin.rpc('cerrar_y_calcular_ronda', {
        p_ronda_id: body.ronda_id,
        p_marcar_como: body.marcar_como || 'cerrada',
      });

      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true, data });
    }

    if (accion === 'marcar_ganador') {
      const { data, error } = await supabaseAdmin
        .from('aportes_ronda')
        .update({
          es_ganador: Boolean(body.es_ganador ?? true),
          premio_asignado: Number(body.premio_asignado ?? 0),
        })
        .eq('id', body.aporte_id)
        .select()
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true, data });
    }

    return NextResponse.json({ error: 'Acción no reconocida' }, { status: 400 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error interno del servidor';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}