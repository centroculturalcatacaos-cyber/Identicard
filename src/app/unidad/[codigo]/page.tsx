import Link from 'next/link';
import { supabaseAdmin } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export default async function UnidadPage({
  params,
}: {
  params: Promise<{ codigo: string }>;
}) {
  const { codigo } = await params;
  const limpio = decodeURIComponent(codigo).trim().toUpperCase();

  const { data: carnet } = await supabaseAdmin
    .from('carnets')
    .select(`
      codigo_carnet,
      nombre_completo,
      placa_o_unidad,
      estado_membresia,
      fecha_vencimiento_anual,
      puente_confiaf_activo,
      gremios ( nombre, slug )
    `)
    .eq('codigo_carnet', limpio)
    .maybeSingle();

  if (!carnet) {
    return (
      <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl border border-slate-800 bg-slate-900 p-6 text-center space-y-4">
          <h1 className="text-xl font-bold text-rose-400">Código no registrado</h1>
          <p className="text-sm text-slate-300">
            No encontramos un registro activo para <strong>{limpio}</strong>.
          </p>
          <Link
            href="/directorio"
            className="inline-block rounded-xl bg-slate-800 px-4 py-2 text-sm font-semibold"
          >
            Ver Circuito Territorial
          </Link>
        </div>
      </main>
    );
  }

  const activo = carnet.estado_membresia === 'activo';
  const gremioNombre = Array.isArray(carnet.gremios)
    ? carnet.gremios[0]?.nombre
    : (carnet.gremios as { nombre?: string } | null)?.nombre;

  return (
    <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
      <div className="max-w-md w-full rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-xl space-y-5">
        <div className="flex items-center justify-between">
          <span className="text-xs uppercase tracking-wider text-slate-400">
            Identicard.me · Confianza QR
          </span>
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold ${
              activo
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
            }`}
          >
            {activo ? 'REGISTRADO Y ACTIVO' : carnet.estado_membresia.toUpperCase()}
          </span>
        </div>

        <div>
          <h1 className="text-2xl font-bold">{carnet.nombre_completo}</h1>
          <p className="text-sm text-slate-400 mt-1">
            {gremioNombre ?? 'Socio Identicard.me'}
            {carnet.placa_o_unidad ? ` · Unidad: ${carnet.placa_o_unidad}` : ''}
          </p>
        </div>

        <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-400">Código</span>
            <span className="font-mono text-slate-200">{carnet.codigo_carnet}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Vigencia</span>
            <span className="text-slate-200">{carnet.fecha_vencimiento_anual}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Puente Confiaf</span>
            <span className="text-emerald-400 font-medium">
              {carnet.puente_confiaf_activo ? 'Activo' : 'No activo'}
            </span>
          </div>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          Esta Identicard figura registrada en Identicard.me para validar beneficios y confianza en
          comercios, agencias y servicios del circuito.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <Link
            href="/directorio"
            className="text-center rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold py-2.5 text-sm transition"
          >
            Lugares y Beneficios
          </Link>
          <Link
            href="/cuenta"
            className="text-center rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold py-2.5 text-sm transition"
          >
            Mi Identicard
          </Link>
        </div>
      </div>
    </main>
  );
}