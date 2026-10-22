import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Boton, Desplegable, Icono } from '@/components/ui';
import { C, E, R, T } from '@/constants/theme';
import { GUION_ROMPEHIELO, MITOS, TITULO_GUION, TITULO_MITOS } from '@/data/apoyo';
import type { Servicio } from '@/lib/api';
import { leerEnVoz } from '@/lib/accesibilidad';
import { escribirWhatsApp } from '@/lib/contacto';

/**
 * Idea 1 – "Guion Rompehielo": frase lista para leer en voz alta o enviar por WhatsApp.
 * `whatsApp` es la línea a la que se envía el guion (la primera verificada con WhatsApp).
 */
export function GuionRompehielo({ whatsApp, inicial = false }: { whatsApp?: Servicio; inicial?: boolean }) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    await Clipboard.setStringAsync(GUION_ROMPEHIELO);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  }

  return (
    <View style={styles.caja}>
      <Desplegable titulo={TITULO_GUION} inicial={inicial}>
        <View style={{ gap: E.m }}>
          <View style={styles.cita}>
            <Text style={[T.cuerpo, { fontStyle: 'italic' }]}>«{GUION_ROMPEHIELO}»</Text>
          </View>
          <View style={styles.acciones}>
            <Boton
              texto={copiado ? 'Copiado' : 'Copiar'}
              icono={copiado ? 'checkmark' : 'copy-outline'}
              variante="secundario"
              pequeno
              onPress={copiar}
              etiqueta="Copiar el guion"
            />
            <Boton
              texto="Escuchar"
              icono="volume-medium-outline"
              variante="secundario"
              pequeno
              onPress={() => leerEnVoz(GUION_ROMPEHIELO)}
              etiqueta="Escuchar el guion"
            />
            {whatsApp?.whatsApp && (
              <Boton
                texto="Enviar por WhatsApp"
                icono="logo-whatsapp"
                pequeno
                onPress={() => escribirWhatsApp(whatsApp, GUION_ROMPEHIELO)}
                etiqueta={`Enviar el guion por WhatsApp a ${whatsApp.nombre}`}
              />
            )}
          </View>
        </View>
      </Desplegable>
    </View>
  );
}

/** Idea 4 – "Mitos vs. Realidad" de llamar a una línea de escucha. */
export function MitosRealidad({ inicial = false }: { inicial?: boolean }) {
  return (
    <View style={styles.caja}>
      <Desplegable titulo={TITULO_MITOS} inicial={inicial}>
        <View style={{ gap: E.m }}>
          {MITOS.map((m) => (
            <View key={m.mito} style={{ gap: E.xs }}>
              <View style={styles.fila}>
                <Icono nombre="close-circle" tam={18} color={C.peligro} />
                <Text style={[T.cuerpo, { flex: 1 }]}>
                  <Text style={T.cuerpoFuerte}>Mito: </Text>
                  {m.mito}
                </Text>
              </View>
              <View style={styles.fila}>
                <Icono nombre="checkmark-circle" tam={18} color={C.exito} />
                <Text style={[T.cuerpo, { flex: 1 }]}>
                  <Text style={T.cuerpoFuerte}>Realidad: </Text>
                  {m.realidad}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </Desplegable>
    </View>
  );
}

const styles = StyleSheet.create({
  caja: {
    backgroundColor: C.superficie,
    borderWidth: 1,
    borderColor: C.borde,
    borderRadius: R.l,
    paddingHorizontal: E.l,
    paddingVertical: E.s,
  },
  cita: {
    backgroundColor: C.violetaSuave,
    borderRadius: R.m,
    padding: E.m,
    borderLeftWidth: 3,
    borderLeftColor: C.violeta,
  },
  acciones: { flexDirection: 'row', flexWrap: 'wrap', gap: E.s },
  fila: { flexDirection: 'row', alignItems: 'flex-start', gap: E.s },
});
