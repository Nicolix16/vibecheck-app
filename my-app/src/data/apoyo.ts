/**
 * Contenido fijo del asistente (Ajo) para quitar la pena de pedir ayuda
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
    realidad: 'Tú decides qué contar, y puedes preguntar al inicio cómo manejan tu información antes de hablar.',
  },
  {
    mito: 'Solo debo llamar si tengo una emergencia extrema.',
    realidad: 'Son líneas de orientación: no necesitas estar en una emergencia para llamar. Si dudas, pregunta si te pueden ayudar con lo que buscas.',
  },
  {
    mito: 'Me van a cobrar o pedir EPS.',
    realidad: 'Llamar a una línea de orientación no es una cita médica: no tienes que tramitar nada antes. Las líneas 01 8000 no tienen costo; en las demás, pregunta al inicio.',
  },
];
