import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import AxolotlCompanion from '@/components/axolotl-companion';
import { ServicioCard } from '@/components/servicio-card';
import { Enlace, Estado, FilaLista, Icono, Lista, Pantalla, Seccion, useEsAncho } from '@/components/ui';
import { C, E, R, T } from '@/constants/theme';
import { obtenerServicios, type Servicio } from '@/lib/api';

export default function Inicio() {
  const router = useRouter();
  const amplio = useEsAncho();
  const [abiertos, setAbiertos] = useState<Servicio[] | null>(null);

  useEffect(() => {
    obtenerServicios()
      .then(({ servicios }) =>
        setAbiertos(servicios.filter((s) => s.abiertoAhora && !s.contactoOculto && !s.esDemo).slice(0, 2))
      )
      .catch(() => setAbiertos([]));
  }, []);

  const guia = (id: string) => () => router.push({ pathname: '/guias', params: { id } });

  return (
    <Pantalla ancho={1120}>
      {/* Bloque principal con el compañero de prevención a un lado */}
      <View style={[styles.topSplit, amplio && styles.topSplitAmplio]}>
        <View style={[styles.hero, amplio && styles.heroAmplio]}>
          <View style={styles.acento} />
          <Text style={styles.kicker}>Villavicencio · jóvenes de 18 a 28 años</Text>
          <Text style={[T.display, amplio && { fontSize: 38, lineHeight: 46 }]} accessibilityRole="header">
            Encuentra el apoyo correcto, con información verificada.
          </Text>
          <Text style={[T.secundario, { fontSize: 17, lineHeight: 26, maxWidth: 560 }]}>
            Te mostramos qué servicio puede orientarte, con su fuente oficial y la fecha en que se verificó. No te
            diagnosticamos ni evaluamos cómo estás.
          </Text>
          <Pressable
            onPress={() => router.push('/ruta')}
            style={({ pressed }) => [styles.cta, pressed && { backgroundColor: C.violetaHover }]}
            accessibilityRole="button"
            accessibilityLabel="Empezar la ruta guiada de tres preguntas">
            <Text style={styles.ctaTexto}>Empezar ruta en 3 toques</Text>
            <Icono nombre="arrow-forward" color={C.textoInverso} />
          </Pressable>
          <View style={styles.garantias}>
            <Estado icono="person-outline" texto="Sin registro" color={C.textoSecundario} />
            <Estado icono="lock-closed-outline" texto="No guardamos tus respuestas" color={C.textoSecundario} />
          </View>
        </View>

        <View style={[styles.companionSide, amplio && styles.companionSideAmplio]}>
          <AxolotlCompanion />
        </View>
      </View>

      {/* Accesos secundarios, discretos */}
      <Seccion titulo="También puede servirte">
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
      </Seccion>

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
        <View style={{ flex: 1, gap: E.xs }}>
          <Text style={T.cuerpoFuerte}>¿Cómo verificamos?</Text>
          <Text style={T.nota}>
            Cada dato muestra su fuente y fecha. Si pasan más de 90 días sin confirmarlo o no tiene fuente, ocultamos el
            teléfono hasta revisarlo.
          </Text>
          <Enlace texto="Qué es y qué no es esta app" onPress={guia('sobre-la-app')} />
        </View>
        <View style={{ flex: 1, gap: E.xs }}>
          <Text style={T.cuerpoFuerte}>¿Eres de un colegio o universidad?</Text>
          <Text style={T.nota}>Publica actividades de bienestar y descarga el QR para tu cartelera.</Text>
          <Enlace texto="Ir a Colegios" onPress={() => router.push('/colegio')} />
        </View>
      </View>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  topSplit: {
    gap: E.xl,
  },
  topSplitAmplio: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: E.xxl,
  },
  hero: { flex: 1, gap: E.l, paddingVertical: E.l },
  heroAmplio: { paddingVertical: E.xl, gap: E.xl },
  companionSide: { width: '100%' },
  companionSideAmplio: { width: 420 },
  acento: { width: 40, height: 4, borderRadius: 2, backgroundColor: C.menta },
  kicker: { ...T.notaFuerte, color: C.violeta, letterSpacing: 0.2 },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: E.s,
    alignSelf: 'flex-start',
    backgroundColor: C.violeta,
    minHeight: 56,
    paddingHorizontal: E.xl,
    borderRadius: R.m,
    marginTop: E.s,
  },
  ctaTexto: { fontSize: 17, fontWeight: '700', color: C.textoInverso },
  garantias: { flexDirection: 'row', flexWrap: 'wrap', columnGap: E.l, rowGap: E.xs },
  grid: { gap: E.l },
  franja: {
    gap: E.xl,
    paddingTop: E.xl,
    borderTopWidth: 1,
    borderTopColor: C.borde,
  },
});
