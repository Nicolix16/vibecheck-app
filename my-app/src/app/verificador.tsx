import { HubConnectionBuilder, LogLevel, type HubConnection } from '@microsoft/signalr';
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import Animated from 'react-native-reanimated';

import { entrada, Latido, salida } from '@/components/animacion';
import { EstadoVigenciaVista } from '@/components/servicio-card';
import { Aviso, Boton, Campo, Chip, Desplegable, Encabezado, Estado, Etiqueta, Pantalla, Seccion, Tarjeta, useEsAncho } from '@/components/ui';
import { C, E, F, R, T } from '@/constants/theme';
import { almacen } from '@/lib/almacen';
import { API_URL, api, type InstitucionCreada, type Metricas, type Reporte, type Servicio, type Sugerencia } from '@/lib/api';
import { formatearFecha } from '@/lib/contacto';

const TIPO_TEXTO: Record<Reporte['tipo'], string> = {
  NoContesta: 'No contestan',
  NumeroEquivocado: 'Número equivocado',
  EnlaceRoto: 'Enlace o WhatsApp no funciona',
  HorarioIncorrecto: 'Horario incorrecto',
  Otro: 'Otro',
};

/** Panel del equipo verificador: reportes en tiempo real, servicios por re-verificar y métricas anónimas. */
export default function Verificador() {
  const [clave, setClave] = useState(almacen.leer('vc.clave') ?? '');
  const [conectado, setConectado] = useState(false);
  const [reportes, setReportes] = useState<Reporte[]>([]);
  const [pendientes, setPendientes] = useState<Servicio[]>([]);
  const [metricas, setMetricas] = useState<Metricas | null>(null);
  const [sugerencias, setSugerencias] = useState<Sugerencia[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [nuevo, setNuevo] = useState<Reporte | null>(null);
  const [enVivo, setEnVivo] = useState(false);
  const hub = useRef<HubConnection | null>(null);
  const amplio = useEsAncho(860);

  const refrescar = useCallback(async (c: string) => {
    const [r, p, m, sg] = await Promise.all([
      api.admin.reportes(c),
      api.admin.pendientes(c),
      api.admin.metricas(c),
      api.admin.sugerencias(c),
    ]);
    setReportes(r);
    setPendientes(p);
    setMetricas(m);
    setSugerencias(sg);
  }, []);

  async function entrar() {
    setError(null);
    try {
      await refrescar(clave);
      almacen.guardar('vc.clave', clave);
      setConectado(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo conectar.');
    }
  }

  useEffect(() => {
    if (!conectado) return;
    const conexion = new HubConnectionBuilder()
      .withUrl(`${API_URL}/hubs/verificador`)
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Warning)
      .build();
    hub.current = conexion;

    conexion.on('ReporteCreado', (r: Reporte) => {
      setNuevo(r);
      setTimeout(() => setNuevo(null), 6000);
      refrescar(clave).catch(() => undefined);
    });
    conexion.on('ServicioActualizado', () => refrescar(clave).catch(() => undefined));
    conexion.on('MetricasCambiaron', () => {
      api.admin.metricas(clave).then(setMetricas).catch(() => undefined);
      api.admin.sugerencias(clave).then(setSugerencias).catch(() => undefined);
    });
    conexion.onreconnected(() => setEnVivo(true));
    conexion.onreconnecting(() => setEnVivo(false));

    conexion
      .start()
      .then(() => setEnVivo(true))
      .catch(() => setEnVivo(false));
    return () => {
      conexion.stop();
    };
  }, [conectado, clave, refrescar]);

  if (!conectado) {
    return (
      <Pantalla ancho={440}>
        <Encabezado titulo="Panel del verificador" subtitulo="Acceso solo para el equipo que mantiene el directorio." />
        <View style={{ gap: E.l }}>
          <Campo etiqueta="Clave del verificador" value={clave} onChangeText={setClave} secureTextEntry onSubmitEditing={entrar} />
          {error && <Aviso tono="error" texto={error} />}
          <Boton texto="Entrar" onPress={entrar} deshabilitado={!clave} />
        </View>
      </Pantalla>
    );
  }

  return (
    <Pantalla ancho={1080}>
      <Encabezado
        titulo="Panel del verificador"
        subtitulo="Reportes recibidos → verificación con fuente oficial → dato actualizado."
        accion={
          enVivo ? (
            <Latido>
              <Estado icono="radio-button-on" texto="En vivo" color={C.exito} />
            </Latido>
          ) : (
            <Estado icono="sync" texto="Reconectando…" color={C.alerta} />
          )
        }
      />

      {nuevo && (
        <Animated.View key={nuevo.id} entering={entrada('arriba', 0, 300)} exiting={salida}>
          <Aviso tono="alerta" texto={`Nuevo reporte: «${TIPO_TEXTO[nuevo.tipo]}» en ${nuevo.servicio}.`} />
        </Animated.View>
      )}

      {metricas && (
        <View style={{ gap: E.s }}>
          <View style={[styles.resumen, !amplio && { flexWrap: 'wrap' }]}>
            <Dato valor={reportes.length} texto="Reportes pendientes" destacado={reportes.length > 0} />
            <Dato valor={pendientes.length} texto="Servicios por revisar" destacado={pendientes.length > 0} />
            <Dato valor={metricas.rutasCompletadas} texto="Rutas (7 días)" />
            <Dato valor={metricas.consultasAsistente} texto="Consultas al asistente" />
          </View>
          <Desplegable titulo="Más métricas anónimas">
            <Text style={T.nota}>
              Toques en Llamar: {metricas.llamadas} · WhatsApp: {metricas.whatsApps} · Guías abiertas: {metricas.guiasVistas} ·
              QR escaneados: {metricas.qrEscaneados}. Solo conteos agregados: no se
              registra quién usa la app.
            </Text>
          </Desplegable>
        </View>
      )}

      <Seccion titulo={`Reportes recibidos (${reportes.length})`}>
        {reportes.length === 0 ? (
          <Text style={T.secundario}>No hay reportes pendientes.</Text>
        ) : (
          <View style={styles.tabla}>
            {amplio && (
              <View style={[styles.fila, styles.filaCabecera]}>
                <Text style={[styles.th, { flex: 2 }]}>Servicio</Text>
                <Text style={[styles.th, { flex: 1.4 }]}>Problema</Text>
                <Text style={[styles.th, { flex: 2 }]}>Comentario</Text>
                <Text style={[styles.th, { flex: 1.2 }]}>Recibido</Text>
                <View style={{ width: 110 }} />
              </View>
            )}
            {reportes.map((r, i) => (
              <Animated.View
                key={r.id}
                entering={entrada('derecha', i, 320)}
                exiting={salida}
                style={[styles.fila, i > 0 && styles.filaBorde, !amplio && styles.filaApilada]}>
                <Text style={[T.cuerpoFuerte, amplio && { flex: 2 }]}>{r.servicio}</Text>
                <Text style={[T.cuerpo, amplio && { flex: 1.4 }]}>{TIPO_TEXTO[r.tipo]}</Text>
                <Text style={[T.secundario, amplio && { flex: 2 }]}>{r.comentario ? `“${r.comentario}”` : '—'}</Text>
                <Text style={[T.nota, amplio && { flex: 1.2 }]}>{new Date(r.creadoEn).toLocaleString('es-CO')}</Text>
                <View style={amplio ? { width: 110 } : undefined}>
                  <Boton
                    texto="Descartar"
                    variante="secundario"
                    pequeno
                    onPress={() => api.admin.resolver(clave, r.id, 'Descartado', 'Revisado: el dato es correcto').then(() => refrescar(clave))}
                  />
                </View>
              </Animated.View>
            ))}
          </View>
        )}
      </Seccion>

      <Seccion titulo={`Servicios por re-verificar (${pendientes.length})`}>
        {pendientes.length === 0 ? (
          <Text style={T.secundario}>Todos los servicios están vigentes.</Text>
        ) : (
          <View style={styles.tabla}>
            {amplio && (
              <View style={[styles.fila, styles.filaCabecera]}>
                <Text style={[styles.th, { flex: 2.4 }]}>Servicio</Text>
                <Text style={[styles.th, { flex: 1.6 }]}>Estado</Text>
                <Text style={[styles.th, { flex: 1.4 }]}>Última verificación</Text>
                <Text style={[styles.th, { flex: 0.8 }]}>Reportes</Text>
                <View style={{ width: 110 }} />
              </View>
            )}
            {pendientes.map((s, i) => (
              <FilaServicio key={s.id} s={s} primera={i === 0} amplio={amplio} clave={clave} onListo={() => refrescar(clave)} />
            ))}
          </View>
        )}
      </Seccion>

      <View style={[styles.dosColumnas, amplio && { flexDirection: 'row' }]}>
        <View style={styles.col}>
          <RegistrarInstitucion clave={clave} />
        </View>
        <View style={styles.col}>
        <Seccion titulo={`Sugerencias (${sugerencias.length})`}>
          {sugerencias.length === 0 ? (
            <Text style={T.secundario}>Aún no llegan sugerencias.</Text>
          ) : (
            <View style={styles.tabla}>
              {sugerencias.slice(0, 8).map((sg, i) => (
                <Animated.View key={sg.id} entering={entrada('derecha', i, 260)} style={[styles.sugerencia, i > 0 && styles.filaBorde]}>
                  <Text style={T.cuerpo}>“{sg.texto}”</Text>
                  <Text style={T.nota}>
                    {sg.origen === 'institucion' ? 'Institución' : 'Estudiante'}
                    {sg.institucionCodigo ? ` · ${sg.institucionCodigo}` : ''} · {new Date(sg.creadoEn).toLocaleString('es-CO')}
                  </Text>
                </Animated.View>
              ))}
            </View>
          )}
        </Seccion>
        </View>
      </View>
    </Pantalla>
  );
}

/** El equipo VibeCheck da de alta una institución; la clave se muestra una sola vez. */
function RegistrarInstitucion({ clave }: { clave: string }) {
  const [nombre, setNombre] = useState('');
  const [tipo, setTipo] = useState('Colegio');
  const [adminNombre, setAdminNombre] = useState('');
  const [adminUsuario, setAdminUsuario] = useState('');
  const [creada, setCreada] = useState<InstitucionCreada | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function registrar() {
    setEnviando(true);
    setError(null);
    try {
      setCreada(await api.admin.registrarInstitucion(clave, nombre.trim(), tipo, adminNombre.trim(), adminUsuario.trim()));
      setNombre('');
      setAdminNombre('');
      setAdminUsuario('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo registrar.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Seccion titulo="Registrar institución">
      <Tarjeta>
        <Campo etiqueta="Nombre de la institución" value={nombre} onChangeText={setNombre} placeholder="Ej.: Colegio Ficticio del Llano" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: E.s }}>
          {['Colegio', 'Universidad', 'Otra'].map((t) => (
            <Chip key={t} texto={t} activo={tipo === t} onPress={() => setTipo(t)} />
          ))}
        </View>
        {error && <Aviso tono="error" texto={error} />}
        <Campo etiqueta="Responsable de bienestar" value={adminNombre} onChangeText={setAdminNombre} placeholder="Ej.: Coordinación de Bienestar" />
        <Campo
          etiqueta="Usuario (correo institucional)"
          value={adminUsuario}
          onChangeText={setAdminUsuario}
          autoCapitalize="none"
          keyboardType="email-address"
          placeholder="bienestar@institucion.edu.co"
        />
        <Boton
          texto="Registrar y generar clave"
          icono="key-outline"
          onPress={registrar}
          cargando={enviando}
          deshabilitado={!nombre.trim() || !adminNombre.trim() || !adminUsuario.trim()}
        />
        {creada && (
          <Animated.View entering={entrada('zoom', 0, 260)}>
            <Aviso
              tono="alerta"
              texto={`${creada.nombre} (${creada.codigo}). Usuario: ${creada.usuario} · clave: ${creada.clave}. Entrégala al responsable; no se volverá a mostrar.`}
            />
          </Animated.View>
        )}
      </Tarjeta>
    </Seccion>
  );
}

function Dato({ valor, texto, destacado }: { valor: number; texto: string; destacado?: boolean }) {
  return (
    <View style={styles.dato}>
      <Text style={[styles.datoValor, destacado && { color: C.alerta }]}>{valor}</Text>
      <Text style={T.nota}>{texto}</Text>
    </View>
  );
}

function FilaServicio({
  s,
  primera,
  amplio,
  clave,
  onListo,
}: {
  s: Servicio;
  primera: boolean;
  amplio: boolean;
  clave: string;
  onListo: () => void;
}) {
  const [abierto, setAbierto] = useState(false);
  const [verificadoPor, setVerificadoPor] = useState('');
  const [fuente, setFuente] = useState(s.fuenteNombre.startsWith('Pendiente') ? '' : s.fuenteNombre);
  const [fuenteUrl, setFuenteUrl] = useState(s.fuenteUrl ?? '');
  const [telefono, setTelefono] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function verificar() {
    setEnviando(true);
    setError(null);
    try {
      await api.admin.verificar(clave, s.id, { verificadoPor, fuenteNombre: fuente, fuenteUrl, telefono });
      setAbierto(false);
      onListo();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo verificar.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Fragment>
      <View style={[styles.fila, !primera && styles.filaBorde, !amplio && styles.filaApilada]}>
        <View style={[{ gap: 2 }, amplio && { flex: 2.4 }]}>
          <Text style={T.cuerpoFuerte}>{s.nombre}</Text>
          {s.esDemo && <Etiqueta texto="Dato de prueba" />}
        </View>
        <View style={amplio ? { flex: 1.6 } : undefined}>
          <EstadoVigenciaVista s={s} />
        </View>
        <Text style={[T.nota, amplio && { flex: 1.4 }]}>{formatearFecha(s.fechaVerificacion)}</Text>
        <Text style={[T.cuerpo, amplio && { flex: 0.8 }, s.reportesPendientes > 0 && { color: C.alerta, fontFamily: F.textoMedio }]}>
          {amplio ? s.reportesPendientes : `${s.reportesPendientes} reportes`}
        </Text>
        <View style={amplio ? { width: 110 } : undefined}>
          <Boton texto={abierto ? 'Cerrar' : 'Verificar'} variante={abierto ? 'fantasma' : 'secundario'} pequeno onPress={() => setAbierto(!abierto)} />
        </View>
      </View>
      {abierto && (
        <Animated.View entering={entrada('abajo', 0, 240)} exiting={salida} style={styles.formulario}>
          <Text style={T.nota}>Fuente actual: {s.fuenteNombre}. Al guardar, la fecha de verificación será hoy.</Text>
          <View style={styles.campos}>
            <View style={styles.campo}>
              <Campo etiqueta="Responsable" value={verificadoPor} onChangeText={setVerificadoPor} />
            </View>
            <View style={styles.campo}>
              <Campo etiqueta="Fuente oficial" placeholder="Llamada a la entidad, sitio oficial…" value={fuente} onChangeText={setFuente} />
            </View>
            <View style={styles.campo}>
              <Campo etiqueta="URL de la fuente (opcional)" value={fuenteUrl} onChangeText={setFuenteUrl} />
            </View>
            {s.contactoOculto && (
              <View style={styles.campo}>
                <Campo etiqueta="Teléfono confirmado (si cambió)" value={telefono} onChangeText={setTelefono} keyboardType="phone-pad" />
              </View>
            )}
          </View>
          {error && <Aviso tono="error" texto={error} />}
          <Boton
            texto="Marcar como verificado hoy"
            icono="checkmark"
            onPress={verificar}
            cargando={enviando}
            deshabilitado={!verificadoPor || !fuente}
            style={{ alignSelf: 'flex-start' }}
          />
        </Animated.View>
      )}
    </Fragment>
  );
}

const styles = StyleSheet.create({
  dosColumnas: { gap: E.xl, alignItems: 'flex-start' },
  col: { flex: 1, minWidth: 300, alignSelf: 'stretch' },
  sugerencia: { padding: E.l, gap: 2 },
  resumen: {
    flexDirection: 'row',
    backgroundColor: C.superficie,
    borderRadius: R.l,
    borderWidth: 1,
    borderColor: C.borde,
    paddingVertical: E.l,
  },
  dato: { flexGrow: 1, flexBasis: 140, paddingHorizontal: E.xl, paddingVertical: E.xs, gap: 2 },
  datoValor: { fontSize: 23, lineHeight: 28, fontFamily: F.titulo, color: C.indigo },
  tabla: { backgroundColor: C.superficie, borderRadius: R.l, borderWidth: 1, borderColor: C.borde, overflow: 'hidden' },
  fila: { flexDirection: 'row', alignItems: 'center', gap: E.l, paddingHorizontal: E.l, paddingVertical: E.m + 2 },
  filaCabecera: { backgroundColor: C.fondo, paddingVertical: E.s + 2 },
  filaBorde: { borderTopWidth: 1, borderTopColor: C.separador },
  filaApilada: { flexDirection: 'column', alignItems: 'flex-start', gap: E.xs + 2 },
  th: { fontSize: 12, fontFamily: F.textoMedio, color: C.textoSecundario, textTransform: 'uppercase', letterSpacing: 0.4 },
  formulario: { backgroundColor: C.fondo, padding: E.l, gap: E.m, borderTopWidth: 1, borderTopColor: C.separador },
  campos: { flexDirection: 'row', flexWrap: 'wrap', gap: E.m },
  campo: { flexGrow: 1, flexBasis: 220 },
});

