/**
 * Contenido fijo de VibeBot para quitar la pena de pedir ayuda
 * (redefinicion_vibecheck.md: Idea 1 "Guion Rompehielo" e Idea 4 "Mitos vs. Realidad").
 * Vive en la app para que se muestre incluso sin conexión con el servidor.
 */

export const TITULO_GUION = '¿No sabes qué decir al llamar? Lee esto';

export const GUION_ROMPEHIELO =
  'Hola, es la primera vez que llamo. Me siento muy abrumado con mis estudios/mi semana y no sé bien por dónde empezar, ¿me pueden orientar?';

export const TITULO_MITOS = 'Mitos vs. realidad de llamar a una línea de escucha';

export type MitoRealidad = { mito: string; realidad: string };

export const MITOS: MitoRealidad[] = [
  {
    mito: 'Le van a avisar a mis papás o a mi facultad.',
    realidad: 'Es 100% confidencial.',
  },
  {
    mito: 'Solo debo llamar si tengo una emergencia extrema.',
    realidad: 'Puedes llamar por estrés académico, insomnio, tristeza o ansiedad antes de que crezca.',
  },
  {
    mito: 'Me van a cobrar o pedir EPS.',
    realidad: 'Las líneas públicas son gratuitas para todos.',
  },
];
