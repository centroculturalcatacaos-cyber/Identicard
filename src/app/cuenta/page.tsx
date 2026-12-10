'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import {
  ShieldCheck,
  Users,
  Store,
  QrCode,
  CarFront,
  Lock,
  CheckCircle2,
  Share2,
  ScanLine,
  Gift,
  Building2,
  Briefcase,
  PartyPopper,
  KeyRound,
  LogOut,
  Clock,
  RefreshCw,
  UserPlus,
} from 'lucide-react';
import { supabasePublic } from '@/lib/supabase/public';
import type { Carnet } from '@/lib/types/identicard';

type GremioInfo = {
  id: string;
  slug: string;
  nombre: string;
  aporte_diario: number;
};

type CarnetConGremio = Carnet & {
  gremios?: GremioInfo | null;
  estado_pago?: string | null;
};

type TransportistaItem = {
  id: string;
  telefono_normalizado: string;
  whatsapp: string;
  nombre_completo: string;
  tipo_vehiculo: string;
  placa: string;
  zona_operacion: string;
  activo: boolean;
};

type JornadaHoyItem = {
  id: string;
  transportista_id: string;
  fecha_jornada: string;
  monto_pagado: number;
  estado_pago: 'pendiente' | 'validado' | 'rechazado';
};

type NegocioItem = {
  id: string;
  name: string;
  category: string;
  address: string | null;
  whatsapp: string | null;
  description: string | null;
  logo_url?: string | null;
  photo_url?: string | null;
  status: string;
};

type PestanaCuenta = 'tarjeta' | 'transporte' | 'oficinas';
type OficinaRolId = 'negocio' | 'agencia' | 'productora' | 'artesano' | 'guia';

type ConfigOficina = {
  id: OficinaRolId;
  categoriaDb: string;
  tituloOficina: string;
  nombreCorto: string;
  badge: string;
  descripcion: string;
  reglaComercial: string;
  herramientasOficina: string[];
  labelNombre: string;
  placeholderNombre: string;
  labelZona: string;
  placeholderZona: string;
  labelDetalle: string;
  placeholderDetalle: string;
  icono: typeof Store;
  colorTexto: string;
  colorBadge: string;
  enlaceAuxiliar?: { label: string; href: string };
};

const STORAGE_TEL_KEY = 'identicard_sesion_tel';
const STORAGE_PIN_KEY = 'identicard_sesion_pin';

