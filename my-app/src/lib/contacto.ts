import { Alert, Linking, Platform } from 'react-native';

import { api, type Servicio } from '@/lib/api';

export const MENSAJE_WHATSAPP = 'Hola, quiero recibir orientación. ¿Me pueden ayudar?';

function avisar(titulo: string, mensaje: string) {
  if (Platform.OS === 'web') {
    window.alert(`${titulo}\n\n${mensaje}`);
  } else {
    Alert.alert(titulo, mensaje);
  }
}

/** Los servicios [Demo] tienen números ficticios: nunca se marcan. */
function bloquearDemo(s: Pick<Servicio, 'esDemo'>) {
  if (!s.esDemo) return false;
  avisar('Número ficticio', 'Este es un servicio de demostración con datos sintéticos. No se realiza la llamada.');
  return true;
}

export async function llamar(s: Pick<Servicio, 'id' | 'telefono' | 'esDemo'>) {
  if (!s.telefono || bloquearDemo(s)) return;
  api.evento('Llamar', s.id > 0 ? s.id : undefined);
  await Linking.openURL(`tel:${s.telefono}`);
}

export async function escribirWhatsApp(
  s: Pick<Servicio, 'id' | 'whatsApp' | 'esDemo'>,
  mensaje: string = MENSAJE_WHATSAPP
) {
  if (!s.whatsApp || bloquearDemo(s)) return;
  api.evento('WhatsApp', s.id > 0 ? s.id : undefined);
  await Linking.openURL(`https://wa.me/${s.whatsApp}?text=${encodeURIComponent(mensaje)}`);
}

export function formatearTelefono(t: string) {
  const d = t.replace(/\D/g, '');
  if (d.length === 10 && d.startsWith('3')) return `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`;
  if (d.length === 12 && d.startsWith('018000')) return `01 8000 ${d.slice(6, 9)} ${d.slice(9)}`;
  if (d.length === 10 && d.startsWith('60')) return `(${d.slice(0, 3)}) ${d.slice(3, 6)} ${d.slice(6)}`;
  return t;
}

export function formatearFecha(iso: string | null) {
  if (!iso) return 'sin fecha';
  const [a, m, d] = iso.slice(0, 10).split('-').map(Number);
  const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  return `${d} ${meses[m - 1]} ${a}`;
}
