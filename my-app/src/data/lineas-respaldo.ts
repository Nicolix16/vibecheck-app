import type { Servicio } from '@/lib/api';

/**
 * Copia de respaldo SOLO para el botón "Ayuda ya" cuando no hay conexión con el
 * servidor. Mismos datos y fuente que la semilla del backend.
 * Fuente: Directorio de salud mental y prevención del suicidio – MinSalud,
 * citado en el Kickoff Hackathon Villavicencio 2026. Consultado: 19 oct 2026.
 */
const base = {
  categoria: 'LineaTelefonica',
  whatsApp: null,
  direccion: null,
  horario: '24/7',
  es24x7: true,
  abiertoAhora: true,
  estadoVigencia: 'Vigente',
  contactoOculto: false,
  fechaVerificacion: '2026-10-19',
  diasDesdeVerificacion: null,
  verificadoPor: 'Equipo VibeCheck',
  fuenteNombre: 'Directorio de salud mental y prevención del suicidio – MinSalud (Kickoff Hackathon 2026)',
  fuenteUrl: null,
  reportesPendientes: 0,
  esDemo: false,
  necesidades: ['HablarAhora'],
  publicos: ['ParaMi', 'UnAmigo', 'Docente'],
} satisfies Partial<Servicio>;

export const LINEAS_RESPALDO: Servicio[] = [
  {
    ...base,
    id: -1,
    nombre: 'Línea 106 – Salud mental',
    entidad: 'Línea nacional de salud mental',
    descripcion: 'Línea nacional de orientación en salud mental. 24/7.',
    ciudad: 'Nacional',
    telefono: '106',
  },
  {
    ...base,
    id: -2,
    nombre: 'Yo Te Escucho Villavicencio',
    entidad: 'Alcaldía de Villavicencio',
    descripcion: 'Llamada y WhatsApp. 24/7.',
    ciudad: 'Villavicencio',
    telefono: '3163907010',
    whatsApp: '573163907010',
  },
  {
    ...base,
    id: -3,
    nombre: 'Línea gratuita 01 8000 931 089',
    entidad: 'Directorio MinSalud',
    descripcion: 'Línea gratuita nacional.',
    ciudad: 'Nacional',
    telefono: '018000931089',
  },
];
