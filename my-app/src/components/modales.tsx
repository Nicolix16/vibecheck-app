import { useEffect, useState, type ReactNode } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import Animated, { FadeInUp, ReduceMotion } from 'react-native-reanimated';

import { Ajo } from '@/components/ajo';
import { Fuente } from '@/components/fuente';
import { Aviso, Boton, BotonIcono, Chip, estilosBase, FilaLista, Lista } from '@/components/ui';
import { C, E, R, T } from '@/constants/theme';
import { LINEAS_RESPALDO } from '@/data/lineas-respaldo';
import { api, type Servicio, type TipoReporte } from '@/lib/api';
import { escribirWhatsApp, formatearTelefono, llamar } from '@/lib/contacto';

function Hoja({
  visible,
  onCerrar,
  titulo,
  children,
}: {
  visible: boolean;
  onCerrar: () => void;
  titulo: string;
  children: ReactNode;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCerrar}>
      <View style={styles.fondo}>
        {visible && (
        <Animated.View
          entering={FadeInUp.springify().damping(16).stiffness(180).reduceMotion(ReduceMotion.System)}
          style={styles.hoja}
          accessibilityViewIsModal>
          <View style={styles.cabecera}>
            <Text style={[T.subtitulo, { flex: 1, fontSize: 16 }]} accessibilityRole="header">
              {titulo}
            </Text>
            <BotonIcono icono="close" etiqueta="Cerrar" onPress={onCerrar} />
          </View>
          <ScrollView contentContainerStyle={{ gap: E.l, paddingBottom: E.s }}>{children}</ScrollView>
        </Animated.View>
        )}
      </View>
    </Modal>
  );
}

/** Líneas 24/7 verificadas. Si no hay conexión usa la copia local con la misma fuente. */
export function AyudaYaModal({ visible, onCerrar }: { visible: boolean; onCerrar: () => void }) {
  const [lineas, setLineas] = useState<Servicio[]>(LINEAS_RESPALDO);
  const [sinConexion, setSinConexion] = useState(false);

  useEffect(() => {
    if (!visible) return;
    api
      .siempreDisponibles()
      .then((l) => {
        if (l.length > 0) setLineas(l);
        setSinConexion(false);
      })
      .catch(() => setSinConexion(true));
  }, [visible]);

  const fuente = lineas[0];

  return (
    <Hoja visible={visible} onCerrar={onCerrar} titulo="Líneas que atienden 24/7">
      <Text style={T.secundario}>Te contesta una persona que puede escucharte y orientarte, a cualquier hora.</Text>
      {sinConexion && <Aviso tono="desconexion" texto="Sin conexión con el servidor: mostramos la copia guardada en la app." />}
      <Lista>
        {lineas.map((s) => (
          <FilaLista
            key={s.id}
            titulo={s.nombre}
            descripcion={s.telefono ? formatearTelefono(s.telefono) : undefined}
            derecha={
              <View style={styles.botonesLinea}>
                {s.whatsApp && (
                  <BotonIcono icono="logo-whatsapp" color={C.whatsapp} etiqueta={`WhatsApp a ${s.nombre}`} onPress={() => escribirWhatsApp(s)} />
                )}
                <Boton texto="Llamar" icono="call" pequeno onPress={() => llamar(s)} etiqueta={`Llamar a ${s.nombre}`} />
              </View>
            }
          />
        ))}
      </Lista>
      {fuente && (
        <Fuente nombre={fuente.fuenteNombre} fecha={fuente.fechaVerificacion} verificadoPor={fuente.verificadoPor} />
      )}
    </Hoja>
  );
}

const TIPOS: { tipo: TipoReporte; texto: string }[] = [
  { tipo: 'NoContesta', texto: 'No contestan' },
  { tipo: 'NumeroEquivocado', texto: 'Número equivocado' },
  { tipo: 'EnlaceRoto', texto: 'WhatsApp o enlace no funciona' },
  { tipo: 'HorarioIncorrecto', texto: 'Horario incorrecto' },
  { tipo: 'Otro', texto: 'Otro' },
];

export function ReporteModal({
  servicio,
  onCerrar,
  onEnviado,
}: {
  servicio: Servicio | null;
  onCerrar: () => void;
  onEnviado?: () => void;
}) {
  return (
    <Hoja visible={!!servicio} onCerrar={onCerrar} titulo="Reportar un dato que no funciona">
      {servicio && <FormularioReporte key={servicio.id} servicio={servicio} onCerrar={onCerrar} onEnviado={onEnviado} />}
    </Hoja>
  );
}

