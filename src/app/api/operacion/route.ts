import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

type BotonTelegram = {
  text: string;
  callback_data: string;
};

function normalizarTelefonoPeru(raw?: string | null): string {
  if (!raw) return '';
  const digitos = raw.replace(/\D/g, '');
  if (!digitos) return '';
  if (digitos.startsWith('51') && digitos.length >= 11) return digitos.slice(0, 11);
  if (digitos.length === 9) return `51${digitos}`;
  return digitos;
}

async function enviarAlertaTelegramIdenticard(
  texto: string,
  botones?: BotonTelegram[]
) {
  const token = process.env.IDENTICARD_TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.IDENTICARD_TELEGRAM_CHAT_ID?.trim();
  if (!token || !chatId) return;

  const payload: Record<string, unknown> = {
    chat_id: chatId,
    text: texto,
    parse_mode: 'HTML',
  };

  if (botones && botones.length > 0) {
    payload.reply_markup = {
      inline_keyboard: [botones],
    };
  }

  await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }).catch(() => {});
}

async function resolverOwnerIdValido(candidatoId?: string | null): Promise<string | null> {
  if (candidatoId) {
    const { data: perfilDirecto } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .eq('id', candidatoId)
      .maybeSingle();

    if (perfilDirecto?.id) {
      return String(perfilDirecto.id);
    }
  }

  const { data: perfilFallback } = await supabaseAdmin
    .from('profiles')
    .select('id')
    .limit(1)
    .maybeSingle();

  return perfilFallback?.id ? String(perfilFallback.id) : null;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { accion } = body;

    if (accion === 'guardar_oficina_rol') {
      const biz = body.business ?? {};
      const name = String(biz.name ?? '').trim();
      const category = String(biz.category ?? 'comercio').trim();
      const slugBase = String(biz.slug ?? '')
        .trim()
        .toLowerCase();

      if (!name) {
        return NextResponse.json(
          { ok: false, error: 'El nombre del negocio o unidad es obligatorio.' },
          { status: 400 }
        );
      }

      const ownerId = await resolverOwnerIdValido(biz.owner_id || null);
      if (!ownerId) {
        return NextResponse.json(
          {
            ok: false,
            error:
              'No existe ningún registro en la tabla profiles para asignar owner_id. Crea al menos un usuario/perfil primero.',
          },
          { status: 400 }
        );
      }

      const slugFinal =
        slugBase ||
        `${name
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '')
          .slice(0, 45)}-${Math.random().toString(36).slice(2, 6)}`;

      const phoneOwnerNorm = normalizarTelefonoPeru(biz.phone_owner || biz.whatsapp || null);

      const { data: businessCreado, error: errBiz } = await supabaseAdmin
        .from('businesses')
        .insert({
          owner_id: ownerId,
          phone_owner: phoneOwnerNorm || null,
          name,
          slug: slugFinal,
          category,
          description: biz.description ? String(biz.description).trim() : null,
          address: biz.address ? String(biz.address).trim() : null,
          whatsapp: biz.whatsapp ? String(biz.whatsapp).trim() : null,
          status: biz.status || 'pending',
        })
        .select()
        .single();

      if (errBiz || !businessCreado) {
        return NextResponse.json(
          { ok: false, error: errBiz?.message || 'No se pudo registrar en businesses.' },
          { status: 400 }
        );
      }

      let benefitCreado = null;
      const benefit = body.benefit;
      if (benefit && String(benefit.title ?? '').trim()) {
        const { data: benData } = await supabaseAdmin
          .from('business_benefits')
          .insert({
            business_id: businessCreado.id,
            title: String(benefit.title).trim(),
            description: benefit.description ? String(benefit.description).trim() : null,
            terms: benefit.terms ? String(benefit.terms).trim() : null,
            is_active: benefit.is_active === true,
          })
          .select()
          .single();

        benefitCreado = benData ?? null;
      }

      const territorioTexto = String(biz.district || biz.address || 'Catacaos').trim();

      const categoriaMapeada =
        category === 'agencia' || category === 'guia' || category === 'eventos'
          ? 'turismo'
          : category === 'artesano'
            ? 'comercio'
            : category;

      try {
        await supabaseAdmin.from('aliados_territoriales').insert({
          nombre_comercial: businessCreado.name,
          categoria: categoriaMapeada,
          territorio: territorioTexto || 'Catacaos',
          direccion: businessCreado.address || territorioTexto || null,
          beneficio_pasaporte:
            benefitCreado?.title ||
            businessCreado.description ||
            'Beneficio y contacto directo disponible para socios y turistas',
          activo: false,
          verificado: false,
          business_id: businessCreado.id,
        });
      } catch {
        // Si aliados_territoriales no aplica o falla, businesses ya quedó guardado
      }

      const botonesNegocio: BotonTelegram[] = [
        {
          text: '✅ Aprobar y Publicar',
          callback_data: `aprobar_negocio:${businessCreado.id}`,
        },
        {
          text: '❌ Rechazar',
          callback_data: `rechazar_negocio:${businessCreado.id}`,
        },
      ];

      await enviarAlertaTelegramIdenticard(
        `🏪 <b>IDENTICARD · Nueva Oficina / Comercio (${String(businessCreado.status).toUpperCase()})</b>\n` +
          `• Nombre: <b>${businessCreado.name}</b>\n` +
          `• Rubro/Oficina: <code>${businessCreado.category}</code> (${body.tipo_oficina || businessCreado.category})\n` +
          `• Zona: ${businessCreado.address || 'No especificada'}\n` +
          `• WhatsApp: ${businessCreado.whatsapp || 'Sin contacto'}\n` +
          (benefitCreado ? `• Beneficio/Detalle: <i>${benefitCreado.title}</i>` : ''),
        botonesNegocio
      );

      return NextResponse.json({
        ok: true,
        data: { business: businessCreado, benefit: benefitCreado },
      });
    }

    if (accion === 'crear_ronda') {
      const { data, error } = await supabaseAdmin
        .from('rondas_sorteo')
        .insert({
          codigo_ronda: String(body.codigo_ronda).trim().toUpperCase(),
          tipo_ronda: body.tipo_ronda === 'jueves_estelar' ? 'jueves_estelar' : 'pozo_diario',
          fecha_ronda: body.fecha_ronda || new Date().toISOString().slice(0, 10),
          pct_premios: Number(body.pct_premios ?? 70),
          pct_operacion: Number(body.pct_operacion ?? 20),
          pct_bmh: Number(body.pct_bmh ?? 10),
          estado: 'abierta',
        })
        .select()
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true, data });
    }

    if (accion === 'registrar_aporte') {
      const requiereValidacion = Boolean(body.requiere_validacion);
      const estadoInicial = requiereValidacion ? 'pendiente' : 'validado';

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
        p_estado_pago: estadoInicial,
      });

      if (error) return NextResponse.json({ error: error.message }, { status: 400 });

      const fila = Array.isArray(data) ? data[0] : data;

      if (body.notificar_telegram) {
        const botones: BotonTelegram[] | undefined = fila?.id
          ? [
              { text: '✅ Aceptar Pago', callback_data: `validar_aporte:${fila.id}` },
              { text: '❌ Rechazar', callback_data: `rechazar_aporte:${fila.id}` },
            ]
          : undefined;

        await enviarAlertaTelegramIdenticard(
          `🎟️ <b>IDENTICARD · Ticket Pozo 8:00 PM (${estadoInicial.toUpperCase()})</b>\n` +
            `• Ticket: <b>#${fila?.numero_ticket ?? '?'}</b>\n` +
            `• Participante: <b>${body.participante_nombre || 'Participante'}</b> (${body.participante_contacto || 'sin dato'})\n` +
            `• Modalidad: ${body.origen_entrada || 'aporte_diario_s2'}\n` +
            `• Pago Plin/Dale (955537731) · Ref: <code>${body.referencia_pago || 'sin ref.'}</code>`,
          botones
        );
      }

      return NextResponse.json({ ok: true, data });
    }

    if (accion === 'validar_aporte') {
      const { data: aporte, error: errFetch } = await supabaseAdmin
        .from('aportes_ronda')
        .select('id, ronda_id')
        .eq('id', body.aporte_id)
        .single();

      if (errFetch || !aporte) {
        return NextResponse.json({ error: 'Ticket no encontrado' }, { status: 404 });
      }

      const { data, error } = await supabaseAdmin
        .from('aportes_ronda')
        .update({ estado_pago: 'validado' })
        .eq('id', body.aporte_id)
        .select()
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 400 });

      await supabaseAdmin.rpc('recalcular_ronda_validada', { p_ronda_id: aporte.ronda_id });
      return NextResponse.json({ ok: true, data });
    }

    if (accion === 'rechazar_aporte') {
      const { data: aporte, error: errFetch } = await supabaseAdmin
        .from('aportes_ronda')
        .select('id, ronda_id, carnet_id, origen_entrada, estado_pago')
        .eq('id', body.aporte_id)
        .single();

      if (errFetch || !aporte) {
        return NextResponse.json({ error: 'Ticket no encontrado' }, { status: 404 });
      }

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

      const { data, error } = await supabaseAdmin
        .from('aportes_ronda')
        .update({ estado_pago: 'rechazado' })
        .eq('id', body.aporte_id)
        .select()
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 400 });

      await supabaseAdmin.rpc('recalcular_ronda_validada', { p_ronda_id: aporte.ronda_id });
      return NextResponse.json({ ok: true, data });
    }

    if (accion === 'activar_carnet') {
      const monto = Number(body.monto_pagado ?? 60);
      const requiereValidacion = Boolean(body.requiere_validacion);
      const estadoInicial = requiereValidacion ? 'pendiente' : 'validado';
      const codigoCarnetNorm = String(body.codigo_carnet).trim().toUpperCase();
      const telNorm = normalizarTelefonoPeru(body.telefono || null);

      const { data, error } = await supabaseAdmin.rpc('activar_carnet_anual', {
        p_codigo_carnet: codigoCarnetNorm,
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
        p_estado_pago: estadoInicial,
      });

      if (error) return NextResponse.json({ error: error.message }, { status: 400 });

      if (telNorm) {
        await supabaseAdmin
          .from('carnets')
          .update({ telefono_normalizado: telNorm })
          .eq('codigo_carnet', codigoCarnetNorm);
      }

      const fila = Array.isArray(data) ? data[0] : data;

      if (body.notificar_telegram) {
        const botones: BotonTelegram[] | undefined = fila?.id
          ? [
              { text: '✅ Aceptar Identicard', callback_data: `validar_carnet:${fila.id}` },
              { text: '❌ Rechazar', callback_data: `rechazar_carnet:${fila.id}` },
            ]
          : undefined;

        await enviarAlertaTelegramIdenticard(
          `💳 <b>IDENTICARD · Solicitud (${estadoInicial.toUpperCase()})</b>\n` +
            `• Titular: <b>${String(body.nombre_completo).trim()}</b> (${body.telefono || 'sin tel.'})\n` +
            `• Código: <code>${fila?.codigo_carnet || codigoCarnetNorm}</code> | Embajador: <code>${fila?.codigo_referido_propio || body.codigo_referido_propio}</code>\n` +
            `• Referido por: <code>${body.referido_por_codigo || 'ninguno'}</code> | Comisión: <b>S/ ${Number(fila?.comision_generada ?? 0).toFixed(2)}</b>\n` +
            `• Monto: <b>S/ ${monto.toFixed(2)}</b> · Plin/Dale (955537731) · Ref: <code>${body.referencia_pago || 'sin ref.'}</code>`,
          botones
        );
      }

      return NextResponse.json({ ok: true, data });
    }

    if (accion === 'cerrar_ronda') {
      await supabaseAdmin.rpc('recalcular_ronda_validada', { p_ronda_id: body.ronda_id });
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