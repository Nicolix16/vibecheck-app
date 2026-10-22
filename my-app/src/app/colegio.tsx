import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, TextInput, View } from 'react-native';

import {
  Aviso,
  Boton,
  Campo,
  Cargando,
  Enlace,
  Encabezado,
  Etiqueta,
  Lista,
  Pantalla,
  Seccion,
  Tarjeta,
  estilosBase,
  useEsAncho,
} from '@/components/ui';
import { Ajo } from '@/components/ajo';
import { C, E, F, R, T } from '@/constants/theme';
import { almacen } from '@/lib/almacen';
import { api, type Institucion } from '@/lib/api';

const DEMOS = ['COL-DEMO-01', 'UNI-DEMO-01'];

function partesFecha(iso: string) {
  const d = new Date(iso);
  return {
    dia: d.toLocaleDateString('es-CO', { day: 'numeric' }),
    mes: d.toLocaleDateString('es-CO', { month: 'short' }).replace('.', ''),
    detalle: d.toLocaleString('es-CO', { weekday: 'long', hour: '2-digit', minute: '2-digit' }),
  };
}

export default function Colegio() {
  const router = useRouter();
  const amplio = useEsAncho();
  const { inst, qr } = useLocalSearchParams<{ inst?: string; qr?: string }>();
  const [codigo, setCodigo] = useState(inst ?? '');
  const [datos, setDatos] = useState<Institucion | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async (c: string) => {
    if (!c) return;
    setCargando(true);
    setError(null);
    try {
      setDatos(await api.institucion(c.trim()));
    } catch {
      setDatos(null);
      setError('No encontramos esa institución. Revisa el código del cartel.');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    if (!inst) return;
    const t = setTimeout(() => cargar(inst), 0);
    if (qr === '1') api.evento('QrEscaneado', undefined, inst);
    return () => clearTimeout(t);
  }, [inst, qr, cargar]);

  const ver = (c: string) => {
    setCodigo(c);
    router.setParams({ inst: c.trim().toUpperCase(), qr: '' });
  };

  const appUrl = Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.origin : 'http://localhost:8081';

  return (
    <Pantalla ancho={860}>
      <Encabezado
        titulo="Colegios y universidades"
        subtitulo="Actividades de bienestar de cada institución, junto al directorio verificado."
      />

      <View style={{ gap: E.s }}>
        <Text style={T.notaFuerte}>Código de la institución</Text>
        <View style={styles.busqueda}>
          <TextInput
            value={codigo}
            onChangeText={setCodigo}
            onSubmitEditing={() => ver(codigo)}
            autoCapitalize="characters"
            placeholder="Ej.: COL-DEMO-01"
            placeholderTextColor={C.textoTenue}
            style={[estilosBase.input, { flex: 1 }]}
            accessibilityLabel="Código de la institución"
          />
          <Boton texto="Ver" onPress={() => ver(codigo)} deshabilitado={!codigo.trim()} />
        </View>
        <Text style={T.nota}>
          De prueba:{' '}
          {DEMOS.map((d, i) => (
            <Text key={d}>
              {i > 0 && ' · '}
              <Text style={styles.enlaceTexto} onPress={() => ver(d)} accessibilityRole="link">
                {d}
              </Text>
            </Text>
          ))}
        </Text>
      </View>

      {cargando && <Cargando />}
      {error && <Aviso tono="error" texto={error} />}

      {datos && (
        <>
          <Seccion>
            <View style={{ gap: E.xs }}>
              <View style={styles.filaTitulo}>
                <Text style={T.titulo}>{datos.nombre}</Text>
                {datos.esDemo && <Etiqueta texto="Institución ficticia" />}
              </View>
              <Text style={T.secundario}>{datos.tipo}</Text>
            </View>

            {datos.actividades.length === 0 ? (
              <Text style={T.secundario}>Esta institución aún no ha publicado actividades.</Text>
            ) : (
              <Lista>
                {datos.actividades.map((a) => {
                  const f = partesFecha(a.fecha);
                  return (
                    <View key={a.id} style={styles.actividad}>
                      <View style={styles.fecha} accessibilityLabel={`${f.dia} de ${f.mes}`}>
                        <Text style={styles.fechaDia}>{f.dia}</Text>
                        <Text style={styles.fechaMes}>{f.mes}</Text>
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={T.cuerpoFuerte}>{a.titulo}</Text>
                        <Text style={T.nota}>{a.descripcion}</Text>
                        <Text style={T.nota}>
                          {f.detalle} · {a.lugar}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </Lista>
            )}
            <Enlace texto="Ver directorio verificado" onPress={() => router.push('/directorio')} />
          </Seccion>

          <Seccion titulo="Para la institución">
            <Ajo
              momento="colegio"
              tam="s"
              mensaje="¡Pon este QR en tu cartelera! Lleva a tus estudiantes a sus actividades y al directorio verificado."
            />
            <View style={[styles.columnas, amplio && { flexDirection: 'row' }]}>
              <Tarjeta style={[styles.qrTarjeta, amplio && { width: 260 }]}>
                <Image
                  source={{ uri: api.qrUrl(datos.codigo, appUrl) }}
                  style={styles.qr}
                  contentFit="contain"
                  accessibilityLabel={`Código QR de ${datos.nombre}`}
                />
                <Text style={[T.nota, { textAlign: 'center' }]}>Imprime este QR para carteleras y salones.</Text>
              </Tarjeta>
              <PublicarActividad codigo={datos.codigo} onPublicada={() => cargar(datos.codigo)} />
            </View>
          </Seccion>
        </>
      )}
    </Pantalla>
  );
}

function PublicarActividad({ codigo, onPublicada }: { codigo: string; onPublicada: () => void }) {
  const [clave, setClave] = useState(almacen.leer('vc.clave') ?? '');
  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [lugar, setLugar] = useState('');
  const [dias, setDias] = useState('3');
  const [estado, setEstado] = useState<{ ok: boolean; texto: string } | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function publicar() {
    setEnviando(true);
    setEstado(null);
    try {
      const fecha = new Date();
      fecha.setDate(fecha.getDate() + Math.max(0, Number(dias) || 0));
      fecha.setHours(15, 0, 0, 0);
      await api.admin.publicarActividad(clave, codigo, { titulo, descripcion, lugar, fecha: fecha.toISOString() });
      almacen.guardar('vc.clave', clave);
      setTitulo('');
      setDescripcion('');
      setLugar('');
      setEstado({ ok: true, texto: 'Actividad publicada.' });
      onPublicada();
    } catch (e) {
      setEstado({ ok: false, texto: e instanceof Error ? e.message : 'No se pudo publicar.' });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Tarjeta style={{ flex: 1 }}>
      <Text style={T.subtitulo}>Publicar una actividad</Text>
      <Campo etiqueta="Título" value={titulo} onChangeText={setTitulo} />
      <Campo etiqueta="Descripción" value={descripcion} onChangeText={setDescripcion} />
      <View style={styles.dosCampos}>
        <View style={{ flex: 2, minWidth: 160 }}>
          <Campo etiqueta="Lugar" value={lugar} onChangeText={setLugar} />
        </View>
        <View style={{ flex: 1, minWidth: 100 }}>
          <Campo etiqueta="En cuántos días" value={dias} onChangeText={setDias} keyboardType="number-pad" />
        </View>
      </View>
      <Campo etiqueta="Clave institucional" value={clave} onChangeText={setClave} secureTextEntry />
      {estado && <Aviso tono={estado.ok ? 'info' : 'error'} texto={estado.texto} />}
      <Boton texto="Publicar" onPress={publicar} cargando={enviando} deshabilitado={!titulo || !lugar || !clave} />
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  busqueda: { flexDirection: 'row', gap: E.s },
  enlaceTexto: { color: C.violeta, fontFamily: F.textoMedio },
  filaTitulo: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: E.s },
  actividad: { flexDirection: 'row', gap: E.l, padding: E.l, alignItems: 'flex-start' },
  fecha: {
    width: 52,
    paddingVertical: E.s,
    borderRadius: R.m,
    backgroundColor: C.violetaSuave,
    alignItems: 'center',
  },
  fechaDia: { fontSize: 16, fontFamily: F.titulo, color: C.indigo, lineHeight: 20 },
  fechaMes: { fontSize: 12, fontFamily: F.textoMedio, color: C.violeta, textTransform: 'uppercase' },
  columnas: { gap: E.l, alignItems: 'stretch' },
  qrTarjeta: { alignItems: 'center', justifyContent: 'center' },
  qr: { width: 200, height: 200 },
  dosCampos: { flexDirection: 'row', flexWrap: 'wrap', gap: E.m },
});
