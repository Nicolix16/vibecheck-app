import * as Speech from 'expo-speech';

/** Lectura en voz alta para quien prefiere escuchar en vez de leer. */
export async function leerEnVoz(texto: string) {
  if (await Speech.isSpeakingAsync()) {
    Speech.stop();
    return;
  }
  Speech.speak(texto, { language: 'es-CO', rate: 0.95 });
}

export function detenerVoz() {
  Speech.stop();
}

