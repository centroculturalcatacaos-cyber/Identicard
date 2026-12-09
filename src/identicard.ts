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
  | 'agencia'
  | 'eventos'
  | 'artesano'
  | 'guia'
  | 'otro';

export type EstadoPagoJornada = 'pendiente' | 'validado' | 'rechazado';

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
  telefono_normalizado?: string | null;
  email: string | null;
  placa_o_unidad: string | null;
  estado_membresia: 'activo' | 'vencido' | 'suspendido';
  estado_pago?: string | null;
  fecha_inicio_anual: string;
  fecha_vencimiento_anual: string;
  saldo_comisiones: number;
  comision_pendiente?: number;
  puente_confiaf_activo: boolean;
  created_at: string;
  gremios?: Pick<Gremio, 'id' | 'slug' | 'nombre' | 'aporte_diario'> | null;
}

export interface Transportista {
  id: string;
  telefono_normalizado: string;
  whatsapp: string;
  nombre_completo: string;
  tipo_vehiculo: string;
  placa: string;
  zona_operacion: string;
  activo: boolean;
  created_at?: string;
}

export interface JornadaTransportista {
  id: string;
  transportista_id: string;
  fecha_jornada: string;
  monto_pagado: number;
  estado_pago: EstadoPagoJornada;
  created_at?: string;
}

export interface Negocio {
  id: string;
  owner_id?: string | null;
  phone_owner?: string | null;
  name: string;
  slug: string;
  category: string;
  description: string | null;
  address: string | null;
  whatsapp: string | null;
  status: 'pending' | 'active' | 'rejected' | string;
  created_at?: string;
}

export interface AliadoTerritorial {
  id: string;
  carnet_dueno_id: string | null;
  business_id?: string | null;
  slug?: string;
  nombre_comercial: string;
  categoria: CategoriaAliado | string;
  territorio: string;
  direccion: string | null;
  telefono_whatsapp?: string | null;
  beneficio_pasaporte: string;
  verificado: boolean;
  activo: boolean;
  created_at?: string;
}