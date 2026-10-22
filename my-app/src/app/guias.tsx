import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Ajo } from '@/components/ajo';
import { Boton, Encabezado, Estado, FilaLista, Lista, Pantalla } from '@/components/ui';
import { C, E, F, neo, R, T } from '@/constants/theme';
import { GUIAS, guiaPorId, textoParaVoz, type Guia } from '@/data/guias';
import { LINEAS_RESPALDO } from '@/data/lineas-respaldo';
import { detenerVoz, leerEnVoz } from '@/lib/accesibilidad';
import { api } from '@/lib/api';
import { escribirWhatsApp, formatearFecha } from '@/lib/contacto';

export default function Guias() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const guia = id ? guiaPorId(id) : undefined;

  useEffect(() => {
    if (guia) api.evento('GuiaVista');
    return detenerVoz;
  }, [guia]);

  if (guia) return <DetalleGuia guia={guia} onVolver={() => router.setParams({ id: '' })} />;

  return (
    <Pantalla ancho={880}>
      <Encabezado titulo="Guías" subtitulo="Información para dar el primer paso con menos dudas. No son protocolos clínicos." />
      <Lista>
        {GUIAS.map((g) => (
          <FilaLista key={g.id} icono={g.icono} titulo={g.titulo} descripcion={g.resumen} onPress={() => router.setParams({ id: g.id })} />
        ))}
      </Lista>
    </Pantalla>
  );
}

function DetalleGuia({ guia, onVolver }: { guia: Guia; onVolver: () => void }) {
  const [copiada, setCopiada] = useState<string | null>(null);
  const yoTeEscucho = LINEAS_RESPALDO.find((l) => l.whatsApp)!;

  async function copiar(f: string) {
    await Clipboard.setStringAsync(f);
    setCopiada(f);
    setTimeout(() => setCopiada(null), 2000);
  }

  return (
    <Pantalla ancho={880}>
      <View style={{ gap: E.l }}>
        <Boton texto="Todas las guías" icono="arrow-back" variante="fantasma" pequeno onPress={onVolver} style={{ alignSelf: 'flex-start', marginLeft: -E.m }} />
        <View style={{ gap: E.s }}>
          <Text style={T.titulo} accessibilityRole="header">
            {guia.titulo}
          </Text>
          <Text style={T.secundario}>{guia.resumen}</Text>
        </View>
        <View style={styles.meta}>
          {guia.validada ? (
            <Estado icono="checkmark-circle" texto="Contenido revisado" color={C.exito} />
          ) : (
            <Estado icono="time" texto="Borrador pendiente de validación institucional" color={C.alerta} />
          )}
          <Boton texto="Escuchar" icono="volume-medium-outline" variante="fantasma" pequeno onPress={() => leerEnVoz(textoParaVoz(guia))} />
        </View>
      </View>

      {guia.id === 'que-pasa-cuando-llamo' && (
        <Ajo momento="explicando" mensaje="Llamar es más sencillo de lo que parece. Te cuento cómo funciona, paso a paso." />
      )}

      <View style={styles.lectura}>
        {guia.secciones.map((s, i) => (
          <View key={i} style={{ gap: E.m }}>
            {s.titulo && (
              <Text style={T.subtitulo} accessibilityRole="header">
                {s.titulo}
              </Text>
            )}
            {s.parrafos?.map((p) => (
              <Text key={p} style={styles.parrafo}>
                {p}
              </Text>
            ))}
            {s.pasos?.map((p, n) => (
              <View key={p} style={styles.paso}>
                <Text style={styles.pasoNum}>{n + 1}</Text>
                <Text style={[styles.parrafo, { flex: 1 }]}>{p}</Text>
              </View>
            ))}
          </View>
        ))}
      </View>

      {guia.frases && (
        <Lista>
          {guia.frases.map((f) => (
            <View key={f} style={styles.frase}>
              <Text style={[styles.parrafo, { flex: 1, minWidth: 220 }]}>“{f}”</Text>
              <View style={styles.fraseAcciones}>
                <Boton
                  texto={copiada === f ? 'Copiada' : 'Copiar'}
                  icono={copiada === f ? 'checkmark' : 'copy-outline'}
                  variante="secundario"
                  pequeno
                  onPress={() => copiar(f)}
                />
                <Boton
                  texto="WhatsApp"
                  icono="logo-whatsapp"
                  colorIcono={C.whatsapp}
                  variante="secundario"
                  pequeno
                  etiqueta={`Enviar por WhatsApp a Yo Te Escucho: ${f}`}
                  onPress={() => escribirWhatsApp(yoTeEscucho, f)}
                />
              </View>
            </View>
          ))}
        </Lista>
      )}
      {guia.frases && <Text style={T.nota}>El botón de WhatsApp abre un mensaje a Yo Te Escucho Villavicencio con la frase escrita.</Text>}

      <Text style={[T.nota, { color: C.textoTenue }]}>
        Fuente: {guia.fuente} · Revisión: {formatearFecha(guia.fechaRevision)}
      </Text>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: E.s },
  lectura: { ...neo(), padding: E.xl, gap: E.xl },
  parrafo: { fontSize: 15, lineHeight: 22, fontFamily: F.texto, color: C.texto },
  paso: { flexDirection: 'row', gap: E.m, alignItems: 'flex-start' },
  pasoNum: {
    width: 26,
    height: 26,
    borderRadius: R.pill,
    backgroundColor: C.lavanda,
    borderWidth: 2,
    borderColor: C.tinta,
    color: C.tinta,
    textAlign: 'center',
    lineHeight: 18,
    fontSize: 13,
    fontFamily: F.textoFuerte,
    overflow: 'hidden',
    marginTop: 0,
  },
  frase: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: E.m, padding: E.l },
  fraseAcciones: { flexDirection: 'row', gap: E.s },
});
