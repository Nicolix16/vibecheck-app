import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { entrada, salida } from '@/components/animacion';
import { Icono, type NombreIcono } from '@/components/ui';
import { C, E, F, T } from '@/constants/theme';
import { formatearFecha } from '@/lib/contacto';

/**
 * Salvaguarda del reto: ningún teléfono se muestra sin fuente oficial y fecha.
 * Para no recargar la interfaz se muestra una versión corta ("MinSalud · 19 oct 2026")
 * y el detalle completo queda a un toque.
 */
export function fuenteCorta(nombre: string, esDemo = false): string {
  if (esDemo) return 'Dato de prueba';
  if (nombre.startsWith('Pendiente')) return 'Sin fuente oficial';
  if (nombre.includes('MinSalud')) return 'MinSalud';
  const sinParentesis = nombre.replace(/\s*\(.*\)\s*/g, ' ').trim();
  const partes = sinParentesis.split(/\s+[–-]\s+/);
  const corta = partes[partes.length - 1].trim();
  return corta.length > 32 ? `${corta.slice(0, 30).trim()}…` : corta;
}

function iconoFuente(nombre: string, esDemo: boolean): NombreIcono {
  if (esDemo) return 'flask-outline';
  if (nombre.startsWith('Pendiente')) return 'help-circle-outline';
  return 'shield-checkmark-outline';
}

export function Fuente({
  nombre,
  fecha,
  url,
  esDemo = false,
  verificadoPor,
  corta,
  prefijoFecha = 'Verificado',
}: {
  nombre: string;
  fecha?: string | null;
  url?: string | null;
  esDemo?: boolean;
  verificadoPor?: string | null;
  /** Texto corto explícito (si no, se deriva del nombre). */
  corta?: string;
  prefijoFecha?: string;
}) {
  const [abierta, setAbierta] = useState(false);
  const resumen = [corta ?? fuenteCorta(nombre, esDemo), fecha ? formatearFecha(fecha) : null].filter(Boolean).join(' · ');

  return (
    <View style={styles.contenedor}>
      <Pressable
        onPress={() => setAbierta(!abierta)}
        accessibilityRole="button"
        accessibilityState={{ expanded: abierta }}
        accessibilityLabel={`Fuente: ${nombre}${fecha ? `. ${prefijoFecha}: ${formatearFecha(fecha)}` : ''}. Toca para ${abierta ? 'ocultar' : 'ver'} el detalle`}
        hitSlop={6}
        style={styles.fila}>
        <Icono nombre={iconoFuente(nombre, esDemo)} tam={14} color={C.textoSecundario} />
        <Text style={styles.resumen} numberOfLines={1}>
          {resumen}
        </Text>
        <Icono nombre={abierta ? 'chevron-up' : 'chevron-down'} tam={12} color={C.textoTenue} />
      </Pressable>
      {abierta && (
        <Animated.View entering={entrada('abajo', 0, 200)} exiting={salida} style={styles.detalle}>
          <Text style={T.nota}>Fuente: {nombre}</Text>
          {fecha && (
            <Text style={T.nota}>
              {prefijoFecha}: {formatearFecha(fecha)}
              {verificadoPor ? ` · por ${verificadoPor}` : ''}
            </Text>
          )}
          {url && (
            <Text style={styles.enlace} onPress={() => Linking.openURL(url)} accessibilityRole="link">
              Abrir la fuente
            </Text>
          )}
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flexShrink: 1, gap: E.xs },
  fila: { flexDirection: 'row', alignItems: 'center', gap: E.xs, alignSelf: 'flex-start', minHeight: 32 },
  resumen: { fontSize: 13, lineHeight: 18, fontFamily: F.textoMedio, color: C.textoSecundario, flexShrink: 1 },
  detalle: { gap: 2, paddingLeft: E.l + 4 },
  enlace: { fontSize: 13, fontFamily: F.textoFuerte, color: C.violeta },
});
