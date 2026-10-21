import type { NombreIcono } from '@/components/ui';

/**
 * Guías de información. No son protocolos clínicos ni de crisis: explican cómo
 * funciona el acceso a los servicios para reducir la incertidumbre de dar el primer paso.
 *
 * `validada: false` = borrador del equipo pendiente de revisión con la entidad
 * responsable (Secretaría de Salud). Se muestra así en la app.
 */
export type Seccion = { titulo?: string; parrafos?: string[]; pasos?: string[] };

export type Guia = {
  id: string;
  titulo: string;
  resumen: string;
  icono: NombreIcono;
  secciones: Seccion[];
  frases?: string[];
  fuente: string;
  validada: boolean;
  fechaRevision: string;
};

export const GUIAS: Guia[] = [
  {
    id: 'que-pasa-cuando-llamo',
    titulo: '¿Qué pasa cuando llamo?',
    resumen: 'Lo que puedes esperar al contactar una línea de orientación.',
    icono: 'call-outline',
    secciones: [
      {
        pasos: [
          'Te contesta una persona del equipo de la línea.',
          'Tú decides qué contar y hasta dónde. Puedes empezar con algo corto, como "quiero orientación".',
          'Te escuchan y te orientan sobre qué servicio o ruta puede ayudarte.',
          'Puedes hacer preguntas sobre cómo funciona el servicio antes de contar algo.',
          'Puedes terminar la llamada cuando quieras.',
        ],
      },
      {
        titulo: 'Preguntas que puedes hacer al empezar',
        pasos: [
          '¿Esta llamada tiene algún costo?',
          '¿Tengo que dar mi nombre?',
          '¿Cómo manejan la información que les cuento?',
          '¿Qué horario tienen si quiero volver a llamar?',
        ],
      },
      {
        parrafos: [
          'Cada línea tiene sus propias reglas. Si algo te preocupa, pregúntalo al inicio: tienes derecho a saber cómo funciona el servicio.',
        ],
      },
    ],
    fuente: 'Borrador del equipo, pendiente de validación con la Secretaría de Salud de Villavicencio.',
    validada: false,
    fechaRevision: '2026-10-21',
  },
  {
    id: 'que-decir',
    titulo: 'No sé qué decir',
    resumen: 'Frases cortas para empezar una llamada o un mensaje.',
    icono: 'chatbubble-outline',
    secciones: [
      {
        parrafos: [
          'No necesitas tener todo claro para pedir orientación. Copia una frase o ábrela directo en WhatsApp.',
        ],
      },
    ],
    frases: [
      'Hola, quiero recibir orientación. ¿Me pueden ayudar?',
      'Hola, no sé bien por dónde empezar, pero quiero hablar con alguien.',
      'Hola, estoy buscando información para un amigo/una amiga.',
      'Hola, quisiera saber qué servicios hay en Villavicencio para jóvenes.',
    ],
    fuente: 'Contenido del equipo VibeCheck (frases de inicio, sin contenido clínico).',
    validada: true,
    fechaRevision: '2026-10-21',
  },
  {
    id: 'acompanar-amigo',
    titulo: 'Busco ayuda para un amigo',
    resumen: 'Cómo encontrar orientación cuando te preocupa otra persona.',
    icono: 'people-outline',
    secciones: [
      {
        parrafos: [
          'Las líneas de orientación también atienden a quien llama preocupado por otra persona. Te pueden orientar sobre cómo acompañar y qué servicio sugerir.',
        ],
      },
      {
        titulo: 'Pasos de información',
        pasos: [
          'Llama tú a una línea y cuenta que buscas orientación para alguien más.',
          'Si tu amigo/a quiere, pueden contactar la línea juntos.',
          'Comparte con tu amigo/a el directorio verificado de esta app.',
          'Cuídate también: está bien pedir orientación para ti.',
        ],
      },
      {
        parrafos: [
          'Esta guía no es un protocolo de crisis ni reemplaza la orientación profesional. Si hay una emergencia, usa el botón "Ayuda ya".',
        ],
      },
    ],
    fuente: 'Borrador del equipo, pendiente de validación con la Secretaría de Salud de Villavicencio.',
    validada: false,
    fechaRevision: '2026-10-21',
  },
  {
    id: 'docentes',
    titulo: 'Para colegios y docentes',
    resumen: 'Cómo difundir las rutas verificadas en tu institución.',
    icono: 'school-outline',
    secciones: [
      {
        pasos: [
          'Imprime el código QR de tu institución (sección Colegios) y ubícalo en carteleras y salones.',
          'Publica actividades de bienestar para que los estudiantes las encuentren junto al directorio.',
          'Comparte esta app como fuente de información verificada, no como un servicio de salud.',
          'No recolectes información personal o de salud de los estudiantes a través de la app: no está diseñada para eso.',
        ],
      },
    ],
    fuente: 'Contenido del equipo VibeCheck.',
    validada: true,
    fechaRevision: '2026-10-21',
  },
  {
    id: 'actividades',
    titulo: 'Actividades de bienestar',
    resumen: 'Encuentra lo que publican colegios y universidades.',
    icono: 'calendar-outline',
    secciones: [
      {
        parrafos: [
          'Las instituciones publican sus actividades de bienestar en la sección Colegios. Escanea el QR de tu institución o escribe su código.',
        ],
      },
    ],
    fuente: 'Contenido del equipo VibeCheck.',
    validada: true,
    fechaRevision: '2026-10-21',
  },
  {
    id: 'sobre-la-app',
    titulo: 'Qué es y qué no es esta app',
    resumen: 'Límites, fuentes y privacidad, en claro.',
    icono: 'information-circle-outline',
    secciones: [
      {
        titulo: 'Qué hace',
        pasos: [
          'Te ayuda a encontrar servicios y canales institucionales verificados.',
          'Indica qué servicio puede orientar tu consulta, según lo que buscas.',
          'Muestra la fuente oficial y la fecha en que se verificó cada dato.',
        ],
      },
      {
        titulo: 'Qué NO hace',
        pasos: [
          'No diagnostica, no recomienda tratamientos y no evalúa cómo estás.',
          'No es un servicio de salud ni reemplaza a un profesional.',
          'No muestra teléfonos que no estén verificados con fuente y fecha.',
        ],
      },
      {
        titulo: 'Tu privacidad',
        pasos: [
          'No pedimos registro, nombre ni datos personales.',
          'No guardamos tus respuestas de la ruta guiada.',
          'Solo contamos de forma anónima cuántas veces se usa cada botón, para mejorar el directorio.',
        ],
      },
    ],
    fuente: 'Equipo VibeCheck · Prototipo TRL 4 con datos sintéticos (Hackathon Villavicencio 2026).',
    validada: true,
    fechaRevision: '2026-10-21',
  },
];

export const guiaPorId = (id: string) => GUIAS.find((g) => g.id === id);

export function textoParaVoz(g: Guia) {
  const partes = [g.titulo, g.resumen];
  for (const s of g.secciones) {
    if (s.titulo) partes.push(s.titulo);
    partes.push(...(s.parrafos ?? []), ...(s.pasos ?? []));
  }
  partes.push(...(g.frases ?? []));
  return partes.join('. ');
}