function FormularioReporte({
  servicio,
  onCerrar,
  onEnviado,
}: {
  servicio: Servicio;
  onCerrar: () => void;
  onEnviado?: () => void;
}) {
  const [tipo, setTipo] = useState<TipoReporte>('NoContesta');
  const [comentario, setComentario] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listo, setListo] = useState(false);

  async function enviar() {
    setEnviando(true);
    setError(null);
    try {
      await api.reportar(servicio.id, tipo, comentario.trim());
      setListo(true);
      onEnviado?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo enviar el reporte.');
    } finally {
      setEnviando(false);
    }
  }

  if (listo) {
    return (
      <>
        <Ajo momento="gracias" mensaje="¡Gracias! Tu reporte ya llegó al equipo verificador. Así el directorio se mantiene confiable." />
        <Text style={T.nota}>No guardamos ningún dato tuyo.</Text>
        <Boton texto="Cerrar" onPress={onCerrar} />
      </>
    );
  }

  return (
    <>
      <Text style={T.secundario}>
        Servicio: <Text style={T.cuerpoFuerte}>{servicio.nombre}</Text>
      </Text>
      <View style={{ gap: E.s }}>
        <Text style={T.notaFuerte}>¿Qué pasó?</Text>
        <View style={styles.chips}>
          {TIPOS.map((t) => (
            <Chip key={t.tipo} texto={t.texto} activo={tipo === t.tipo} onPress={() => setTipo(t.tipo)} />
          ))}
        </View>
      </View>
      <View style={{ gap: E.s }}>
        <Text style={T.notaFuerte}>Comentario (opcional)</Text>
        <TextInput
          value={comentario}
          onChangeText={setComentario}
          maxLength={200}
          multiline
          placeholder="Ej.: no contestan en el horario publicado"
          placeholderTextColor={C.textoTenue}
          style={[estilosBase.input, styles.area]}
          accessibilityLabel="Comentario opcional"
        />
        <Text style={T.nota}>Es anónimo. No escribas tu nombre, teléfono, correo ni nada sobre tu salud.</Text>
      </View>
      {error && <Aviso tono="error" texto={error} />}
      <Boton texto="Enviar reporte" onPress={enviar} cargando={enviando} />
    </>
  );
}

const styles = StyleSheet.create({
  fondo: {
    flex: 1,
    backgroundColor: 'rgba(29, 32, 51, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: E.l,
  },
  hoja: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '92%',
    backgroundColor: C.superficie,
    borderRadius: R.l,
    padding: E.xl,
    gap: E.l,
  },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: E.m, marginRight: -E.s },
  botonesLinea: { flexDirection: 'row', alignItems: 'center', gap: E.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: E.s },
  area: { minHeight: 72, paddingTop: E.m, textAlignVertical: 'top' },
});

/** Sugerencias para el equipo de desarrollo (anónimas, sin datos personales). */
export function SugerenciaModal({
  visible,
  onCerrar,
  institucionCodigo,
  origen,
  textoInicial,
}: {
  visible: boolean;
  onCerrar: () => void;
  institucionCodigo: string | null;
  origen: 'estudiante' | 'institucion';
  textoInicial?: string;
}) {
  return (
    <Hoja visible={visible} onCerrar={onCerrar} titulo="Sugerir una mejora">
      {visible && (
        <FormularioSugerencia institucionCodigo={institucionCodigo} origen={origen} onCerrar={onCerrar} textoInicial={textoInicial} />
      )}
    </Hoja>
  );
}

function FormularioSugerencia({
  institucionCodigo,
  origen,
  onCerrar,
  textoInicial,
}: {
  institucionCodigo: string | null;
  origen: 'estudiante' | 'institucion';
  onCerrar: () => void;
  textoInicial?: string;
}) {
  const [texto, setTexto] = useState(textoInicial ?? '');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listo, setListo] = useState(false);

  async function enviar() {
    setEnviando(true);
    setError(null);
    try {
      await api.sugerir(texto.trim(), institucionCodigo, origen);
      setListo(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo enviar la sugerencia.');
    } finally {
      setEnviando(false);
    }
  }

  if (listo) {
    return (
      <>
        <Ajo momento="gracias" mensaje="¡Gracias! Tu idea llegó al equipo que desarrolla VibeCheck." />
        <Boton texto="Cerrar" onPress={onCerrar} />
      </>
    );
  }

  return (
    <>
      <Text style={T.secundario}>
        {origen === 'institucion'
          ? '¿Qué herramienta o ajuste le serviría a tu institución? Lo revisa el equipo de desarrollo.'
          : '¿Qué le agregarías o cambiarías a la app? Lo revisa el equipo de desarrollo.'}
      </Text>
      <TextInput
        value={texto}
        onChangeText={setTexto}
        maxLength={500}
        multiline
        placeholder="Escribe tu idea"
        placeholderTextColor={C.textoTenue}
        style={[estilosBase.input, styles.area]}
        accessibilityLabel="Tu sugerencia"
      />
      <Text style={T.nota}>Es anónima. No escribas nombres, teléfonos ni correos.</Text>
      {error && <Aviso tono="error" texto={error} />}
      <Boton texto="Enviar sugerencia" onPress={enviar} cargando={enviando} deshabilitado={!texto.trim()} />
    </>
  );
}
