import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Ajo } from '@/components/ajo';
import { Fuente } from '@/components/fuente';
import { useEspacio } from '@/context/espacio';
import { Boton, Enlace, Estado, FilaLista, Icono, Lista, Pantalla, useEsAncho } from '@/components/ui';
import { C, E, F, hundido, N, neo, R, T } from '@/constants/theme';
import { LINEAS_RESPALDO } from '@/data/lineas-respaldo';
import { api, type Servicio } from '@/lib/api';
import { formatearTelefono, llamar } from '@/lib/contacto';

/** Copia local (misma fuente que el backend) mientras responde la API o si no hay conexión. */
const RESPALDO = [-2, -1].map((id) => LINEAS_RESPALDO.find((l) => l.id === id)!);

export default function Inicio() {
  const router = useRouter();
  const amplio = useEsAncho();
  const heroEnFila = useEsAncho(1100); // panel lateral + texto y Ajo lado a lado
  const [lineas, setLineas] = useState<Servicio[]>(RESPALDO);
  const espacio = useEspacio();

  useEffect(() => {
    // Las líneas 24/7 verificadas vienen del backend; si falla, se queda la copia local.
    api
      .siempreDisponibles()
      .then((l) => {
        const publicas = l.filter((s) => s.categoria !== 'BienestarInstitucional');
        const conTelefono = publicas.filter((s) => s.telefono && s.ciudad !== 'Nacional');
        const nacionales = publicas.filter((s) => s.telefono && s.ciudad === 'Nacional');
        const elegidas = [...conTelefono, ...nacionales].slice(0, 2);
        if (elegidas.length > 0) setLineas(elegidas);
      })
      .catch(() => undefined);
  }, []);

  const guia = (id: string) => () => router.push({ pathname: '/guias', params: { id } });

  return (
    <Pantalla ancho={1160}>
      {/* Bloque principal: un mensaje, una acción, y Ajo como guía */}
      <View style={[styles.hero, heroEnFila && styles.heroFila]}>
        <View style={[styles.heroTexto, heroEnFila && { flex: 1.5 }]}>
          {!heroEnFila && (
            <Ajo
              momento="saludo"
              tam={amplio ? 'm' : 's'}
              datosAlTocar
              mensaje="Hola, soy Ajo. No te pregunto cómo estás ni te diagnostico: te ayudo a encontrar a quién llamar."
            />
          )}
          <Text style={styles.kicker}>Villavicencio · jóvenes de 18 a 28 años</Text>
          <Text style={[T.display, amplio && { fontSize: 32, lineHeight: 38 }]} accessibilityRole="header">
            Encuentra el apoyo correcto, con información verificada.
          </Text>
          <Text style={[T.cuerpo, { fontSize: 16, lineHeight: 23, maxWidth: 560 }]}>
            Te mostramos qué servicio puede orientarte, con su fuente oficial y la fecha en que se verificó.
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
        {heroEnFila && (
          <View style={styles.heroAjo}>
            <Ajo
              vertical
              momento="saludo"
              tam="l"
              datosAlTocar
              mensaje="Hola, soy Ajo. No te pregunto cómo estás ni te diagnostico: te ayudo a encontrar a quién llamar."
            />
          </View>
        )}
      </View>

      {espacio.datos && (
        <Pressable
          onPress={() => router.push('/espacio')}
          accessibilityRole="link"
          accessibilityLabel={
            espacio.esInstitucion
              ? `Abrir el espacio de bienestar de ${espacio.datos.nombre}`
              : 'Ver eventos y actividades en Villavicencio'
          }
          style={({ pressed }) => [styles.espacio, pressed && hundido]}>
          <View style={styles.franjaIcono}>
            <Icono nombre={espacio.esInstitucion ? 'school-outline' : 'calendar-outline'} tam={22} color={C.tinta} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.tarjetaTitulo}>
              {espacio.esInstitucion ? `Espacio de ${espacio.datos.nombre}` : 'Eventos y bienestar en Villavicencio'}
            </Text>
            <Text style={[T.nota, { color: C.texto }]}>
              {espacio.esInstitucion
                ? `${espacio.datos.modulos.length} herramientas, líneas y actividades de tu institución.`
                : 'Talleres, agenda cultural y herramientas de bienestar en la ciudad.'}
            </Text>
          </View>
          <Icono nombre="arrow-forward" tam={20} color={C.tinta} />
        </Pressable>
      )}

      {/* Tres tarjetas compactas; se reacomodan solas según el ancho */}
      <View style={styles.tarjetas}>
        <View style={styles.tarjeta}>
          <View style={{ gap: 2 }}>
            <Text style={styles.tarjetaTitulo} accessibilityRole="header">
              Líneas de apoyo directas
            </Text>
            <Text style={T.nota}>Líneas de la Alcaldía y nacionales · 24/7. Te contesta una persona.</Text>
          </View>
          {lineas.map((l) => (
            <View key={l.id} style={styles.linea}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.lineaNombre}>{l.nombre}</Text>
                <Text style={styles.lineaTel}>
                  {formatearTelefono(l.telefono!)} · {l.entidad}
                </Text>
              </View>
              <Pressable
                onPress={() => llamar(l)}
                accessibilityRole="button"
                accessibilityLabel={`Llamar a ${l.nombre}`}
                style={({ pressed }) => [styles.llamar, pressed && hundido]}>
                <Icono nombre="call" tam={16} color={C.textoInverso} />
                <Text style={styles.llamarTexto}>Llamar</Text>
              </Pressable>
            </View>
          ))}
          <View style={styles.pie}>
            <Fuente nombre={lineas[0].fuenteNombre} fecha={lineas[0].fechaVerificacion} verificadoPor={lineas[0].verificadoPor} />
          </View>
        </View>

        <View style={[styles.tarjeta, { backgroundColor: C.celeste }]}>
          <Text style={styles.tarjetaTitulo} accessibilityRole="header">
            Antes de llamar
          </Text>
          <Lista>
            <FilaLista icono="people-outline" titulo="Es para un amigo" onPress={guia('acompanar-amigo')} />
            <FilaLista icono="call-outline" titulo="¿Qué pasa cuando llamo?" onPress={guia('que-pasa-cuando-llamo')} />
            <FilaLista icono="chatbubble-outline" titulo="No sé qué decir" onPress={guia('que-decir')} />
          </Lista>
        </View>

        <View style={[styles.tarjeta, { backgroundColor: C.amarillo }]}>
          <Text style={styles.tarjetaTitulo} accessibilityRole="header">
            ¿Cómo verificamos?
          </Text>
          <Ajo
            momento="cuidado"
            tam="s"
            mensaje="Cada dato tiene fuente y fecha. Si pasan más de 90 días sin confirmarlo, oculto el teléfono hasta revisarlo."
          />
          <View style={styles.pie}>
            <Enlace texto="Qué es y qué no es esta app" onPress={guia('sobre-la-app')} />
          </View>
        </View>
      </View>

      {/* Franja compacta para instituciones */}
      <View style={[styles.franja, amplio && styles.franjaFila]}>
        <View style={styles.franjaIcono}>
          <Icono nombre="school-outline" tam={22} color={C.tinta} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.tarjetaTitulo}>¿Trabajas en bienestar de un colegio o universidad?</Text>
          <Text style={[T.nota, { color: C.texto }]}>Activa herramientas para tus estudiantes, publica tus líneas y comparte tu QR.</Text>
        </View>
        <Boton texto="Panel para instituciones" icono="arrow-forward" variante="secundario" pequeno onPress={() => router.push('/colegio')} />
      </View>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  hero: { ...neo(C.rosaHero), padding: E.xl, gap: E.xl },
  heroFila: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: E.xxl, paddingVertical: E.xxl },
  heroTexto: { gap: E.m },
  heroAjo: { flex: 1, maxWidth: 340 },
  kicker: { ...T.notaFuerte, color: C.tinta, letterSpacing: 0.2, fontSize: 14 },
  cta: {
    ...neo(C.violeta, N.sombraM, R.m),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: E.s,
    alignSelf: 'flex-start',
    minHeight: 50,
    paddingHorizontal: E.xl,
    marginTop: E.xs,
  },
  ctaTexto: { fontSize: 17, fontFamily: F.textoFuerte, color: C.textoInverso },
  garantias: { flexDirection: 'row', flexWrap: 'wrap', columnGap: E.l, rowGap: E.xs },

  tarjetas: { flexDirection: 'row', flexWrap: 'wrap', gap: E.xl },
  tarjeta: { ...neo(), flexGrow: 1, flexBasis: 280, padding: E.xl, gap: E.m },
  tarjetaTitulo: { fontSize: 17, lineHeight: 23, fontFamily: F.titulo, color: C.tinta },
  /** Empuja el pie al fondo: si la tarjeta es más alta que su contenido, el espacio queda arriba del pie. */
  pie: { marginTop: 'auto' },
  linea: { flexDirection: 'row', alignItems: 'center', gap: E.m },
  lineaNombre: { fontSize: 15, lineHeight: 19, fontFamily: F.textoFuerte, color: C.tinta },
  lineaTel: { fontSize: 14, fontFamily: F.textoMedio, color: C.textoSecundario },
  llamar: {
    ...neo(C.violeta, N.sombraS, R.m),
    borderWidth: N.bordeS,
    flexDirection: 'row',
    alignItems: 'center',
    gap: E.xs,
    minHeight: 40,
    paddingHorizontal: E.m,
  },
  llamarTexto: { fontSize: 14, fontFamily: F.textoFuerte, color: C.textoInverso },

  espacio: { ...neo(C.celeste), flexDirection: 'row', alignItems: 'center', gap: E.m, paddingHorizontal: E.xl, paddingVertical: E.l },
  franja: { ...neo(C.lavanda), paddingHorizontal: E.xl, paddingVertical: E.l, gap: E.m },
  franjaFila: { flexDirection: 'row', alignItems: 'center' },
  franjaIcono: {
    ...neo(C.superficie, N.sombraS, R.m),
    borderWidth: N.bordeS,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
