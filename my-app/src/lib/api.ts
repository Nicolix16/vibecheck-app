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

export type ModuloInstitucional = 'Respiracion' | 'Pomodoro' | 'Pendientes' | 'CuidarAjo';

export type Institucion = {
  codigo: string;
  nombre: string;
  tipo: string;
  esDemo: boolean;
  actividades: Actividad[];
  modulos: ModuloInstitucional[];
  servicios: Servicio[];
  actividadesPlan: number;
};

/** Actividad permanente del plan de bienestar de una institución. */
export type Oferta = {
  id: number;
  nombre: string;
  categoria: string;
  horario: string;
  horarioTexto: string;
  lugar: string;
  descripcion: string | null;
  inscripcion: string | null;
  cupos: number | null;
  hayHoy: boolean;
  enCurso: boolean;
};

export type FilaPrevia = {
  fila: number;
  actividad: string | null;
  categoria: string | null;
  horarioTexto: string | null;
  lugar: string | null;
  errores: string[];
};
export type PrevisualizacionPlan = { filas: FilaPrevia[]; validas: number; conErrores: number };

/** Archivo elegido con expo-document-picker (en web trae el File; en el celular, su uri). */
export type ArchivoElegido = { name: string; uri: string; mimeType?: string | null; file?: File };

export type SesionInstitucion = { token: string; codigo: string; nombre: string; administrador: string };
export type InstitucionCreada = { codigo: string; nombre: string; usuario: string; clave: string };
export type Sugerencia = { id: number; texto: string; institucionCodigo: string | null; origen: string; creadoEn: string };
export type NuevaLinea = {
  nombre: string;
  descripcion?: string;
  telefono?: string;
  whatsApp?: string;
  direccion?: string;
  horario: string;
};

export type Metricas = {
  dias: number;
  rutasCompletadas: number;
  llamadas: number;
  whatsApps: number;
  guiasVistas: number;
  qrEscaneados: number;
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

/**
 * Espacio institucional activo (lo abre el QR de cada colegio o universidad).
 * Cuando hay uno, el directorio, la ruta y el asistente incluyen también sus líneas propias.
 */
let espacioActivo: string | null = null;
export function fijarEspacioApi(codigo: string | null) {
  espacioActivo = codigo;
}
const conEspacio = (ruta: string) =>
  espacioActivo ? `${ruta}${ruta.includes('?') ? '&' : '?'}inst=${encodeURIComponent(espacioActivo)}` : ruta;

async function pedir<T>(ruta: string, init?: RequestInit & { claveAdmin?: string; tokenInst?: string }): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (init?.claveAdmin) headers['X-Admin-Key'] = init.claveAdmin;
  if (init?.tokenInst) headers['X-Inst-Token'] = init.tokenInst;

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
    if (resp.status === 401)
      mensaje = init?.tokenInst !== undefined
        ? 'Tu sesión terminó. Vuelve a entrar.'
        : init?.claveAdmin !== undefined
          ? 'Clave de verificador incorrecta.'
          : 'Usuario o clave incorrectos.';
    throw new ApiError(String(mensaje), resp.status);
  }
  if (resp.status === 204) return undefined as T;
  return resp.json() as Promise<T>;
}

/** Sube un Excel como multipart. Devuelve el cuerpo JSON también en errores 400/422 para mostrar el detalle. */
async function subir<T>(ruta: string, token: string, archivo: ArchivoElegido): Promise<{ ok: boolean; status: number; cuerpo: T | string | null }> {
  const form = new FormData();
  if (archivo.file) form.append('archivo', archivo.file, archivo.name);
  else
    form.append('archivo', {
      uri: archivo.uri,
      name: archivo.name,
      type: archivo.mimeType ?? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    } as unknown as Blob);
  const resp = await fetch(`${API_URL}${ruta}`, { method: 'POST', headers: { 'X-Inst-Token': token }, body: form });
  let cuerpo: T | string | null = null;
  try {
    cuerpo = await resp.json();
  } catch {
    cuerpo = null;
  }
  if (resp.status === 401) throw new ApiError('Tu sesión terminó. Vuelve a entrar.', 401);
  return { ok: resp.ok, status: resp.status, cuerpo };
}

const cacheDirectorio = () => `vc.directorio.v2.${espacioActivo ?? 'general'}`;

