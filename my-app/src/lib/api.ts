import { Platform } from 'react-native';

import { almacen } from '@/lib/almacen';

/**
 * URL del backend .NET. En web local basta con localhost; para probar desde un
 * celular en la misma red, define EXPO_PUBLIC_API_URL=http://<IP-de-tu-PC>:5080
 */
export const API_URL = (
  process.env.EXPO_PUBLIC_API_URL ||
  (Platform.OS === 'android' ? 'http://10.0.2.2:5080' : 'http://localhost:5080')
).replace(/\/$/, '');

export type ParaQuien = 'ParaMi' | 'UnAmigo' | 'Docente';
export type Necesidad = 'HablarAhora' | 'Orientacion' | 'Informacion' | 'Actividades';
export type Canal = 'Cualquiera' | 'Llamada' | 'WhatsApp' | 'Presencial';
export type Categoria = 'LineaTelefonica' | 'CentroEscucha' | 'Urgencias' | 'BienestarInstitucional';
export type EstadoVigencia = 'Vigente' | 'PorVencer' | 'Vencido' | 'SinVerificar';
export type TipoReporte = 'NoContesta' | 'NumeroEquivocado' | 'EnlaceRoto' | 'HorarioIncorrecto' | 'Otro';
export type TipoEvento =
  | 'Llamar'
  | 'WhatsApp'
  | 'RutaCompletada'
  | 'GuiaVista'
  | 'QrEscaneado'
  | 'SalidaRapida'
  | 'AsistenteConsulta';

export type Servicio = {
  id: number;
  nombre: string;
  entidad: string;
  descripcion: string;
  categoria: Categoria;
  ciudad: string;
  telefono: string | null;
  whatsApp: string | null;
  direccion: string | null;
  horario: string;
  es24x7: boolean;
  abiertoAhora: boolean;
  estadoVigencia: EstadoVigencia;
  contactoOculto: boolean;
  fechaVerificacion: string | null;
  diasDesdeVerificacion: number | null;
  verificadoPor: string | null;
  fuenteNombre: string;
  fuenteUrl: string | null;
  reportesPendientes: number;
  esDemo: boolean;
  necesidades: Necesidad[];
  publicos: ParaQuien[];
};

export type Recomendacion = { servicio: Servicio; motivos: string[] };

export type RutaResultado = {
  recomendaciones: Recomendacion[];
  siempreDisponibles: Servicio[];
  guias: string[];
  aviso: string | null;
};

export type Intencion =
  | 'Saludo'
  | 'BuscarServicio'
  | 'ComoFuncionaLlamada'
  | 'QueDecir'
  | 'SobreElAsistente'
  | 'FueraDeAlcanceClinico'
  | 'AcompanamientoHumano'
  | 'QuitarPena'
  | 'LineasEmergencia'
  | 'NoEntendido';

export type RespuestaAsistente = {
  intencion: Intencion;
  texto: string;
  recomendaciones: Recomendacion[];
  lineas24: Servicio[];
  destacarLineas24: boolean;
  guias: string[];
  sugerencias: string[];
  /** Mostrar la tarjeta "Guion Rompehielo". */
  mostrarGuion: boolean;
  /** Mostrar la tarjeta "Mitos vs. Realidad". */
  mostrarMitos: boolean;
};

export type Reporte = {
  id: number;
  servicioId: number;
  servicio: string;
  tipo: TipoReporte;
  comentario: string | null;
  creadoEn: string;
  estado: 'Pendiente' | 'Resuelto' | 'Descartado';
};

export type Actividad = {
  id: number;
  titulo: string;
  descripcion: string;
  fecha: string;
  lugar: string;
  esDemo: boolean;
};

export type Institucion = {
  codigo: string;
  nombre: string;
  tipo: string;
  esDemo: boolean;
  actividades: Actividad[];
};

export type Metricas = {
  dias: number;
  rutasCompletadas: number;
  llamadas: number;
  whatsApps: number;
  guiasVistas: number;
  qrEscaneados: number;
  salidasRapidas: number;
  consultasAsistente: number;
  reportesPendientes: number;
  serviciosPorVigencia: Record<EstadoVigencia, number>;
  topServicios: { servicioId: number; nombre: string; llamadas: number; whatsApps: number }[];
};

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number
  ) {
    super(message);
  }
}

