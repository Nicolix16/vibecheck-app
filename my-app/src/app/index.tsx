import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import AxolotlCompanion from '@/components/axolotl-companion';
import { ServicioCard } from '@/components/servicio-card';
import { Enlace, Estado, FilaLista, Icono, Lista, Pantalla, Seccion, useEsAncho } from '@/components/ui';
import { C, E, F, hundido, N, neo, R, T } from '@/constants/theme';
import { LINEAS_RESPALDO } from '@/data/lineas-respaldo';
import { obtenerServicios, type Servicio } from '@/lib/api';
import { formatearFecha, formatearTelefono, llamar } from '@/lib/contacto';

/** Registro de ánimo: usa los mismos ids que ya entiende AxolotlCompanion (prop syncedMoodId). */
const ANIMOS = [
  { id: 'feliz', texto: '¡Feliz!', sprite: require('@/assets/images/axolotl/feliz.png') },
  { id: 'estresado', texto: 'Estresado', sprite: require('@/assets/images/axolotl/estresado.png') },
  { id: 'cansado', texto: 'Cansado', sprite: require('@/assets/images/axolotl/durmiendo.png') },
  { id: 'emocionado', texto: 'Emocionado', sprite: require('@/assets/images/axolotl/emocionado.png') },
  { id: 'meh', texto: 'Meh', sprite: require('@/assets/images/axolotl/pensativo.png') },
];

/** Líneas 24/7 verificadas de la copia local (misma fuente que el backend). */
const LINEAS_DIRECTAS = [-2, -1].map((id) => LINEAS_RESPALDO.find((l) => l.id === id)!);

