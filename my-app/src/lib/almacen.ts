/**
 * Almacenamiento local mínimo (solo web: localStorage; en nativo, memoria).
 * Se usa únicamente para la copia sin conexión del directorio público y la
 * clave del verificador durante la sesión. Nunca guarda datos de la persona.
 */
const memoria: Record<string, string> = {};

function disponible(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  } catch {
    // almacenamiento bloqueado (modo privado, etc.)
  }
  return null;
}

export const almacen = {
  leer(clave: string): string | null {
    try {
      return disponible()?.getItem(clave) ?? memoria[clave] ?? null;
    } catch {
      return memoria[clave] ?? null;
    }
  },
  guardar(clave: string, valor: string) {
    memoria[clave] = valor;
    try {
      disponible()?.setItem(clave, valor);
    } catch {
      // ignorar
    }
  },
  borrar(clave: string) {
    delete memoria[clave];
    try {
      disponible()?.removeItem(clave);
    } catch {
      // ignorar
    }
  },
};