async function pedir<T>(ruta: string, init?: RequestInit & { claveAdmin?: string }): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (init?.claveAdmin) headers['X-Admin-Key'] = init.claveAdmin;

  const resp = await fetch(`${API_URL}${ruta}`, { ...init, headers });
  if (!resp.ok) {
    let mensaje = `Error ${resp.status}`;
    try {
      const cuerpo = await resp.json();
      const errores = cuerpo?.errors ? Object.values(cuerpo.errors).flat() : [];
      mensaje = (errores[0] as string) || cuerpo?.title || cuerpo || mensaje;
    } catch {
      // cuerpo vacío o texto plano
    }
    if (resp.status === 401) mensaje = 'Clave de verificador incorrecta.';
    throw new ApiError(String(mensaje), resp.status);
  }
  if (resp.status === 204) return undefined as T;
  return resp.json() as Promise<T>;
}

const CACHE_DIRECTORIO = 'vc.directorio.v1';

/** Directorio con respaldo sin conexión: si la API no responde, usa la última copia guardada. */
export async function obtenerServicios(): Promise<{ servicios: Servicio[]; guardadoEn: string | null }> {
  try {
    const servicios = await pedir<Servicio[]>('/api/servicios');
    almacen.guardar(CACHE_DIRECTORIO, JSON.stringify({ servicios, guardadoEn: new Date().toISOString() }));
    return { servicios, guardadoEn: null };
  } catch (e) {
    const copia = almacen.leer(CACHE_DIRECTORIO);
    if (copia) {
      const datos = JSON.parse(copia) as { servicios: Servicio[]; guardadoEn: string };
      return datos;
    }
    throw e;
  }
}

export const api = {
  siempreDisponibles: () => pedir<Servicio[]>('/api/siempre-disponibles'),
  ruta: (para: ParaQuien, necesidad: Necesidad, canal: Canal) =>
    pedir<RutaResultado>('/api/ruta', {
      method: 'POST',
      body: JSON.stringify({ para, necesidad, canal }),
    }),
  asistente: (mensaje: string) =>
    pedir<RespuestaAsistente>('/api/asistente', { method: 'POST', body: JSON.stringify({ mensaje }) }),
  reportar: (servicioId: number, tipo: TipoReporte, comentario?: string) =>
    pedir<Reporte>('/api/reportes', {
      method: 'POST',
      body: JSON.stringify({ servicioId, tipo, comentario: comentario || null }),
    }),
  evento: (tipo: TipoEvento, servicioId?: number, institucionCodigo?: string) =>
    pedir<void>('/api/eventos', {
      method: 'POST',
      body: JSON.stringify({ tipo, servicioId: servicioId ?? null, institucionCodigo: institucionCodigo ?? null }),
      keepalive: true,
    }).catch(() => undefined), // las métricas nunca deben bloquear a la persona
  institucion: (codigo: string) => pedir<Institucion>(`/api/instituciones/${encodeURIComponent(codigo)}`),
  qrUrl: (codigo: string, appUrl: string) =>
    `${API_URL}/api/instituciones/${encodeURIComponent(codigo)}/qr?appUrl=${encodeURIComponent(appUrl)}`,

  admin: {
    reportes: (clave: string) => pedir<Reporte[]>('/api/admin/reportes?estado=Pendiente', { claveAdmin: clave }),
    pendientes: (clave: string) => pedir<Servicio[]>('/api/admin/servicios/pendientes', { claveAdmin: clave }),
    metricas: (clave: string) => pedir<Metricas>('/api/admin/metricas?dias=7', { claveAdmin: clave }),
    resolver: (clave: string, id: number, estado: 'Resuelto' | 'Descartado', nota?: string) =>
      pedir<void>(`/api/admin/reportes/${id}/resolver`, {
        method: 'POST',
        claveAdmin: clave,
        body: JSON.stringify({ estado, nota: nota ?? null }),
      }),
    verificar: (
      clave: string,
      id: number,
      datos: { verificadoPor: string; fuenteNombre: string; fuenteUrl?: string; telefono?: string; horario?: string }
    ) =>
      pedir<Servicio>(`/api/admin/servicios/${id}/verificar`, {
        method: 'POST',
        claveAdmin: clave,
        body: JSON.stringify({
          verificadoPor: datos.verificadoPor,
          fuenteNombre: datos.fuenteNombre,
          fuenteUrl: datos.fuenteUrl || null,
          telefono: datos.telefono || null,
          whatsApp: null,
          horario: datos.horario || null,
          resolverReportes: true,
        }),
      }),
    publicarActividad: (
      clave: string,
      codigo: string,
      a: { titulo: string; descripcion: string; fecha: string; lugar: string }
    ) =>
      pedir<Actividad>(`/api/admin/instituciones/${encodeURIComponent(codigo)}/actividades`, {
        method: 'POST',
        claveAdmin: clave,
        body: JSON.stringify(a),
      }),
  },
};