/** Directorio con respaldo sin conexión: si la API no responde, usa la última copia guardada. */
export async function obtenerServicios(): Promise<{ servicios: Servicio[]; guardadoEn: string | null }> {
  try {
    const servicios = await pedir<Servicio[]>(conEspacio('/api/servicios'));
    almacen.guardar(cacheDirectorio(), JSON.stringify({ servicios, guardadoEn: new Date().toISOString() }));
    return { servicios, guardadoEn: null };
  } catch (e) {
    const copia = almacen.leer(cacheDirectorio());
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
    pedir<RutaResultado>(conEspacio('/api/ruta'), {
      method: 'POST',
      body: JSON.stringify({ para, necesidad, canal }),
    }),
  asistente: (mensaje: string) =>
    pedir<RespuestaAsistente>(conEspacio('/api/asistente'), { method: 'POST', body: JSON.stringify({ mensaje }) }),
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
  plan: (codigo: string) => pedir<Oferta[]>(`/api/instituciones/${encodeURIComponent(codigo)}/plan`),
  plantillaUrl: () => `${API_URL}/api/plan/plantilla`,
  sugerir: (texto: string, institucionCodigo: string | null, origen: 'estudiante' | 'institucion') =>
    pedir<void>('/api/sugerencias', { method: 'POST', body: JSON.stringify({ texto, institucionCodigo, origen }) }),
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
    registrarInstitucion: (clave: string, nombre: string, tipo: string, adminNombre: string, adminUsuario: string) =>
      pedir<InstitucionCreada>('/api/admin/instituciones', {
        method: 'POST',
        claveAdmin: clave,
        body: JSON.stringify({ nombre, tipo, adminNombre, adminUsuario }),
      }),
    sugerencias: (clave: string) => pedir<Sugerencia[]>('/api/admin/sugerencias', { claveAdmin: clave }),
  },

  /** Administrador de bienestar de una institución (sesión con token). */
  inst: {
    login: (usuario: string, clave: string) =>
      pedir<SesionInstitucion>('/api/inst/login', { method: 'POST', body: JSON.stringify({ usuario, clave }) }),
    panel: (token: string) => pedir<Institucion>('/api/inst/panel', { tokenInst: token }),
    modulos: (token: string, modulos: ModuloInstitucional[]) =>
      pedir<ModuloInstitucional[]>('/api/inst/modulos', { method: 'PUT', tokenInst: token, body: JSON.stringify({ modulos }) }),
    crearLinea: (token: string, l: NuevaLinea) =>
      pedir<Servicio>('/api/inst/servicios', {
        method: 'POST',
        tokenInst: token,
        body: JSON.stringify({
          nombre: l.nombre,
          descripcion: l.descripcion || null,
          telefono: l.telefono || null,
          whatsApp: l.whatsApp || null,
          direccion: l.direccion || null,
          horario: l.horario,
        }),
      }),
    reconfirmarLinea: (token: string, id: number) =>
      pedir<void>(`/api/inst/servicios/${id}/reconfirmar`, { method: 'POST', tokenInst: token }),
    eliminarLinea: (token: string, id: number) => pedir<void>(`/api/inst/servicios/${id}`, { method: 'DELETE', tokenInst: token }),
    crearActividad: (token: string, a: { titulo: string; descripcion: string; fecha: string; lugar: string }) =>
      pedir<Actividad>('/api/inst/actividades', { method: 'POST', tokenInst: token, body: JSON.stringify(a) }),
    previsualizarPlan: async (token: string, archivo: ArchivoElegido): Promise<PrevisualizacionPlan> => {
      const r = await subir<PrevisualizacionPlan>('/api/inst/plan/previsualizar', token, archivo);
      if (!r.ok) throw new ApiError(typeof r.cuerpo === 'string' ? r.cuerpo : 'No se pudo leer el archivo.', r.status);
      return r.cuerpo as PrevisualizacionPlan;
    },
    publicarPlan: async (token: string, archivo: ArchivoElegido): Promise<number> => {
      const r = await subir<{ actividades: number }>('/api/inst/plan', token, archivo);
      if (!r.ok) throw new ApiError(typeof r.cuerpo === 'string' ? r.cuerpo : 'El archivo tiene errores; revisa la vista previa.', r.status);
      return (r.cuerpo as { actividades: number }).actividades;
    },
    borrarPlan: (token: string) => pedir<void>('/api/inst/plan', { method: 'DELETE', tokenInst: token }),
    eliminarActividad: (token: string, id: number) =>
      pedir<void>(`/api/inst/actividades/${id}`, { method: 'DELETE', tokenInst: token }),
  },
};