export default function Inicio() {
  const router = useRouter();
  const amplio = useEsAncho();
  const columnas = useEsAncho(1180); // panel lateral + dos columnas
  const [abiertos, setAbiertos] = useState<Servicio[] | null>(null);
  const [animo, setAnimo] = useState<string | undefined>(undefined);

  useEffect(() => {
    obtenerServicios()
      .then(({ servicios }) =>
        setAbiertos(servicios.filter((s) => s.abiertoAhora && !s.contactoOculto && !s.esDemo).slice(0, 2))
      )
      .catch(() => setAbiertos([]));
  }, []);

  const guia = (id: string) => () => router.push({ pathname: '/guias', params: { id } });

  return (
    <Pantalla ancho={1160}>
      {/* Fila principal: ajolote al centro, registro de ánimo y líneas a la derecha */}
      <View style={[styles.topSplit, columnas && styles.topSplitAmplio]}>
        <View style={[styles.companionSide, columnas && styles.companionSideAmplio]}>
          <AxolotlCompanion syncedMoodId={animo} />
        </View>

        <View style={[styles.lateral, columnas && { flex: 1, minWidth: 300 }]}>
          <View style={styles.widget}>
            <Text style={styles.widgetTitulo} accessibilityRole="header">
              ¿Cómo te sientes hoy?
            </Text>
            <View style={styles.animos} accessibilityRole="radiogroup">
              {ANIMOS.map((m) => {
                const sel = animo === m.id;
                return (
                  <Pressable
                    key={m.id}
                    onPress={() => setAnimo(m.id)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: sel }}
                    accessibilityLabel={m.texto}
                    style={({ pressed }) => [styles.animo, sel && styles.animoSel, pressed && hundido]}>
                    <Image source={m.sprite} style={styles.animoSprite} contentFit="contain" />
                    <Text style={styles.animoTexto}>{m.texto}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={[styles.widget, { flexGrow: 1 }]}>
            <Text style={styles.widgetTitulo} accessibilityRole="header">
              Líneas de Apoyo Directas
            </Text>
            {LINEAS_DIRECTAS.map((l) => (
              <View key={l.id} style={styles.linea}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.lineaNombre}>{l.nombre}</Text>
                  <Text style={styles.lineaTel}>{formatearTelefono(l.telefono!)}</Text>
                </View>
                <Pressable
                  onPress={() => llamar(l)}
                  accessibilityRole="button"
                  accessibilityLabel={`Llamar a ${l.nombre}`}
                  style={({ pressed }) => [styles.llamar, pressed && hundido]}>
                  <Text style={styles.llamarTexto}>Llamar</Text>
                </Pressable>
              </View>
            ))}
            <Text style={T.nota}>
              Fuente: MinSalud / Alcaldía de Villavicencio.{'\n'}Verificado:{' '}
              {formatearFecha(LINEAS_DIRECTAS[0].fechaVerificacion!)}
            </Text>
          </View>
        </View>
      </View>

      {/* Fila inferior: rutas verificadas y guías rápidas */}
      <View style={[styles.topSplit, amplio && styles.topSplitAmplio]}>
        <View style={[styles.bloque, { backgroundColor: C.amarillo }, amplio && { flex: 1 }]}>
          <Text style={styles.bloqueTitulo} accessibilityRole="header">
            Rutas Verificadas
          </Text>
          <Text style={styles.kicker}>Villavicencio · jóvenes de 18 a 28 años</Text>
          <Text style={[T.subtitulo, { fontSize: 16, lineHeight: 21 }]}>Encuentra el apoyo correcto, con información verificada.</Text>
          <Text style={[T.cuerpo, { maxWidth: 560 }]}>
            Te mostramos qué servicio puede orientarte, con su fuente oficial y la fecha en que se verificó. No te
            diagnosticamos ni evaluamos cómo estás.
          </Text>
          <Pressable
            onPress={() => router.push('/ruta')}
            style={({ pressed }) => [styles.cta, pressed && { backgroundColor: C.violetaHover }, pressed && hundido]}
            accessibilityRole="button"
            accessibilityLabel="Empezar la ruta guiada de tres preguntas">
            <Text style={styles.ctaTexto}>Empezar ruta en 3 toques</Text>
            <Icono nombre="arrow-forward" color={C.textoInverso} />
          </Pressable>
          <View style={styles.garantias}>
            <Estado icono="person-outline" texto="Sin registro" color={C.texto} />
            <Estado icono="lock-closed-outline" texto="No guardamos tus respuestas" color={C.texto} />
          </View>
        </View>

        <View style={[styles.bloque, { backgroundColor: C.celeste }, amplio && { flex: 1 }]}>
          <Text style={styles.bloqueTitulo} accessibilityRole="header">
            Guías Rápidas
          </Text>
          <Lista>
            <FilaLista
              icono="people-outline"
              titulo="Es para un amigo"
              descripcion="Cómo buscar orientación cuando te preocupa otra persona"
              onPress={guia('acompanar-amigo')}
            />
            <FilaLista
              icono="call-outline"
              titulo="¿Qué pasa cuando llamo?"
              descripcion="Lo que puedes esperar antes de dar el primer paso"
              onPress={guia('que-pasa-cuando-llamo')}
            />
            <FilaLista
              icono="chatbubble-outline"
              titulo="No sé qué decir"
              descripcion="Frases para empezar una llamada o un WhatsApp"
              onPress={guia('que-decir')}
            />
          </Lista>
        </View>
      </View>

      {abiertos && abiertos.length > 0 && (
        <Seccion titulo="Abierto ahora" accion={<Enlace texto="Ver directorio" onPress={() => router.push('/directorio')} />}>
          <View style={[styles.grid, amplio && { flexDirection: 'row' }]}>
            {abiertos.map((s) => (
              <View key={s.id} style={{ flex: 1 }}>
                <ServicioCard s={s} compacto />
              </View>
            ))}
          </View>
        </Seccion>
      )}

      <View style={[styles.franja, amplio && { flexDirection: 'row' }]}>
        <View style={[styles.franjaTarjeta, { backgroundColor: C.superficie }, amplio && { flex: 1 }]}>
          <Text style={styles.franjaTitulo}>¿Cómo verificamos?</Text>
          <Text style={[T.nota, { color: C.texto }]}>
            Cada dato muestra su fuente y fecha. Si pasan más de 90 días sin confirmarlo o no tiene fuente, ocultamos el
            teléfono hasta revisarlo.
          </Text>
          <Enlace texto="Qué es y qué no es esta app" onPress={guia('sobre-la-app')} />
        </View>
        <View style={[styles.franjaTarjeta, { backgroundColor: C.lavanda }, amplio && { flex: 1 }]}>
          <Text style={styles.franjaTitulo}>¿Eres de un colegio o universidad?</Text>
          <Text style={[T.nota, { color: C.texto }]}>Publica actividades de bienestar y descarga el QR para tu cartelera.</Text>
          <Enlace texto="Ir a Colegios" onPress={() => router.push('/colegio')} />
        </View>
      </View>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  topSplit: { gap: E.xl },
  topSplitAmplio: { flexDirection: 'row', alignItems: 'stretch', gap: E.xl },
  companionSide: { width: '100%' },
  // En escritorio la tarjeta del ajolote ocupa todo el alto de la fila (igual que la columna derecha).
  companionSideAmplio: { width: 'auto', flex: 1.7 },
  lateral: { gap: E.xl },
  widget: { ...neo(), padding: E.xl, gap: E.l },
  widgetTitulo: { fontSize: 17, lineHeight: 23, fontFamily: F.titulo, color: C.tinta },
  animos: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: E.m },
  // Cada emoción es una cajita neobrutalista propia, con aspecto de botón.
  animo: {
    ...neo('#FFFFFF', N.sombraS, R.m),
    borderWidth: N.bordeS,
    flexBasis: '28%',
    flexGrow: 1,
    minWidth: 86,
    maxWidth: 140,
    alignItems: 'center',
    gap: E.xs,
    paddingVertical: E.s + 2,
    paddingHorizontal: E.xs,
  },
  animoSel: { backgroundColor: C.lavanda, boxShadow: N.sombraM },
  animoSprite: { width: 48, height: 40 },
  animoTexto: { fontSize: 14, fontFamily: F.textoFuerte, color: C.tinta, textAlign: 'center' },
  linea: { flexDirection: 'row', alignItems: 'center', gap: E.m },
  lineaNombre: { fontSize: 15, lineHeight: 18, fontFamily: F.textoFuerte, color: C.tinta },
  lineaTel: { fontSize: 14, fontFamily: F.textoMedio, color: C.textoSecundario },
  llamar: {
    ...neo(C.violeta, N.sombraM, R.m),
    borderWidth: N.bordeS,
    minHeight: 39,
    paddingHorizontal: E.l + 2,
    justifyContent: 'center',
  },
  llamarTexto: { fontSize: 15, fontFamily: F.textoFuerte, color: C.textoInverso },
  bloque: { ...neo(), padding: E.xl, gap: E.m },
  bloqueTitulo: { fontSize: 19, lineHeight: 25, fontFamily: F.titulo, color: C.tinta },
  kicker: { ...T.notaFuerte, color: C.violeta, letterSpacing: 0.2, fontSize: 14 },
  cta: {
    ...neo(C.violeta, N.sombraM, R.m),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: E.s,
    alignSelf: 'stretch',
    minHeight: 42,
    paddingHorizontal: E.xl,
    marginTop: E.xs,
  },
  ctaTexto: { fontSize: 16, fontFamily: F.textoFuerte, color: C.textoInverso },
  garantias: { flexDirection: 'row', flexWrap: 'wrap', columnGap: E.l, rowGap: E.xs },
  grid: { gap: E.xl },
  franja: { gap: E.xl },
  franjaTarjeta: { ...neo(), padding: E.xl, gap: E.s },
  franjaTitulo: { fontSize: 18, lineHeight: 23, fontFamily: F.titulo, color: C.tinta },
});
