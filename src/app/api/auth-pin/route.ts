import { NextRequest, NextResponse } from 'next/server';
import { createHash } from 'crypto';
import { supabaseAdmin } from '@/lib/supabase/admin';

function normalizarTelefono(raw?: string | null): string {
  if (!raw) return '';
  const digitos = raw.replace(/\D/g, '');
  if (!digitos) return '';
  if (digitos.startsWith('51') && digitos.length >= 11) return digitos.slice(0, 11);
  if (digitos.length === 9) return `51${digitos}`;
  return digitos;
}

function hashPin(telefono: string, pin: string): string {
  const salt = process.env.IDENTICARD_PIN_SALT?.trim() || 'identicard-pe-2026';
  return createHash('sha256').update(`${salt}:${telefono}:${pin}`).digest('hex');
}

function fechaHoyLima(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

async function cargarResumenCuenta(telefonoNorm: string, nombreCuenta?: string | null) {
  const hoy = fechaHoyLima();

  const { data: cuenta } = await supabaseAdmin
    .from('cuentas_acceso')
    .select('nombre_completo')
    .eq('telefono_normalizado', telefonoNorm)
    .maybeSingle();

  const { data: carnets } = await supabaseAdmin
    .from('carnets')
    .select('*')
    .eq('telefono_normalizado', telefonoNorm)
    .order('created_at', { ascending: false });

  const carnetPrincipal = carnets?.[0] ?? null;

  let totalReferidos = 0;
  if (carnetPrincipal?.codigo_referido_propio) {
    const { count } = await supabaseAdmin
      .from('carnets')
      .select('id', { count: 'exact', head: true })
      .eq('referido_por_codigo', carnetPrincipal.codigo_referido_propio);
    totalReferidos = count ?? 0;
  }

  const { data: transportistas } = await supabaseAdmin
    .from('transportistas')
    .select('*')
    .eq('telefono_normalizado', telefonoNorm)
    .order('created_at', { ascending: false });

  const idsTransportistas = (transportistas ?? []).map((t) => t.id);
  let jornadasHoy: Record<string, unknown>[] = [];
  if (idsTransportistas.length > 0) {
    const { data: jData } = await supabaseAdmin
      .from('jornadas_transportista')
      .select('*')
      .in('transportista_id', idsTransportistas)
      .eq('fecha_jornada', hoy);
    jornadasHoy = jData ?? [];
  }

  const { data: negocios } = await supabaseAdmin
    .from('businesses')
    .select('*')
    .eq('phone_owner', telefonoNorm)
    .order('created_at', { ascending: false });

  return {
    telefono: telefonoNorm,
    nombre: nombreCuenta || cuenta?.nombre_completo || carnetPrincipal?.nombre_completo || null,
    carnet: carnetPrincipal,
    totalReferidos,
    transportistas: transportistas ?? [],
    jornadasHoy,
    negocios: negocios ?? [],
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const accion = String(body.accion || 'login');
    const telefonoNorm = normalizarTelefono(body.telefono);
    const pin = String(body.pin || '').trim();
    const nombreLimpio = body.nombre_completo ? String(body.nombre_completo).trim() : null;

    if (!telefonoNorm || telefonoNorm.length < 9) {
      return NextResponse.json(
        { ok: false, error: 'Ingresa un número de celular válido.' },
        { status: 400 }
      );
    }

    if (accion === 'consultar_sesion') {
      const resumen = await cargarResumenCuenta(telefonoNorm);
      return NextResponse.json({ ok: true, data: resumen });
    }

    if (!/^\d{4}$/.test(pin)) {
      return NextResponse.json(
        { ok: false, error: 'El PIN personal debe tener exactamente 4 dígitos numéricos.' },
        { status: 400 }
      );
    }

    const pinDigest = hashPin(telefonoNorm, pin);

    const { data: cuentaExistente } = await supabaseAdmin
      .from('cuentas_acceso')
      .select('*')
      .eq('telefono_normalizado', telefonoNorm)
      .maybeSingle();

    if (accion === 'registro_comunidad') {
      if (cuentaExistente) {
        return NextResponse.json(
          {
            ok: false,
            error:
              'Este número de celular ya está registrado en Mi Comunidad. Cambia a "Ya tengo cuenta" e ingresa con tu PIN.',
          },
          { status: 409 }
        );
      }

      if (!nombreLimpio) {
        return NextResponse.json(
          { ok: false, error: 'Ingresa tu nombre para crear tu acceso gratuito en Mi Comunidad.' },
          { status: 400 }
        );
      }

      const { error: errInsert } = await supabaseAdmin.from('cuentas_acceso').insert({
        telefono_normalizado: telefonoNorm,
        pin_hash: pinDigest,
        nombre_completo: nombreLimpio,
      });

      if (errInsert) {
        return NextResponse.json(
          { ok: false, error: errInsert.message || 'No se pudo crear tu cuenta.' },
          { status: 400 }
        );
      }
    } else if (!cuentaExistente) {
      const { error: errInsert } = await supabaseAdmin.from('cuentas_acceso').insert({
        telefono_normalizado: telefonoNorm,
        pin_hash: pinDigest,
        nombre_completo: nombreLimpio,
      });

      if (errInsert) {
        return NextResponse.json(
          { ok: false, error: errInsert.message || 'No se pudo crear la cuenta con PIN.' },
          { status: 400 }
        );
      }
    } else if (accion !== 'registrar_pin') {
      if (cuentaExistente.pin_hash !== pinDigest) {
        return NextResponse.json(
          { ok: false, error: 'PIN incorrecto para este número de celular.' },
          { status: 401 }
        );
      }
    } else {
      await supabaseAdmin
        .from('cuentas_acceso')
        .update({
          pin_hash: pinDigest,
          nombre_completo: nombreLimpio || cuentaExistente.nombre_completo,
          updated_at: new Date().toISOString(),
        })
        .eq('telefono_normalizado', telefonoNorm);
    }

    if (body.codigo_carnet) {
      await supabaseAdmin
        .from('carnets')
        .update({ telefono_normalizado: telefonoNorm })
        .eq('codigo_carnet', String(body.codigo_carnet).trim().toUpperCase());
    }

    const resumen = await cargarResumenCuenta(
      telefonoNorm,
      nombreLimpio || cuentaExistente?.nombre_completo || null
    );
    return NextResponse.json({ ok: true, data: resumen });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error de autenticación.';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}