function fechaHoyLima(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function normalizarTelefono(raw: string): string {
  const digitos = raw.replace(/\D/g, '');
  if (!digitos) return '';
  if (digitos.startsWith('51') && digitos.length >= 11) return digitos.slice(0, 11);
  if (digitos.length === 9) return `51${digitos}`;
  return digitos;
}

function generarSlug(texto: string): string {
  const base = texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const sufijo = Math.random().toString(36).slice(2, 6);
  return `${base || 'unidad'}-${sufijo}`;
}

const OFICINAS_ROL: ConfigOficina[] = [
  {
    id: 'negocio',
    categoriaDb: 'comercio',
    tituloOficina: 'Oficina de Negocio / Comercio / Hotel / Farmacia',
    nombreCorto: 'Negocio y Beneficios',
    badge: 'GRATIS POR BENEFICIO · VALIDACIÓN',
    descripcion:
      'Registra tu comercio con un beneficio para socios y turistas. Queda en validación y se publica al aprobarse.',
    reglaComercial: 'Ingreso gratis por beneficio · Moderación anti-fraude',
    herramientasOficina: [
      'Beneficio para socios y turistas con QR',
      'Validación previa antes de salir al público',
      'Presencia en el directorio del circuito',
    ],
    labelNombre: 'Nombre comercial, hotel, farmacia o local',
    placeholderNombre: 'Ej. Picantería El Cántaro / Hotel Sol / Botica Central',
    labelZona: 'Sector / Zona / Dirección',
    placeholderZona: 'Ej. Plaza de Armas / Calle Comercio',
    labelDetalle: 'Beneficio que ofreces a socios y turistas',
    placeholderDetalle: 'Ej. 10% dscto o cortesía con QR',
    icono: Store,
    colorTexto: 'text-amber-400',
    colorBadge: 'bg-amber-500/20 text-amber-300',
    enlaceAuxiliar: { label: 'Ver Directorio', href: '/directorio' },
  },
  {
    id: 'agencia',
    categoriaDb: 'agencia',
    tituloOficina: 'Oficina de Agencia de Viajes',
    nombreCorto: 'Agencia de Viajes',
    badge: 'GRATIS · % POR VENTA',
    descripcion:
      'Administra tus rutas y reservas. Sujeta a validación inicial para asegurar agencias reales.',
    reglaComercial: 'Registro gratis · Aporte porcentual por ventas desde Identicard',
    herramientasOficina: [
      'Registro sin costo inicial',
      'Seguimiento de ventas generadas desde la plataforma',
      'Articulación con transporte, guías y negocios locales',
    ],
    labelNombre: 'Nombre de la agencia de viajes',
    placeholderNombre: 'Ej. Ruta Norte Travel / Experiencias del Valle',
    labelZona: 'Sede / Ciudad / Cobertura',
    placeholderZona: 'Ej. Piura / Catacaos / Trujillo',
    labelDetalle: 'Paquetes, tours o ventas que articulas',
    placeholderDetalle: 'Ej. Circuitos culturales, traslados, paquetes turísticos',
    icono: Briefcase,
    colorTexto: 'text-purple-400',
    colorBadge: 'bg-purple-500/20 text-purple-300',
    enlaceAuxiliar: { label: 'Explorar Circuitos', href: '/directorio' },
  },
  {
    id: 'productora',
    categoriaDb: 'eventos',
    tituloOficina: 'Oficina de Productora de Eventos, Espectáculos y Fiestas',
    nombreCorto: 'Productora de Eventos y Fiestas',
    badge: 'ENTRADAS + QR',
    descripcion:
      'Registra tu productora o evento y coordina el acceso de socios y compradores.',
    reglaComercial: 'Registro gratis · Emisión/control de entradas y validación QR',
    herramientasOficina: [
      'Control de entradas para eventos, espectáculos y fiestas',
      'Validación de socios y compradores con QR',
      'Visibilidad en el circuito de eventos',
    ],
    labelNombre: 'Nombre de la productora, promotora o evento/fiesta',
    placeholderNombre: 'Ej. Producciones Norte / Fiesta & Show en Vivo',
    labelZona: 'Local, recinto o sede del evento',
    placeholderZona: 'Ej. Campo ferial / Local de eventos / Plaza',
    labelDetalle: 'Tipo de evento/espectáculo y beneficio/entrada',
    placeholderDetalle: 'Ej. Concierto o fiesta · Cortesía o descuento para Identicard',
    icono: PartyPopper,
    colorTexto: 'text-rose-400',
    colorBadge: 'bg-rose-500/20 text-rose-300',
    enlaceAuxiliar: { label: 'Ver Directorio', href: '/directorio' },
  },
  {
    id: 'artesano',
    categoriaDb: 'artesano',
    tituloOficina: 'Oficina de Artesano / Creador / Productor',
    nombreCorto: 'Artesanos',
    badge: 'CONTACTO DIRECTO',
    descripcion:
      'Muestra tus piezas o productos locales y recibe contacto directo de visitantes y socios.',
    reglaComercial: 'Ingreso gratis · Validación previa para evitar registros falsos',
    herramientasOficina: [
      'Registro ágil para talleres y creadores',
      'Contacto directo por WhatsApp para pedidos o visitas',
      'Visibilidad de origen local',
    ],
    labelNombre: 'Nombre del artesano, taller o productor',
    placeholderNombre: 'Ej. Taller de Cerámica / Paja Toquilla',
    labelZona: 'Taller o localidad',
    placeholderZona: 'Ej. Simbilá / Narihualá / Catacaos',
    labelDetalle: 'Creaciones o productos y cómo te contactan',
    placeholderDetalle: 'Ej. Piezas artesanales, pedidos por WhatsApp',
    icono: Gift,
    colorTexto: 'text-orange-400',
    colorBadge: 'bg-orange-500/20 text-orange-300',
    enlaceAuxiliar: { label: 'Ver Directorio', href: '/directorio' },
  },
  {
    id: 'guia',
    categoriaDb: 'guia',
    tituloOficina: 'Oficina de Guía / Anfitrión Local',
    nombreCorto: 'Guías Locales',
    badge: 'RECORRIDOS Y CONTACTO',
    descripcion:
      'Coordina recorridos y conecta con visitantes y paradas confiables del destino.',
    reglaComercial: 'Ingreso gratis · Validación previa para confianza del viajero',
    herramientasOficina: [
      'Alta ágil como guía o anfitrión local',
      'Contacto directo para tours y recorridos',
      'Conexión con negocios y rutas del circuito',
    ],
    labelNombre: 'Nombre del guía o anfitrión local',
    placeholderNombre: 'Ej. Luis Mendoza · Guía y Anfitrión',
    labelZona: 'Rutas o zonas que guías',
    placeholderZona: 'Ej. Centro histórico, ruta gastronómica',
    labelDetalle: 'Especialidad de recorrido y disponibilidad',
    placeholderDetalle: 'Ej. Recorridos culturales, historia local',
    icono: Users,
    colorTexto: 'text-teal-400',
    colorBadge: 'bg-teal-500/20 text-teal-300',
    enlaceAuxiliar: { label: 'Ver Directorio', href: '/directorio' },
  },
];

const RUBROS_NEGOCIO = [
  { value: 'restaurante', label: 'Restaurante / Picantería / Café' },
  { value: 'hotel', label: 'Hotel / Hospedaje / Resort' },
  { value: 'farmacia', label: 'Farmacia / Botica / Salud' },
  { value: 'tienda', label: 'Tienda / Minimarket / Comercio' },
];

export default function CuentaIdenticardPage() {
  const [pestanaActiva, setPestanaActiva] = useState<PestanaCuenta>('tarjeta');

  // Acceso Mi Comunidad (Registro gratuito o Ingreso con PIN)
  const [modoAcceso, setModoAcceso] = useState<'registro' | 'login'>('registro');
  const [nombreRegistroInput, setNombreRegistroInput] = useState('');
  const [telefonoInput, setTelefonoInput] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [sesionActiva, setSesionActiva] = useState(false);
  const [telefonoVerificado, setTelefonoVerificado] = useState('');
  const [nombreUsuario, setNombreUsuario] = useState<string | null>(null);

  // Datos consolidados de la cuenta
  const [carnet, setCarnet] = useState<CarnetConGremio | null>(null);
  const [totalReferidos, setTotalReferidos] = useState(0);
  const [transportistas, setTransportistas] = useState<TransportistaItem[]>([]);
  const [jornadasHoy, setJornadasHoy] = useState<JornadaHoyItem[]>([]);
  const [negocios, setNegocios] = useState<NegocioItem[]>([]);

  const [cargando, setCargando] = useState(true);
  const [renovandoJornadaId, setRenovandoJornadaId] = useState<string | null>(null);
  const [mostrarQR, setMostrarQR] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [avisoOk, setAvisoOk] = useState<string | null>(null);

  // Formulario de oficinas/negocios
  const oficinaRef = useRef<HTMLDivElement | null>(null);
  const [oficinaActiva, setOficinaActiva] = useState<OficinaRolId>('negocio');
  const [rubroNegocio, setRubroNegocio] = useState('restaurante');
  const [nombreOficina, setNombreOficina] = useState('');
  const [zonaOficina, setZonaOficina] = useState('');
  const [contactoOficina, setContactoOficina] = useState('');
  const [detalleOficina, setDetalleOficina] = useState('');
  const [logoOficina, setLogoOficina] = useState('');
  const [photoOficina, setPhotoOficina] = useState('');
  const [subiendoMedia, setSubiendoMedia] = useState(false);
  const [guardandoOficina, setGuardandoOficina] = useState(false);

  function cambiarPestana(nuevaPestana: PestanaCuenta) {
    setPestanaActiva(nuevaPestana);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', nuevaPestana);
      window.history.replaceState({}, '', url.toString());
    }
  }

  function aplicarResumen(data: {
    telefono: string;
    nombre?: string | null;
    carnet: CarnetConGremio | null;
    totalReferidos: number;
    transportistas: TransportistaItem[];
    jornadasHoy: JornadaHoyItem[];
    negocios: NegocioItem[];
  }) {
    setTelefonoVerificado(data.telefono);
    setNombreUsuario(data.nombre ?? null);
    setSesionActiva(true);
    setCarnet(data.carnet);
    setTotalReferidos(data.totalReferidos ?? 0);
    setTransportistas(data.transportistas ?? []);
    setJornadasHoy(data.jornadasHoy ?? []);
    setNegocios(data.negocios ?? []);
    if (!contactoOficina) {
      setContactoOficina(data.telefono.startsWith('51') ? data.telefono.slice(2) : data.telefono);
    }
  }

  async function autenticarConPin(
    telRaw: string,
    pinRaw: string,
    silencioso = false,
    esRegistro = false,
    nombreNuevo = ''
  ) {
    const telNorm = normalizarTelefono(telRaw);
    const pinLimpio = pinRaw.trim();

    if (!telNorm || !/^\d{4}$/.test(pinLimpio)) {
      if (!silencioso) {
        setErrorMsg('Ingresa tu número de celular y tu PIN personal de 4 dígitos.');
      }
      setCargando(false);
      return;
    }

    if (esRegistro && !nombreNuevo.trim()) {
      setErrorMsg('Escribe tu nombre para crear tu acceso gratuito en Mi Comunidad.');
      setCargando(false);
      return;
    }

    if (!silencioso) {
      setCargando(true);
      setErrorMsg(null);
    }

    try {
      const res = await fetch('/api/auth-pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accion: esRegistro ? 'registro_comunidad' : 'login',
          telefono: telNorm,
          pin: pinLimpio,
          nombre_completo: esRegistro ? nombreNuevo.trim() : undefined,
        }),
      });
      const json = await res.json();

      if (!res.ok || !json.ok) {
        if (!silencioso) {
          setErrorMsg(json.error || 'No se pudo iniciar sesión.');
        }
        setSesionActiva(false);
        return;
      }

      try {
        window.localStorage.setItem(STORAGE_TEL_KEY, telNorm);
        window.localStorage.setItem(STORAGE_PIN_KEY, pinLimpio);
      } catch {
        // Ignorar
      }

      aplicarResumen(json.data);
    } catch {
      if (!silencioso) {
        setErrorMsg('Error de conexión al cargar Mi Comunidad.');
      }
    } finally {
      setCargando(false);
    }
  }

  async function refrescarCuenta() {
    if (!telefonoVerificado || !pinInput) return;
    await autenticarConPin(telefonoVerificado, pinInput, true);
  }

  function cerrarSesion() {
    try {
      window.localStorage.removeItem(STORAGE_TEL_KEY);
      window.localStorage.removeItem(STORAGE_PIN_KEY);
    } catch {
      // Ignorar
    }
    setSesionActiva(false);
    setPinInput('');
    setNombreUsuario(null);
    setCarnet(null);
    setTransportistas([]);
    setJornadasHoy([]);
    setNegocios([]);
    setAvisoOk(null);
    setErrorMsg(null);
  }

  useEffect(() => {
    const params =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const tabUrl = params?.get('tab')?.trim().toLowerCase() as PestanaCuenta | undefined;
    if (tabUrl && ['tarjeta', 'transporte', 'oficinas'].includes(tabUrl)) {
      setPestanaActiva(tabUrl);
    }

    try {
      const telGuardado = window.localStorage.getItem(STORAGE_TEL_KEY) || '';
      const pinGuardado = window.localStorage.getItem(STORAGE_PIN_KEY) || '';
      if (telGuardado) {
        setTelefonoInput(telGuardado.startsWith('51') ? telGuardado.slice(2) : telGuardado);
      }
      if (pinGuardado) {
        setPinInput(pinGuardado);
      }
      if (telGuardado && /^\d{4}$/.test(pinGuardado)) {
        autenticarConPin(telGuardado, pinGuardado, true);
        return;
      }
    } catch {
      // Ignorar
    }

    setCargando(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function seleccionarOficina(rol: OficinaRolId, hacerScroll = true) {
    setOficinaActiva(rol);
    setRubroNegocio('restaurante');
    setNombreOficina('');
    setZonaOficina('');
    setContactoOficina(
      telefonoVerificado.startsWith('51') ? telefonoVerificado.slice(2) : telefonoVerificado
    );
    setDetalleOficina('');
    setLogoOficina('');
    setPhotoOficina('');
    setErrorMsg(null);

    if (hacerScroll) {
      setTimeout(() => {
        oficinaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  }

  async function subirImagenOficina(file: File, destino: 'logo' | 'foto') {
    setSubiendoMedia(true);
    setErrorMsg(null);
    try {
      const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
      const ruta = `${destino}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;

      const { error: uploadError } = await supabasePublic.storage
        .from('identicard-media')
        .upload(ruta, file, {
          contentType: file.type || 'image/png',
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabasePublic.storage
        .from('identicard-media')
        .getPublicUrl(ruta);

      if (destino === 'logo') {
        setLogoOficina(urlData.publicUrl);
      } else {
        setPhotoOficina(urlData.publicUrl);
      }

      setAvisoOk(
        destino === 'logo'
          ? 'Logo cargado correctamente para tu oficina/negocio.'
          : 'Foto del negocio/espacio cargada correctamente.'
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudo subir la imagen al almacenamiento.'
      );
    } finally {
      setSubiendoMedia(false);
    }
  }

  async function guardarEnOficina(e: React.FormEvent) {
    e.preventDefault();
    if (!nombreOficina.trim() || !contactoOficina.trim()) {
      setErrorMsg('Completa el nombre de tu oficina/unidad y un teléfono o WhatsApp de contacto.');
      return;
    }

    setGuardandoOficina(true);
    setErrorMsg(null);
    setAvisoOk(null);

    const config = OFICINAS_ROL.find((o) => o.id === oficinaActiva) ?? OFICINAS_ROL[0];
    const categoriaFinal = oficinaActiva === 'negocio' ? rubroNegocio : config.categoriaDb;
    const slugGenerado = generarSlug(nombreOficina.trim());
    const telDueno = normalizarTelefono(telefonoVerificado || contactoOficina);

    try {
      const { data: authData } = await supabasePublic.auth.getUser();
      const authUserId = authData?.user?.id ?? null;

      const res = await fetch('/api/operacion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accion: 'guardar_oficina_rol',
          tipo_oficina: oficinaActiva,
          business: {
            owner_id: authUserId,
            phone_owner: telDueno || null,
            name: nombreOficina.trim(),
            slug: slugGenerado,
            category: categoriaFinal,
            description: detalleOficina.trim() || config.descripcion,
            address: zonaOficina.trim() || null,
            whatsapp: contactoOficina.trim(),
            logo_url: logoOficina.trim() || null,
            photo_url: photoOficina.trim() || null,
            status: 'pending',
          },
          benefit: detalleOficina.trim()
            ? {
                title: detalleOficina.trim().slice(0, 120),
                description: detalleOficina.trim(),
                is_active: false,
              }
            : null,
          carnet_referencia: carnet?.codigo_carnet || null,
          codigo_referido: carnet?.codigo_referido_propio || null,
        }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || json?.ok === false) {
        throw new Error(json?.error || 'No se pudo enviar tu registro a validación.');
      }

      setAvisoOk(
        `Enviado ("En validación"): "${nombreOficina.trim()}" quedó registrado en estado pendiente y se publicará en el directorio al aprobarse.`
      );
      setNombreOficina('');
      setDetalleOficina('');
      setLogoOficina('');
      setPhotoOficina('');
      await refrescarCuenta();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudo guardar los datos de la oficina.'
      );
    } finally {
      setGuardandoOficina(false);
    }
  }

  async function renovarJornadaHoy(unidad: TransportistaItem) {
    setRenovandoJornadaId(unidad.id);
    setErrorMsg(null);
    setAvisoOk(null);

    try {
      const hoy = fechaHoyLima();

      const res = await fetch('/api/operacion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accion: 'registrar_jornada_transporte',
          transportista: unidad,
          fecha_jornada: hoy,
          monto_pagado: 3.0,
          notificar_telegram: true,
        }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) {
        throw new Error(json?.error || 'No se pudo registrar la jornada de hoy.');
      }

      setAvisoOk(
        `Jornada de hoy enviada ("En validación") para la unidad ${unidad.placa}. Al aprobarse aparecerás visible en el directorio de transporte seguro.`
      );
      await refrescarCuenta();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al renovar jornada.');
    } finally {
      setRenovandoJornadaId(null);
    }
  }

  const estaValidadaTarjeta =
    Boolean(carnet) &&
    (carnet?.estado_membresia === 'activo' || carnet?.estado_pago === 'validado');
  const estaEnValidacionTarjeta = Boolean(carnet) && !estaValidadaTarjeta;

  const urlUnidad =
    typeof window !== 'undefined' && carnet
      ? `${window.location.origin}/unidad/${encodeURIComponent(carnet.codigo_carnet)}`
      : `/unidad/${encodeURIComponent(carnet?.codigo_carnet ?? '')}`;

  const linkReferido =
    typeof window !== 'undefined' && carnet?.codigo_referido_propio
      ? `${window.location.origin}/participar?rol=socio&ref=${encodeURIComponent(carnet.codigo_referido_propio)}`
      : `/participar?rol=socio&ref=${encodeURIComponent(carnet?.codigo_referido_propio ?? '')}`;

  const oficinaActual = OFICINAS_ROL.find((o) => o.id === oficinaActiva) ?? OFICINAS_ROL[0];
  const IconoOficinaActual = oficinaActual.icono;

  return (
    <main className="min-h-screen overflow-x-hidden bg-slate-950 text-slate-100 p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <img
              src="/logo-identicard.png"
              alt="Identicard"
              className="h-11 w-11 rounded-2xl object-cover border border-slate-800 bg-slate-900 shrink-0"
            />
            <div className="space-y-1">
              <p className="text-xs uppercase tracking-wider text-emerald-400 font-bold">
                Turismo Local · Asume un rol dentro de tu comunidad
              </p>
              <h1 className="text-2xl md:text-3xl font-extrabold text-white">
                {nombreUsuario ? `Hola, ${nombreUsuario} · Mi Comunidad` : 'Mi Comunidad'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-400">
                Regístrate y asume un rol dentro de tu comunidad. Apoya al Turismo Local.
              </p>
            </div>
          </div>

          {sesionActiva && (
            <div className="flex items-center gap-2">
              <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-mono text-emerald-300">
                +{telefonoVerificado}
              </span>
              <button
                type="button"
                onClick={cerrarSesion}
                className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-300 inline-flex items-center gap-1.5 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                Salir
              </button>
            </div>
          )}
        </header>

        {avisoOk && (
          <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3.5 text-xs sm:text-sm text-emerald-200 font-medium flex flex-wrap items-center justify-between gap-2">
            <span>{avisoOk}</span>
            <Link href="/directorio" className="underline font-bold text-white">
              Ir al Directorio →
            </Link>
          </div>
        )}

        {errorMsg && (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3.5 text-xs sm:text-sm text-amber-200">
            {errorMsg}
          </div>
        )}

        {cargando ? (
          <div className="rounded-3xl border border-slate-800 bg-slate-900 p-8 text-slate-400">
            Cargando Mi Comunidad...
          </div>
        ) : !sesionActiva ? (
          <section className="max-w-md mx-auto rounded-3xl border border-slate-800 bg-slate-900 p-6 sm:p-7 space-y-5 shadow-2xl">
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-950 p-1 border border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setModoAcceso('registro');
                  setErrorMsg(null);
                }}
                className={`py-2 px-3 rounded-lg text-xs font-extrabold transition ${
                  modoAcceso === 'registro'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Registrarme Gratis
              </button>
              <button
                type="button"
                onClick={() => {
                  setModoAcceso('login');
                  setErrorMsg(null);
                }}
                className={`py-2 px-3 rounded-lg text-xs font-extrabold transition ${
                  modoAcceso === 'login'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Ya tengo PIN
              </button>
            </div>

            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                {modoAcceso === 'registro' ? (
                  <>
                    <UserPlus className="w-4 h-4" />
                    Ingreso Gratuito a la Comunidad
                  </>
                ) : (
                  <>
                    <KeyRound className="w-4 h-4" />
                    Acceso Multi-Dispositivo
                  </>
                )}
              </span>
              <h2 className="text-xl font-extrabold text-white">
                {modoAcceso === 'registro' ? 'Crea tu acceso gratis' : 'Entra a Mi Comunidad'}
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                {modoAcceso === 'registro'
                  ? 'Regístrate sin costo. Una vez dentro podrás activar tu Identicard o registrar tu transporte, negocio o agencia.'
                  : 'Usa tu celular y PIN personal de 4 dígitos para gestionar tus tarjetas y roles.'}
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                autenticarConPin(
                  telefonoInput,
                  pinInput,
                  false,
                  modoAcceso === 'registro',
                  nombreRegistroInput
                );
              }}
              className="space-y-4"
            >
              {modoAcceso === 'registro' && (
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Tu nombre
                  </label>
                  <input
                    type="text"
                    required
                    value={nombreRegistroInput}
                    onChange={(e) => setNombreRegistroInput(e.target.value)}
                    placeholder="Ej. Carlos Mendoza"
                    className="w-full rounded-xl bg-slate-950 border border-slate-700 px-4 py-2.5 text-sm text-white focus:border-emerald-400 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Número de celular (WhatsApp)
                </label>
                <input
                  type="tel"
                  required
                  value={telefonoInput}
                  onChange={(e) => setTelefonoInput(e.target.value)}
                  placeholder="Ej. 944123456"
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-4 py-2.5 text-sm text-white focus:border-emerald-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  {modoAcceso === 'registro'
                    ? 'Crea un PIN personal de 4 dígitos'
                    : 'PIN personal de 4 dígitos'}
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  pattern="\d{4}"
                  required
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="••••"
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-4 py-2.5 text-sm text-white font-mono tracking-widest focus:border-emerald-400 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold py-3 text-sm transition"
              >
                {modoAcceso === 'registro'
                  ? 'Entrar Gratis a Mi Comunidad'
                  : 'Abrir Mi Comunidad'}
              </button>
            </form>
          </section>
        ) : (
          <>
            {/* Navegación por pestañas limpias estilo app */}
            <div className="grid grid-cols-3 gap-2 rounded-2xl border border-slate-800 bg-slate-900/90 p-1.5">
              <button
                type="button"
                onClick={() => cambiarPestana('tarjeta')}
                className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 transition ${
                  pestanaActiva === 'tarjeta'
                    ? 'bg-emerald-500 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Mi Identicard</span>
              </button>

              <button
                type="button"
                onClick={() => cambiarPestana('transporte')}
                className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 transition ${
                  pestanaActiva === 'transporte'
                    ? 'bg-cyan-400 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <CarFront className="w-4 h-4 shrink-0" />
                <span>Soy Transporte</span>
              </button>

              <button
                type="button"
                onClick={() => cambiarPestana('oficinas')}
                className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 transition ${
                  pestanaActiva === 'oficinas'
                    ? 'bg-amber-400 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Building2 className="w-4 h-4 shrink-0" />
                <span>Otro Rol</span>
              </button>
            </div>

            {/* PESTAÑA 1: MI IDENTICARD & QR */}
            {pestanaActiva === 'tarjeta' && (
              <section className="rounded-3xl border border-slate-800 bg-slate-900 p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" />
                    <Users className="w-4 h-4 text-sky-400" />
                    Identicard + Embajador
                  </span>

                  {estaValidadaTarjeta ? (
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> ACTIVA
                    </span>
                  ) : estaEnValidacionTarjeta ? (
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> EN VALIDACIÓN (ENVIADO)
                    </span>
                  ) : (
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-800 text-slate-300 inline-flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5" /> MIEMBRO GRATUITO · SIN TARJETA
                    </span>
                  )}
                </div>

                {!carnet ? (
                  <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-5 space-y-4">
                    <p className="text-sm text-slate-300">
                      Ya eres parte de <strong>Mi Comunidad</strong>. Si deseas descuentos en
                      comercios aliados o ganar S/ 20 como embajador, activa tu{' '}
                      <strong>Identicard Turista (S/ 15)</strong> o{' '}
                      <strong>Identicard Anual (S/ 60)</strong>; o abre una pestaña arriba para
                      registrar tu unidad de transporte o comercio.
                    </p>
                    <div className="flex flex-wrap gap-3">
                      <Link
                        href="/participar"
                        className="inline-block rounded-xl bg-[#EA580C] hover:bg-orange-700 text-white font-extrabold px-5 py-2.5 text-xs sm:text-sm transition"
                      >
                        Activar Mi Identicard →
                      </Link>
                      <button
                        type="button"
                        onClick={() => cambiarPestana('oficinas')}
                        className="rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold px-4 py-2.5 text-xs sm:text-sm transition"
                      >
                        Registrar mi Negocio u Oficina
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-4 space-y-1.5">
                        <p className="text-xs text-slate-400">Titular · {carnet.nombre_completo}</p>
                        <p className="text-base font-mono font-extrabold text-white">
                          {carnet.codigo_carnet}
                        </p>
                        <p className="text-xs text-emerald-300">
                          Membresía de beneficios y descuentos · Vence{' '}
                          {carnet.fecha_vencimiento_anual}
                        </p>
                        {estaEnValidacionTarjeta && (
                          <p className="text-[11px] text-amber-300 pt-1">
                            Tu pago está en validación. Te avisaremos y cambiará a ACTIVA al
                            aprobarse.
                          </p>
                        )}
                      </div>

                      <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-4 space-y-1.5">
                        <p className="text-xs text-slate-400 flex items-center gap-1">
                          <Share2 className="w-3.5 h-3.5 text-sky-400" /> Código Embajador (S/ 20
                          por referido anual)
                        </p>
                        <p className="text-base font-mono font-extrabold text-sky-300">
                          {carnet.codigo_referido_propio}
                        </p>
                        <p className="text-xs text-slate-300">
                          {totalReferidos} referidos · Saldo:{' '}
                          <strong className="text-emerald-400">
                            S/ {Number(carnet.saldo_comisiones).toFixed(2)}
                          </strong>
                        </p>
                        <p className="text-[11px] font-mono text-slate-400 break-all">
                          {linkReferido}
                        </p>
                      </div>
                    </div>

                    {mostrarQR && (
                      <div className="rounded-2xl bg-white p-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-slate-950">
                        <div className="flex flex-col items-center gap-1.5">
                          <QRCodeSVG value={urlUnidad} size={116} />
                          <span className="text-[11px] font-mono text-slate-700 break-all text-center">
                            {urlUnidad}
                          </span>
                        </div>
                        <div className="space-y-2 text-xs text-slate-700 flex-1">
                          <p className="font-bold text-slate-900">
                            Muestra este QR en comercios aliados y comparte tu enlace de Embajador
                          </p>
                          <p className="break-all font-mono bg-slate-100 p-2 rounded-lg">
                            {linkReferido}
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setMostrarQR((prev) => !prev)}
                        className="rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 transition"
                      >
                        <QrCode className="w-4 h-4" />
                        {mostrarQR ? 'Ocultar QR' : 'Ver QR'}
                      </button>
                    </div>
                  </>
                )}
              </section>
            )}

            {/* PESTAÑA 2: TRANSPORTE SEGURO */}
            {pestanaActiva === 'transporte' && (
              <section className="rounded-3xl border border-slate-800 bg-slate-900 p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
                      <CarFront className="w-4 h-4" />
                      Área de Transporte Seguro (S/ 3/día)
                    </span>
                    <h2 className="text-xl font-extrabold text-white mt-1">
                      Mis Unidades y Estado de Hoy
                    </h2>
                  </div>
                  <Link
                    href="/participar"
                    className="px-3.5 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-200 text-xs font-bold"
                  >
                    + Registrar nueva unidad
                  </Link>
                </div>

                {transportistas.length === 0 ? (
                  <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-5 space-y-3">
                    <p className="text-sm text-slate-300">
                      Aún no tienes una unidad registrada con este número. Activa tu mototaxi, moto
                      lineal o taxi por <strong>S/ 3/día</strong> para aparecer en el directorio de
                      transporte seguro al validarse tu jornada.
                    </p>
                    <Link
                      href="/participar"
                      className="inline-block rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold px-5 py-2.5 text-xs sm:text-sm"
                    >
                      Activar Unidad de Transporte (S/ 3/día) →
                    </Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {transportistas.map((uni) => {
                      const jornadaHoy = jornadasHoy.find((j) => j.transportista_id === uni.id);
                      const estadoHoy = jornadaHoy?.estado_pago;
                      const visiblePublicoHoy = estadoHoy === 'validado';
                      const enValidacionHoy = estadoHoy === 'pendiente';

                      return (
                        <div
                          key={uni.id}
                          className="rounded-2xl bg-slate-950/90 border border-slate-800 p-5 space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-base font-extrabold text-white">
                              {uni.placa}
                            </span>
                            {visiblePublicoHoy ? (
                              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300">
                                ACTIVA HOY · VISIBLE
                              </span>
                            ) : enValidacionHoy ? (
                              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300">
                                EN VALIDACIÓN (ENVIADO)
                              </span>
                            ) : (
                              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-800 text-slate-300">
                                POR RENOVAR HOY (S/ 3)
                              </span>
                            )}
                          </div>

                          <p className="text-xs text-slate-300">
                            <strong>{uni.nombre_completo}</strong> · {uni.tipo_vehiculo} ·{' '}
                            {uni.zona_operacion}
                          </p>

                          <p className="text-[11px] text-slate-400">
                            {visiblePublicoHoy
                              ? 'Tu unidad está validada hoy y visible al público en transporte seguro.'
                              : enValidacionHoy
                                ? 'Tu jornada de hoy está en validación. No se muestra al público hasta aprobarse.'
                                : 'Renueva tu jornada diaria por S/ 3 para aparecer hoy en el directorio de transporte seguro.'}
                          </p>

                          {!visiblePublicoHoy && !enValidacionHoy && (
                            <button
                              type="button"
                              disabled={renovandoJornadaId === uni.id}
                              onClick={() => renovarJornadaHoy(uni)}
                              className="w-full rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-extrabold py-2.5 text-xs inline-flex items-center justify-center gap-1.5 transition"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              {renovandoJornadaId === uni.id
                                ? 'Enviando jornada...'
                                : 'Renovar Jornada Hoy (S/ 3)'}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* PESTAÑA 3: MIS OFICINAS */}
            {pestanaActiva === 'oficinas' && (
              <section ref={oficinaRef} className="space-y-6">
                {negocios.length > 0 && (
                  <div className="rounded-3xl border border-slate-800 bg-slate-900 p-6 space-y-4">
                    <h2 className="text-lg font-extrabold text-white">
                      Mis Registros en el Ecosistema ({negocios.length})
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {negocios.map((biz) => {
                        const activaBiz = biz.status === 'active';
                        return (
                          <div
                            key={biz.id}
                            className="rounded-2xl bg-slate-950 border border-slate-800 p-4 space-y-3"
                          >
                            {biz.photo_url && (
                              <img
                                src={biz.photo_url}
                                alt={biz.name}
                                className="h-36 w-full rounded-xl object-cover border border-slate-800"
                              />
                            )}
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] uppercase font-bold text-slate-400">
                                {biz.category}
                              </span>
                              {activaBiz ? (
                                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300">
                                  ACTIVA EN DIRECTORIO
                                </span>
                              ) : (
                                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300">
                                  EN VALIDACIÓN (ENVIADO)
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2.5">
                              {biz.logo_url && (
                                <img
                                  src={biz.logo_url}
                                  alt={`Logo de ${biz.name}`}
                                  className="h-10 w-10 rounded-lg object-cover border border-slate-700 bg-slate-900 shrink-0"
                                />
                              )}
                              <div>
                                <p className="font-extrabold text-white">{biz.name}</p>
                                {biz.address && (
                                  <p className="text-[11px] text-slate-400">{biz.address}</p>
                                )}
                              </div>
                            </div>
                            {biz.description && (
                              <p className="text-xs text-slate-300">{biz.description}</p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 space-y-5">
                  <div className="space-y-1">
                    <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                      <Building2 className="w-4 h-4" />
                      Oficinas de Negocio, Agencia, Eventos, Artesanos y Guías
                    </span>
                    <h2 className="text-xl font-bold text-white">
                      Registrar o Gestionar Oficina
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-400">
                      Todo registro inicia en <strong>En validación (enviado)</strong> para prevenir
                      negocios falsos antes de publicarse.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                    {OFICINAS_ROL.map((op) => {
                      const Icono = op.icono;
                      const activa = oficinaActiva === op.id;
                      return (
                        <button
                          key={op.id}
                          type="button"
                          onClick={() => seleccionarOficina(op.id, true)}
                          className={`rounded-2xl border p-3.5 text-left transition flex flex-col justify-between gap-2 ${
                            activa
                              ? 'border-emerald-400 bg-slate-950 ring-1 ring-emerald-400/40'
                              : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <Icono className={`w-4 h-4 shrink-0 ${op.colorTexto}`} />
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${op.colorBadge}`}
                            >
                              {activa ? 'ABIERTA' : 'ABRIR'}
                            </span>
                          </div>
                          <span className="text-xs font-bold text-white leading-snug">
                            {op.nombreCorto}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="rounded-3xl border-2 border-slate-700 bg-slate-950 p-6 md:p-7 space-y-6">
                    <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 border-b border-slate-800 pb-5">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${oficinaActual.colorTexto}`}
                          >
                            <IconoOficinaActual className="w-4 h-4" />
                            {oficinaActual.tituloOficina}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${oficinaActual.colorBadge}`}
                          >
                            {oficinaActual.badge}
                          </span>
                        </div>
                        <p className="text-sm text-slate-300 leading-relaxed max-w-3xl">
                          {oficinaActual.descripcion}
                        </p>
                        <p className="text-xs text-emerald-300/90 font-medium">
                          {oficinaActual.reglaComercial}
                        </p>
                      </div>

                      {oficinaActual.enlaceAuxiliar && (
                        <Link
                          href={oficinaActual.enlaceAuxiliar.href}
                          className="rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-200 flex items-center gap-1.5 shrink-0 self-start"
                        >
                          <ScanLine className="w-4 h-4 text-sky-400" />
                          {oficinaActual.enlaceAuxiliar.label}
                        </Link>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {oficinaActual.herramientasOficina.map((item, idx) => (
                        <div
                          key={idx}
                          className="rounded-2xl border border-slate-800/90 bg-slate-900/70 p-3.5 text-xs text-slate-200 flex items-start gap-2"
                        >
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>

                    <form onSubmit={guardarEnOficina} className="space-y-4 pt-1">
                      {oficinaActiva === 'negocio' && (
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-amber-300">
                            Rubro específico del negocio *
                          </label>
                          <select
                            value={rubroNegocio}
                            onChange={(e) => setRubroNegocio(e.target.value)}
                            className="w-full rounded-xl bg-slate-900 border border-amber-500/40 px-4 py-3 text-sm text-white focus:outline-none focus:border-amber-400"
                          >
                            {RUBROS_NEGOCIO.map((r) => (
                              <option key={r.value} value={r.value}>
                                {r.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-200">
                            {oficinaActual.labelNombre} *
                          </label>
                          <input
                            type="text"
                            value={nombreOficina}
                            onChange={(e) => setNombreOficina(e.target.value)}
                            placeholder={oficinaActual.placeholderNombre}
                            className="w-full rounded-xl bg-slate-900 border border-slate-700 px-4 py-3 text-sm text-white focus:outline-none focus:border-emerald-400"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-200">
                            Teléfono / WhatsApp de contacto *
                          </label>
                          <input
                            type="text"
                            value={contactoOficina}
                            onChange={(e) => setContactoOficina(e.target.value)}
                            placeholder="Ej. 999 888 777"
                            className="w-full rounded-xl bg-slate-900 border border-slate-700 px-4 py-3 text-sm text-white focus:outline-none focus:border-emerald-400"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-200">
                            {oficinaActual.labelZona}
                          </label>
                          <input
                            type="text"
                            value={zonaOficina}
                            onChange={(e) => setZonaOficina(e.target.value)}
                            placeholder={oficinaActual.placeholderZona}
                            className="w-full rounded-xl bg-slate-900 border border-slate-700 px-4 py-3 text-sm text-white focus:outline-none focus:border-emerald-400"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-200">
                            {oficinaActual.labelDetalle}
                          </label>
                          <input
                            type="text"
                            value={detalleOficina}
                            onChange={(e) => setDetalleOficina(e.target.value)}
                            placeholder={oficinaActual.placeholderDetalle}
                            className="w-full rounded-xl bg-slate-900 border border-slate-700 px-4 py-3 text-sm text-white focus:outline-none focus:border-emerald-400"
                          />
                        </div>
                      </div>

                      {/* Subida de Logo y Foto del negocio */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-2">
                          <label className="block text-xs font-semibold text-slate-200">
                            Logo del negocio / oficina (Opcional)
                          </label>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={subiendoMedia || guardandoOficina}
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) subirImagenOficina(f, 'logo');
                            }}
                            className="w-full text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-800 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-emerald-300 hover:file:bg-slate-700"
                          />
                          {logoOficina && (
                            <img
                              src={logoOficina}
                              alt="Vista previa del logo"
                              className="h-16 w-16 rounded-xl object-cover border border-slate-700 bg-slate-950"
                            />
                          )}
                        </div>

                        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-2">
                          <label className="block text-xs font-semibold text-slate-200">
                            Foto del local, producto o servicio (Opcional)
                          </label>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={subiendoMedia || guardandoOficina}
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) subirImagenOficina(f, 'foto');
                            }}
                            className="w-full text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-800 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-amber-300 hover:file:bg-slate-700"
                          />
                          {photoOficina && (
                            <img
                              src={photoOficina}
                              alt="Vista previa de la foto"
                              className="h-24 w-full rounded-xl object-cover border border-slate-700 bg-slate-950"
                            />
                          )}
                        </div>
                      </div>

                      <div className="pt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-slate-800/80">
                        <p className="text-xs text-slate-400">
                          Se envía en estado <strong>En validación</strong> para aprobarse antes de
                          salir al directorio.
                        </p>

                        <button
                          type="submit"
                          disabled={subiendoMedia || guardandoOficina}
                          className="rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold px-6 py-3 text-sm flex items-center justify-center gap-2 transition shrink-0"
                        >
                          {subiendoMedia
                            ? 'Subiendo imagen...'
                            : guardandoOficina
                              ? 'Enviando a validación...'
                              : 'Enviar y Guardar en Oficina'}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}