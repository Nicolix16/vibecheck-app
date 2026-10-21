import * as Speech from 'expo-speech';
import { Platform } from 'react-native';
import type { useRouter } from 'expo-router';

import { api } from '@/lib/api';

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

/**
 * Salida rápida: abandona la app sin dejar la página en el historial.
 * En web reemplaza la URL por una búsqueda neutral; en el celular abre una pantalla neutra.
 */
export function salidaRapida(router: ReturnType<typeof useRouter>) {
  detenerVoz();
  api.evento('SalidaRapida');
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.location.replace('https://www.google.com/search?q=clima+villavicencio');
    return;
  }
  router.replace('/neutral');
}
