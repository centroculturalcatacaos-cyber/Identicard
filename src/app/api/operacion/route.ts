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

function fechaHoyLima(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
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
      const logoUrlLimpio = biz.logo_url ? String(biz.logo_url).trim() : null;
      const photoUrlLimpio = biz.photo_url ? String(biz.photo_url).trim() : null;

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
          logo_url: logoUrlLimpio,
          photo_url: photoUrlLimpio,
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
          (businessCreado.logo_url ? `• Logo: ${businessCreado.logo_url}\n` : '') +
          (businessCreado.photo_url ? `• Foto: ${businessCreado.photo_url}\n` : '') +
          (benefitCreado ? `• Beneficio/Detalle: <i>${benefitCreado.title}</i>` : ''),
        botonesNegocio
      );

      return NextResponse.json({
        ok: true,
        data: { business: businessCreado, benefit: benefitCreado },
      });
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
        p_pases_pozo: 0,
        p_estado_pago: estadoInicial,
      });

      if (error) return NextResponse.json({ error: error.message }, { status: 400 });

      if (telNorm) {
        await supabaseAdmin
          .from('carnets')
          .update({ telefono_normalizado: telNorm, pases_pozo_restantes: 0 })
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

    if (accion === 'registrar_jornada_transporte') {
      const uni = body.transportista ?? {};
      const placaLimpia = String(uni.placa ?? '').trim().toUpperCase();
      const nombreMot = String(uni.nombre_completo ?? '').trim();
      const fechaJornada = String(body.fecha_jornada || fechaHoyLima());
      const monto = Number(body.monto_pagado ?? 3);
      const telNorm = normalizarTelefonoPeru(uni.telefono_normalizado || uni.whatsapp || null);
      const whatsappLimpio = String(uni.whatsapp || telNorm || '').trim() || null;
      const referidoPor =
        String(body.referido_por_codigo || uni.referido_por_codigo || '')
          .trim()
          .toUpperCase() || null;

      if (!placaLimpia || !nombreMot) {
        return NextResponse.json(
          { ok: false, error: 'Nombre del conductor y placa son obligatorios.' },
          { status: 400 }
        );
      }

      const { data: unidadExistente } = await supabaseAdmin
        .from('transportistas')
        .select('id, referido_por_codigo')
        .eq('placa', placaLimpia)
        .maybeSingle();

      const referidoFinal = unidadExistente?.referido_por_codigo || referidoPor;

      const { data: unidadGuardada, error: errUnidad } = await supabaseAdmin
        .from('transportistas')
        .upsert(
          {
            telefono_normalizado: telNorm || String(uni.whatsapp ?? '').trim(),
            whatsapp: whatsappLimpio,
            nombre_completo: nombreMot,
            tipo_vehiculo: String(uni.tipo_vehiculo || 'mototaxi').trim(),
            placa: placaLimpia,
            zona_operacion: String(uni.zona_operacion || 'Catacaos').trim(),
            referido_por_codigo: referidoFinal,
            activo: true,
          },
          { onConflict: 'placa' }
        )
        .select(
          'id, telefono_normalizado, whatsapp, nombre_completo, tipo_vehiculo, placa, zona_operacion, referido_por_codigo'
        )
        .single();

      if (errUnidad || !unidadGuardada) {
        return NextResponse.json(
          {
            ok: false,
            error: errUnidad?.message || 'No se pudo registrar la unidad de transporte.',
          },
          { status: 400 }
        );
      }

      const { data: jornadaGuardada, error: errJornada } = await supabaseAdmin
        .from('jornadas_transportista')
        .upsert(
          {
            transportista_id: unidadGuardada.id,
            fecha_jornada: fechaJornada,
            monto_pagado: monto,
            estado_pago: 'pendiente',
          },
          { onConflict: 'transportista_id,fecha_jornada' }
        )
        .select('id, fecha_jornada, monto_pagado, estado_pago')
        .single();

      if (errJornada) {
        return NextResponse.json(
          { ok: false, error: errJornada.message || 'No se pudo registrar la jornada.' },
          { status: 400 }
        );
      }

      if (body.notificar_telegram !== false) {
        const botonesJornada: BotonTelegram[] | undefined = jornadaGuardada?.id
          ? [
              {
                text: '✅ Validar Jornada',
                callback_data: `validar_jornada:${jornadaGuardada.id}`,
              },
              {
                text: '❌ Rechazar',
                callback_data: `rechazar_jornada:${jornadaGuardada.id}`,
              },
            ]
          : undefined;

        await enviarAlertaTelegramIdenticard(
          `🛵 <b>IDENTICARD · Jornada Transporte (${fechaJornada})</b>\n` +
            `• Conductor: <b>${unidadGuardada.nombre_completo}</b>\n` +
            `• Unidad/Placa: <code>${unidadGuardada.placa}</code> (${unidadGuardada.tipo_vehiculo})\n` +
            `• Zona: ${unidadGuardada.zona_operacion || 'No especificada'}\n` +
            `• WhatsApp: ${unidadGuardada.whatsapp || unidadGuardada.telefono_normalizado || 'Sin contacto'}\n` +
            `• Promotor Ref.: <code>${unidadGuardada.referido_por_codigo || 'ninguno'}</code>` +
            (unidadGuardada.referido_por_codigo
              ? ' (S/ 1.00 al validar · S/ 2.00 Identicard)'
              : '') +
            `\n• Aporte jornada: <b>S/ ${monto.toFixed(2)}</b> · Ref: <code>${body.referencia_pago || 'sin ref.'}</code> · Estado: <b>PENDIENTE</b>`,
          botonesJornada
        );
      }

      return NextResponse.json({
        ok: true,
        data: {
          transportista: unidadGuardada,
          jornada: jornadaGuardada ?? null,
          fecha_jornada: fechaJornada,
        },
      });
    }

    if (accion === 'notificar_jornada_transporte') {
      const uni = body.transportista ?? {};
      const fechaJornada = String(body.fecha_jornada || fechaHoyLima());
      const monto = Number(body.monto_pagado ?? 3);

      await enviarAlertaTelegramIdenticard(
        `🛵 <b>IDENTICARD · Jornada Transporte (${fechaJornada})</b>\n` +
          `• Conductor: <b>${uni.nombre_completo || 'Motorizado'}</b>\n` +
          `• Unidad/Placa: <code>${uni.placa || 'S/P'}</code> (${uni.tipo_vehiculo || 'unidad'})\n` +
          `• Zona: ${uni.zona_operacion || 'No especificada'}\n` +
          `• WhatsApp: ${uni.whatsapp || uni.telefono_normalizado || 'Sin contacto'}\n` +
          `• Aporte jornada: <b>S/ ${monto.toFixed(2)}</b> · Estado: <b>PENDIENTE</b>`
      );

      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: 'Acción no reconocida' }, { status: 400 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error interno del servidor';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}