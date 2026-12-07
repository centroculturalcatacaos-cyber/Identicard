export type TipoRonda = 'pozo_diario' | 'jueves_estelar';
export type EstadoRonda = 'abierta' | 'cerrada' | 'sorteada';
export type OrigenEntrada =
  | 'aporte_diario_s2'
  | 'aporte_motorizado_s3'
  | 'pase_anual_30d'
  | 'ticket_jueves';

export type TipoEscaneo =
  | 'unidad_mototaxi'
  | 'comercio_beneficio'
  | 'salud_confiaf'
  | 'verificacion_general';

export type CategoriaAliado =
  | 'hospedaje'
  | 'gastronomia'
  | 'comercio'
  | 'turismo'
  | 'taller_repuestos'
  | 'salud'
  | 'otro';

export interface Gremio {
  id: string;
  slug: string;
  nombre: string;
  aporte_diario: number;
  descripcion: string | null;
  activo: boolean;
  created_at: string;
}

export interface Carnet {
  id: string;
  codigo_carnet: string;
  codigo_referido_propio: string;
  referido_por_codigo: string | null;
  gremio_id: string | null;
  nombre_completo: string;
  dni: string | null;
  telefono: string | null;
  email: string | null;
  placa_o_unidad: string | null;
  estado_membresia: 'activo' | 'vencido' | 'suspendido';
  fecha_inicio_anual: string;
  fecha_vencimiento_anual: string;
  pases_pozo_restantes: number;
  saldo_comisiones: number;
  puente_confiaf_activo: boolean;
  created_at: string;
  gremios?: Pick<Gremio, 'id' | 'slug' | 'nombre' | 'aporte_diario'> | null;
}

export interface RondaSorteo {
  id: string;
  codigo_ronda: string;
  tipo_ronda: TipoRonda;
  fecha_ronda: string;
  hora_corte: string | null;
  hora_sorteo: string | null;
  fecha_cierre: string | null;
  pct_premios: number;
  pct_operacion: number;
  pct_bmh: number;
  estado: EstadoRonda;
  total_recaudado: number;
  bolsa_premios: number;
  aporte_operacion: number;
  aporte_bmh: number;
  created_at: string;
}

export interface AporteRonda {
  id: string;
  ronda_id: string;
  carnet_id: string | null;
  gremio_id: string | null;
  participante_nombre: string;
  participante_contacto: string;
  origen_entrada: OrigenEntrada;
  monto_pagado: number;
  numero_ticket: number;
  referencia_pago: string | null;
  beneficios_dia_activos: boolean;
  es_ganador: boolean;
  premio_asignado: number;
  created_at: string;
}

export interface AliadoTerritorial {
  id: string;
  carnet_dueno_id: string | null;
  slug: string;
  nombre_comercial: string;
  categoria: CategoriaAliado;
  territorio: string;
  direccion: string | null;
  telefono_whatsapp: string | null;
  beneficio_pasaporte: string;
  verificado: boolean;
  activo: boolean;
  created_at: string;
}