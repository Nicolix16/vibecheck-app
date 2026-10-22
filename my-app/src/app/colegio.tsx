import * as DocumentPicker from 'expo-document-picker';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { Ajo } from '@/components/ajo';
import { SugerenciaModal } from '@/components/modales';
import { MODULOS, ORDEN_MODULOS } from '@/components/modulos';
import { EstadoVigenciaVista } from '@/components/servicio-card';
import { Aviso, Boton, Campo, Cargando, Chip, Desplegable, Encabezado, Etiqueta, Icono, Pantalla, Seccion, Tarjeta, useEsAncho } from '@/components/ui';
import { C, E, F, N, neo, R, T } from '@/constants/theme';
import { useEspacio } from '@/context/espacio';
import { almacen } from '@/lib/almacen';
import {
  api,
  ApiError,
  CODIGO_CIUDAD,
  type Actividad,
  type ArchivoElegido,
  type Institucion,
  type ModuloInstitucional,
  type PrevisualizacionPlan,
  type Servicio,
  type SesionInstitucion,
} from '@/lib/api';
import { formatearTelefono } from '@/lib/contacto';

const CLAVE_SESION = 'vc.inst.sesion';
const HORARIOS = ['L-V 08:00-17:00', 'L-V 07:00-19:00', 'L-S 08:00-12:00', '24/7'];
const DIAS = [
  { texto: 'Hoy', dias: 0 },
  { texto: 'Mañana', dias: 1 },
  { texto: 'En 3 días', dias: 3 },
  { texto: 'En una semana', dias: 7 },
];

function leerSesion(): SesionInstitucion | null {
  try {
    const s = JSON.parse(almacen.leer(CLAVE_SESION) ?? 'null') as SesionInstitucion | null;
    return s?.token && s.administrador ? s : null; // descarta sesiones del formato anterior
  } catch {
    return null;
  }
}

/** Panel del administrador de bienestar de cada institución o del sistema por defecto de la ciudad. */
export default function PanelInstitucion() {
  const [sesion, setSesion] = useState<SesionInstitucion | null>(leerSesion);

  const cerrar = useCallback(() => {
    almacen.borrar(CLAVE_SESION);
    setSesion(null);
  }, []);

  return sesion ? (
    <Panel sesion={sesion} onCerrar={cerrar} />
  ) : (
    <Login
      onEntrar={(s) => {
        almacen.guardar(CLAVE_SESION, JSON.stringify(s));
        setSesion(s);
      }}
    />
  );
}

/** Cuentas de prueba (sistema por defecto de la ciudad e instituciones educativas). */
const CUENTAS_DEMO = [
  {
    institucion: 'Alcaldía de Villavicencio (sistema por defecto)',
    usuario: 'alcaldia@villavicencio.gov.co',
    clave: 'alcaldia-demo',
  },
  { institucion: '[Demo] Colegio Los Llanos', usuario: 'bienestar@colegio-demo.test', clave: 'colegio-demo' },
  { institucion: '[Demo] Universidad del Meta', usuario: 'bienestar@universidad-demo.test', clave: 'universidad-demo' },
];

function Login({ onEntrar }: { onEntrar: (s: SesionInstitucion) => void }) {
  const [usuario, setUsuario] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function entrar() {
    setEnviando(true);
    setError(null);
    try {
      onEntrar(await api.inst.login(usuario.trim(), clave));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo entrar.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Pantalla ancho={560}>
      <Encabezado titulo="Acceso para instituciones" subtitulo="Entra con tu cuenta de la ciudad o de tu institución educativa." />
      <Ajo
        momento="colegio"
        tam="s"
        mensaje="Gestiona las líneas de ayuda, talleres, eventos y herramientas. Las personas que usan la app no necesitan cuenta."
      />
      <Tarjeta>
        <Campo
          etiqueta="Usuario (correo institucional)"
          value={usuario}
          onChangeText={setUsuario}
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="username"
          placeholder="bienestar@tuinstitucion.edu.co"
        />
        <Campo etiqueta="Clave" value={clave} onChangeText={setClave} secureTextEntry autoComplete="current-password" onSubmitEditing={entrar} />
        {error && <Aviso tono="error" texto={error} />}
        <Boton texto="Entrar" onPress={entrar} cargando={enviando} deshabilitado={!usuario.trim() || !clave} />
      </Tarjeta>
      <Tarjeta>
        <Text style={styles.titulo}>Cuentas de prueba</Text>
        <Text style={T.nota}>Administrador por defecto de la ciudad e instituciones educativas de demostración.</Text>
        {CUENTAS_DEMO.map((c) => (
          <View key={c.usuario} style={styles.cuentaDemo}>
            <View style={{ flex: 1, minWidth: 200, gap: 2 }}>
              <Text style={T.cuerpoFuerte}>{c.institucion}</Text>
              <Text style={T.nota}>
                {c.usuario} · clave «{c.clave}»
              </Text>
            </View>
            <Boton
              texto="Usar"
              variante="secundario"
              pequeno
              onPress={() => {
                setUsuario(c.usuario);
                setClave(c.clave);
              }}
            />
          </View>
        ))}
      </Tarjeta>
      <Desplegable titulo="¿Tu institución aún no tiene cuenta?">
        <Text style={T.nota}>
          El equipo de VibeCheck registra la institución y crea el usuario del responsable de bienestar. La clave se entrega una
          sola vez.
        </Text>
      </Desplegable>
    </Pantalla>
  );
}

function Panel({ sesion, onCerrar }: { sesion: SesionInstitucion; onCerrar: () => void }) {
  const router = useRouter();
  const { esFijo, codigo: espacioCodigo, esCiudad: espacioEsCiudad, entrar: entrarEspacio, salir: salirEspacio, recargar: recargarEspacio } = useEspacio();
  const amplio = useEsAncho(900);
  const [datos, setDatos] = useState<Institucion | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sugerir, setSugerir] = useState(false);

  const cargar = useCallback(async () => {
    try {
      setDatos(await api.inst.panel(sesion.token));
      setError(null);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) onCerrar();
      else setError(e instanceof Error ? e.message : 'No se pudo cargar el panel.');
    }
  }, [sesion.token, onCerrar]);

  useEffect(() => {
    const t = setTimeout(() => {
      cargar();
    }, 0);
    return () => clearTimeout(t);
  }, [cargar]);

  useEffect(() => {
    if (!esFijo && espacioCodigo !== sesion.codigo) {
      entrarEspacio(sesion.codigo);
    }
  }, [esFijo, espacioCodigo, sesion.codigo, entrarEspacio]);

  // Tras cada cambio se recarga el panel y, si este dispositivo está en ese espacio, también la vista pública.
  const actualizado = useCallback(async () => {
    await cargar();
    if (espacioCodigo === sesion.codigo || (sesion.codigo === CODIGO_CIUDAD && espacioEsCiudad)) {
      recargarEspacio();
    }
  }, [cargar, espacioCodigo, espacioEsCiudad, recargarEspacio, sesion.codigo]);

  if (!datos) {
    return <Pantalla ancho={960}>{error ? <Aviso tono="error" texto={error} /> : <Cargando texto="Cargando tu panel…" />}</Pantalla>;
  }

  const esCiudad = datos.codigo === CODIGO_CIUDAD;
  const urlApk = datos.apkUrl ?? api.apkUrl(datos.codigo);
  const urlQr = api.qrUrl(datos.codigo);

  return (
    <Pantalla ancho={1040}>
      <Encabezado
        titulo={datos.nombre}
        subtitulo={
          esCiudad
            ? `Administrador del sistema por defecto · ${sesion.administrador}`
            : `Sesión de ${sesion.administrador} · código ${datos.codigo}`
        }
        accion={
          <Boton
            texto="Cerrar sesión"
            icono="log-out-outline"
            variante="secundario"
            pequeno
            onPress={() => {
              if (!esFijo) salirEspacio();
              onCerrar();
            }}
          />
        }
      />

      <View style={[styles.columnas, amplio && { flexDirection: 'row' }]}>
        <Tarjeta style={[styles.qr, amplio && { width: 320 }]}>
          <Text style={styles.titulo}>{esCiudad ? 'QR de la app por defecto (APK)' : 'QR de tu institución (APK)'}</Text>
          <Image source={{ uri: urlQr }} style={styles.qrImagen} contentFit="contain" accessibilityLabel={`Código QR para descargar el APK de ${datos.nombre}`} />
          <View style={styles.filaBotones}>
            <Boton texto="Descargar APK" icono="phone-portrait-outline" pequeno onPress={() => Linking.openURL(urlApk)} />
            <Boton texto="Descargar QR" icono="download-outline" variante="secundario" pequeno onPress={() => Linking.openURL(urlQr)} />
            <Boton
              texto={esCiudad ? 'Ver eventos de la ciudad' : 'Ver como estudiante'}
              icono="eye-outline"
              variante="fantasma"
              pequeno
              onPress={() => router.push({ pathname: '/espacio', params: { inst: datos.codigo } })}
            />
          </View>
        </Tarjeta>

        <View style={{ flex: 1, alignSelf: 'stretch' }}>
          <Modulos datos={datos} token={sesion.token} onCambio={actualizado} />
        </View>
      </View>

      <PlanDeBienestar datos={datos} token={sesion.token} onCambio={actualizado} />
      <Lineas datos={datos} token={sesion.token} onCambio={actualizado} />
      <Actividades datos={datos} token={sesion.token} onCambio={actualizado} />

      <View style={styles.pie}>
        <Text style={[T.secundario, { flex: 1, minWidth: 220 }]}>¿Necesitas otra herramienta?</Text>
        <Boton texto="Sugerir a los desarrolladores" icono="bulb-outline" variante="secundario" onPress={() => setSugerir(true)} />
      </View>
      <SugerenciaModal visible={sugerir} onCerrar={() => setSugerir(false)} institucionCodigo={datos.codigo} origen="institucion" />
    </Pantalla>
  );
}

function Modulos({ datos, token, onCambio }: { datos: Institucion; token: string; onCambio: () => void }) {
  const [guardando, setGuardando] = useState<ModuloInstitucional | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function alternar(m: ModuloInstitucional) {
    const activos = datos.modulos.includes(m) ? datos.modulos.filter((x) => x !== m) : [...datos.modulos, m];
    setGuardando(m);
    setError(null);
    try {
      await api.inst.modulos(token, activos);
      onCambio();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar.');
    } finally {
      setGuardando(null);
    }
  }

  return (
    <Tarjeta style={{ flex: 1 }}>
      <Text style={styles.titulo}>Herramientas activas</Text>
      <View style={{ gap: E.s }}>
        {ORDEN_MODULOS.map((m) => {
          const activo = datos.modulos.includes(m);
          const info = MODULOS[m];
          return (
            <Pressable
              key={m}
              onPress={() => alternar(m)}
              disabled={guardando !== null}
              accessibilityRole="switch"
              accessibilityState={{ checked: activo, busy: guardando === m }}
              aria-checked={activo}
              accessibilityLabel={`${info.titulo}: ${info.descripcion}`}
              style={[styles.interruptorFila, activo && { backgroundColor: info.color }]}>
              <Icono nombre={info.icono} tam={22} color={C.tinta} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={T.cuerpoFuerte}>{info.titulo}</Text>
                <Text style={T.nota}>{info.descripcion}</Text>
              </View>
              <View style={[styles.interruptor, activo && styles.interruptorOn]}>
                <View style={[styles.perilla, activo && styles.perillaOn]} />
              </View>
            </Pressable>
          );
        })}
      </View>
      {error && <Aviso tono="error" texto={error} />}
    </Tarjeta>
  );
}

const TIPOS_EXCEL = [
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel',
];

/** Plan de bienestar desde Excel: plantilla → carga → vista previa con errores por fila → publicar. */
function PlanDeBienestar({ datos, token, onCambio }: { datos: Institucion; token: string; onCambio: () => void }) {
  const router = useRouter();
  const [archivo, setArchivo] = useState<ArchivoElegido | null>(null);
  const [previa, setPrevia] = useState<PrevisualizacionPlan | null>(null);
  const [estado, setEstado] = useState<{ ok: boolean; texto: string } | null>(null);
  const [trabajando, setTrabajando] = useState(false);
  const [confirmarBorrado, setConfirmarBorrado] = useState(false);

  async function elegir() {
    const r = await DocumentPicker.getDocumentAsync({ type: TIPOS_EXCEL, copyToCacheDirectory: true, multiple: false });
    if (r.canceled || !r.assets?.length) return;
    const a = r.assets[0];
    const elegido: ArchivoElegido = { name: a.name, uri: a.uri, mimeType: a.mimeType, file: a.file };
    setArchivo(elegido);
    setPrevia(null);
    setEstado(null);
    setTrabajando(true);
    try {
      setPrevia(await api.inst.previsualizarPlan(token, elegido));
    } catch (e) {
      setEstado({ ok: false, texto: e instanceof Error ? e.message : 'No se pudo leer el archivo.' });
    } finally {
      setTrabajando(false);
    }
  }

  async function publicar() {
    if (!archivo) return;
    setTrabajando(true);
    try {
      const n = await api.inst.publicarPlan(token, archivo);
      setEstado({ ok: true, texto: `Plan publicado: ${n} actividades.` });
      setPrevia(null);
      setArchivo(null);
      onCambio();
    } catch (e) {
      setEstado({ ok: false, texto: e instanceof Error ? e.message : 'No se pudo publicar.' });
    } finally {
      setTrabajando(false);
    }
  }

  async function borrar() {
    setTrabajando(true);
    try {
      await api.inst.borrarPlan(token);
      setEstado({ ok: true, texto: 'Se borró el plan de bienestar.' });
      setConfirmarBorrado(false);
      onCambio();
    } finally {
      setTrabajando(false);
    }
  }

  return (
    <Seccion titulo="Plan de bienestar">
      <Tarjeta>
        <View style={styles.planEstado}>
          <View style={{ flex: 1, minWidth: 200, gap: 2 }}>
            <Text style={styles.titulo}>
              {datos.actividadesPlan > 0 ? `Plan actual: ${datos.actividadesPlan} actividades` : 'Aún no has publicado un plan'}
            </Text>
          </View>
          {datos.actividadesPlan > 0 && (
            <Boton
              texto="Ver plan"
              icono="eye-outline"
              variante="secundario"
              pequeno
              onPress={() => router.push({ pathname: '/plan', params: { inst: datos.codigo } })}
            />
          )}
        </View>

        <View style={styles.pasos}>
          <View style={styles.paso}>
            <Text style={styles.pasoNumero}>1</Text>
            <View style={{ flex: 1, gap: E.s }}>
              <Text style={T.cuerpoFuerte}>Descarga la plantilla</Text>
              <Boton
                texto="Descargar plantilla"
                icono="download-outline"
                variante="secundario"
                pequeno
                onPress={() => Linking.openURL(api.plantillaUrl())}
                style={{ alignSelf: 'flex-start' }}
              />
            </View>
          </View>
          <View style={styles.paso}>
            <Text style={styles.pasoNumero}>2</Text>
            <View style={{ flex: 1, gap: E.s }}>
              <Text style={T.cuerpoFuerte}>Carga tu Excel</Text>
              <Text style={T.nota}>{archivo ? `Archivo: ${archivo.name}` : 'Formato .xlsx'}</Text>
              <Boton
                texto={archivo ? 'Cargar otro archivo' : 'Cargar Excel'}
                icono="cloud-upload-outline"
                pequeno
                onPress={elegir}
                cargando={trabajando && !previa}
                style={{ alignSelf: 'flex-start' }}
              />
            </View>
          </View>
        </View>

        {estado && <Aviso tono={estado.ok ? 'info' : 'error'} texto={estado.texto} />}

        {previa && (
          <View style={{ gap: E.m }}>
            <Aviso
              tono={previa.conErrores > 0 ? 'alerta' : 'info'}
              texto={
                previa.conErrores > 0
                  ? `${previa.validas} filas listas y ${previa.conErrores} con errores.`
                  : `${previa.validas} actividades listas para publicar.`
              }
            />
            <View style={styles.tabla}>
              {previa.filas.map((f, i) => (
                <View key={f.fila} style={[styles.filaPrevia, i > 0 && styles.filaBorde, f.errores.length > 0 && styles.filaError]}>
                  <Text style={styles.numeroFila}>Fila {f.fila}</Text>
                  <View style={{ flex: 1, minWidth: 200, gap: 2 }}>
                    <Text style={T.cuerpoFuerte}>{f.actividad || '(sin nombre)'}</Text>
                    {f.errores.length === 0 ? (
                      <Text style={T.nota}>{[f.categoria, f.horarioTexto, f.lugar].filter(Boolean).join(' · ')}</Text>
                    ) : (
                      f.errores.map((e) => (
                        <Text key={e} style={[T.nota, { color: C.peligro }]}>
                          • {e}
                        </Text>
                      ))
                    )}
                  </View>
                  <Icono
                    nombre={f.errores.length > 0 ? 'alert-circle' : 'checkmark-circle'}
                    tam={20}
                    color={f.errores.length > 0 ? C.peligro : C.exito}
                  />
                </View>
              ))}
            </View>
            <View style={styles.filaBotonesIzq}>
              <Boton
                texto="Publicar plan"
                icono="checkmark"
                onPress={publicar}
                cargando={trabajando}
                deshabilitado={previa.conErrores > 0 || previa.validas === 0}
              />
              <Boton
                texto="Cancelar"
                variante="fantasma"
                onPress={() => {
                  setPrevia(null);
                  setArchivo(null);
                }}
              />
            </View>
          </View>
        )}

        {datos.actividadesPlan > 0 && !previa && (
          <View style={styles.filaBotonesIzq}>
            {confirmarBorrado ? (
              <>
                <Text style={[T.nota, { color: C.peligro }]}>¿Borrar todo el plan publicado?</Text>
                <Boton texto="Sí, borrar" variante="peligro" pequeno onPress={borrar} cargando={trabajando} />
                <Boton texto="No" variante="fantasma" pequeno onPress={() => setConfirmarBorrado(false)} />
              </>
            ) : (
              <Boton texto="Borrar plan" icono="trash-outline" variante="fantasma" pequeno onPress={() => setConfirmarBorrado(true)} />
            )}
          </View>
        )}
      </Tarjeta>
    </Seccion>
  );
}

function Lineas({ datos, token, onCambio }: { datos: Institucion; token: string; onCambio: () => void }) {
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [whatsApp, setWhatsApp] = useState('');
  const [direccion, setDireccion] = useState('');
  const [horario, setHorario] = useState(HORARIOS[0]);
  const [descripcion, setDescripcion] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  function limpiarFormulario() {
    setEditandoId(null);
    setNombre('');
    setTelefono('');
    setWhatsApp('');
    setDireccion('');
    setHorario(HORARIOS[0]);
    setDescripcion('');
    setError(null);
  }

  function iniciarEdicion(s: Servicio) {
    setEditandoId(s.id);
    setNombre(s.nombre);
    setTelefono(s.telefono ?? '');
    setWhatsApp(s.whatsApp ? s.whatsApp.replace(/^57/, '') : '');
    setDireccion(s.direccion ?? '');
    setHorario(s.horario || HORARIOS[0]);
    setDescripcion(s.descripcion ?? '');
    setError(null);
  }

  async function guardar() {
    setEnviando(true);
    setError(null);
    try {
      const payload = { nombre, telefono, whatsApp, direccion, horario, descripcion };
      if (editandoId !== null) {
        await api.inst.editarLinea(token, editandoId, payload);
      } else {
        await api.inst.crearLinea(token, payload);
      }
      limpiarFormulario();
      onCambio();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar la línea.');
    } finally {
      setEnviando(false);
    }
  }

  const esCiudad = datos.codigo === CODIGO_CIUDAD;

  return (
    <Seccion titulo={esCiudad ? 'Rutas y líneas de ayuda de la ciudad' : 'Líneas de bienestar'}>
      {datos.servicios.length > 0 && (
        <View style={styles.tabla}>
          {datos.servicios.map((s, i) => (
            <View key={s.id} style={[styles.fila, i > 0 && styles.filaBorde, editandoId === s.id && { backgroundColor: C.amarillo }]}>
              <View style={{ flex: 2, minWidth: 200, gap: 2 }}>
                <Text style={T.cuerpoFuerte}>{s.nombre}</Text>
                <Text style={T.nota}>
                  {[s.telefono && formatearTelefono(s.telefono), s.whatsApp && 'WhatsApp', s.direccion, s.horario].filter(Boolean).join(' · ')}
                </Text>
              </View>
              <View style={{ flex: 1, minWidth: 160 }}>
                <EstadoVigenciaVista s={s} />
              </View>
              <View style={styles.filaBotones}>
                <Boton texto="Editar" icono="create-outline" variante="secundario" pequeno onPress={() => iniciarEdicion(s)} />
                <Boton texto="Reconfirmar" icono="checkmark" variante="secundario" pequeno onPress={() => api.inst.reconfirmarLinea(token, s.id).then(onCambio)} />
                <Boton texto="Quitar" icono="trash-outline" variante="fantasma" pequeno onPress={() => api.inst.eliminarLinea(token, s.id).then(onCambio)} />
              </View>
            </View>
          ))}
        </View>
      )}
      <Tarjeta>
        <Text style={styles.titulo}>{editandoId !== null ? 'Editar línea de ayuda' : 'Agregar una línea'}</Text>
        <View style={styles.campos}>
          <View style={styles.campo}>
            <Campo etiqueta="Nombre" value={nombre} onChangeText={setNombre} placeholder="Ej.: Bienestar Universitario" />
          </View>
          <View style={styles.campo}>
            <Campo etiqueta="Teléfono" value={telefono} onChangeText={setTelefono} keyboardType="phone-pad" placeholder="Ej.: 608 661 0000" />
          </View>
          <View style={styles.campo}>
            <Campo etiqueta="WhatsApp (opcional)" value={whatsApp} onChangeText={setWhatsApp} keyboardType="phone-pad" placeholder="Celular de 10 dígitos" />
          </View>
          <View style={styles.campo}>
            <Campo etiqueta="Dirección (opcional)" value={direccion} onChangeText={setDireccion} placeholder="Ej.: Calle 40 #33-64" />
          </View>
        </View>
        <View style={{ gap: E.s }}>
          <Text style={[T.notaFuerte, { color: C.texto }]}>Horario</Text>
          <View style={styles.chips}>
            {HORARIOS.map((h) => (
              <Chip key={h} texto={h} activo={horario === h} onPress={() => setHorario(h)} />
            ))}
          </View>
        </View>
        <Campo etiqueta="Descripción (opcional)" value={descripcion} onChangeText={setDescripcion} placeholder="Qué orientación ofrece" />
        {error && <Aviso tono="error" texto={error} />}
        <View style={styles.filaBotonesIzq}>
          <Boton
            texto={editandoId !== null ? 'Guardar cambios' : 'Publicar línea'}
            icono={editandoId !== null ? 'checkmark' : 'add'}
            onPress={guardar}
            cargando={enviando}
            deshabilitado={!nombre.trim()}
          />
          {editandoId !== null && (
            <Boton texto="Cancelar edición" variante="fantasma" onPress={limpiarFormulario} />
          )}
        </View>
      </Tarjeta>
    </Seccion>
  );
}

/** Fecha dentro de `dias` días a la hora "HH:mm", en hora local y sin zona (como la guarda el servidor). */
function fechaLocal(dias: number, hhmm: string) {
  const [h, m] = hhmm.trim().split(':').map(Number);
  const d = new Date();
  d.setDate(d.getDate() + dias);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(h)}:${p(m)}:00`;
}

/** Opción del selector de día que conserva la fecha de la actividad que se edita. */
const MANTENER_FECHA = -1;

function Actividades({ datos, token, onCambio }: { datos: Institucion; token: string; onCambio: () => void }) {
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [fechaEditando, setFechaEditando] = useState<string | null>(null);
  const [titulo, setTitulo] = useState('');
  const [lugar, setLugar] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [dias, setDias] = useState(1);
  const [inicio, setInicio] = useState('15:00');
  const [fin, setFin] = useState('17:00');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  function limpiarFormulario() {
    setEditandoId(null);
    setFechaEditando(null);
    setTitulo('');
    setLugar('');
    setDescripcion('');
    setDias(1);
    setInicio('15:00');
    setFin('17:00');
    setError(null);
  }

  function iniciarEdicion(a: Actividad) {
    const hora = (iso: string) => {
      const d = new Date(iso);
      return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    };
    setEditandoId(a.id);
    setFechaEditando(a.fecha);
    setTitulo(a.titulo);
    setLugar(a.lugar);
    setDescripcion(a.descripcion ?? '');
    setDias(MANTENER_FECHA);
    setInicio(hora(a.fecha));
    setFin(a.fechaFin ? hora(a.fechaFin) : '');
    setError(null);
  }

  async function guardar() {
    const hhmm = /^([01]?\d|2[0-3]):([0-5]\d)$/;
    if (!hhmm.test(inicio.trim()) || !hhmm.test(fin.trim())) {
      setError('Escribe las horas como 15:00 o 9:30 (formato 24 horas).');
      return;
    }
    // Al editar con «Mantener fecha actual» se conserva el día y se aplican las horas escritas.
    const diaEditando = editandoId !== null && dias === MANTENER_FECHA ? fechaEditando : null;
    const enDia = (hhmmTexto: string) => {
      if (!diaEditando) return fechaLocal(dias === MANTENER_FECHA ? 1 : dias, hhmmTexto);
      const [h, m] = hhmmTexto.trim().split(':').map(Number);
      const p = (n: number) => String(n).padStart(2, '0');
      return `${diaEditando.slice(0, 10)}T${p(h)}:${p(m)}:00`;
    };
    const fecha = enDia(inicio);
    const fechaFin = enDia(fin);
    if (fechaFin <= fecha) {
      setError('La hora de fin debe ser posterior a la de inicio.');
      return;
    }
    setEnviando(true);
    setError(null);
    try {
      if (editandoId !== null) {
        await api.inst.editarActividad(token, editandoId, { titulo, descripcion, lugar, fecha, fechaFin });
      } else {
        await api.inst.crearActividad(token, { titulo, descripcion, lugar, fecha, fechaFin });
      }
      limpiarFormulario();
      onCambio();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar.');
    } finally {
      setEnviando(false);
    }
  }

  const esCiudad = datos.codigo === CODIGO_CIUDAD;

  return (
    <Seccion titulo={esCiudad ? 'Eventos y talleres en la ciudad' : 'Actividades y talleres de bienestar'}>
      {datos.actividades.length > 0 && (
        <View style={styles.tabla}>
          {datos.actividades.map((a, i) => (
            <View key={a.id} style={[styles.fila, i > 0 && styles.filaBorde, editandoId === a.id && { backgroundColor: C.amarillo }]}>
              <View style={{ flex: 1, minWidth: 220, gap: 2 }}>
                <Text style={T.cuerpoFuerte}>{a.titulo}</Text>
                {a.descripcion ? <Text style={T.nota}>{a.descripcion}</Text> : null}
                <Text style={T.nota}>
                  {new Date(a.fecha).toLocaleString('es-CO', { weekday: 'long', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} ·{' '}
                  {a.lugar}
                </Text>
              </View>
              {a.esDemo && <Etiqueta texto="Ficticia" />}
              <View style={styles.filaBotones}>
                <Boton texto="Editar" icono="create-outline" variante="secundario" pequeno onPress={() => iniciarEdicion(a)} />
                <Boton texto="Quitar" icono="trash-outline" variante="fantasma" pequeno onPress={() => api.inst.eliminarActividad(token, a.id).then(onCambio)} />
              </View>
            </View>
          ))}
        </View>
      )}
      <Tarjeta>
        <Text style={styles.titulo}>{editandoId !== null ? 'Editar taller o actividad' : 'Publicar una actividad'}</Text>
        <View style={styles.campos}>
          <View style={styles.campo}>
            <Campo etiqueta="Título" value={titulo} onChangeText={setTitulo} placeholder="Ej.: Taller de manejo del tiempo" />
          </View>
          <View style={styles.campo}>
            <Campo etiqueta="Lugar" value={lugar} onChangeText={setLugar} placeholder="Ej.: Auditorio principal" />
          </View>
        </View>
        <Campo etiqueta="Descripción (opcional)" value={descripcion} onChangeText={setDescripcion} />
        <View style={{ gap: E.s }}>
          <Text style={[T.notaFuerte, { color: C.texto }]}>Cuándo</Text>
          <View style={styles.chips}>
            {editandoId !== null && (
              <Chip texto="Mantener fecha actual" activo={dias === MANTENER_FECHA} onPress={() => setDias(MANTENER_FECHA)} />
            )}
            {DIAS.map((d) => (
              <Chip key={d.dias} texto={d.texto} activo={dias === d.dias} onPress={() => setDias(d.dias)} />
            ))}
          </View>
        </View>
        <View style={styles.campos}>
          <View style={styles.campo}>
            <Campo etiqueta="Hora de inicio" value={inicio} onChangeText={setInicio} placeholder="15:00" />
          </View>
          <View style={styles.campo}>
            <Campo etiqueta="Hora de fin" value={fin} onChangeText={setFin} placeholder="17:00" />
          </View>
        </View>
        <Text style={T.nota}>La tarjeta aparece al instante en la app de tus estudiantes y se oculta sola 10 minutos después de la hora de fin.</Text>
        {error && <Aviso tono="error" texto={error} />}
        <View style={styles.filaBotonesIzq}>
          <Boton
            texto={editandoId !== null ? 'Guardar cambios' : 'Publicar actividad'}
            icono={editandoId !== null ? 'checkmark' : 'add'}
            onPress={guardar}
            cargando={enviando}
            deshabilitado={!titulo.trim() || !lugar.trim()}
          />
          {editandoId !== null && (
            <Boton texto="Cancelar edición" variante="fantasma" onPress={limpiarFormulario} />
          )}
        </View>
      </Tarjeta>
    </Seccion>
  );
}

const styles = StyleSheet.create({
  titulo: { fontSize: 17, lineHeight: 22, fontFamily: F.titulo, color: C.tinta },
  cuentaDemo: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: E.m, paddingTop: E.s, borderTopWidth: 2, borderTopColor: C.separador },
  columnas: { gap: E.xl, alignItems: 'stretch' },
  qr: { alignItems: 'center' },
  qrImagen: { width: 200, height: 200 },
  filaBotones: { flexDirection: 'row', flexWrap: 'wrap', gap: E.s, justifyContent: 'center' },
  interruptorFila: {
    ...neo(C.superficie, N.sombraS, R.m),
    borderWidth: N.bordeS,
    flexDirection: 'row',
    alignItems: 'center',
    gap: E.m,
    padding: E.m,
  },
  interruptor: {
    width: 48,
    height: 28,
    borderRadius: R.pill,
    borderWidth: N.bordeS,
    borderColor: C.tinta,
    backgroundColor: C.neutroSuave,
    padding: 2,
  },
  interruptorOn: { backgroundColor: C.violeta },
  perilla: { width: 20, height: 20, borderRadius: 10, backgroundColor: C.superficie, borderWidth: N.bordeS, borderColor: C.tinta },
  perillaOn: { transform: [{ translateX: 20 }] },
  tabla: { ...neo(), overflow: 'hidden' },
  fila: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: E.m, padding: E.l },
  filaBorde: { borderTopWidth: 2, borderTopColor: C.separador },
  campos: { flexDirection: 'row', flexWrap: 'wrap', gap: E.m },
  campo: { flexGrow: 1, flexBasis: 220 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: E.s },
  pie: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: E.m },
  planEstado: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: E.m },
  pasos: { flexDirection: 'row', flexWrap: 'wrap', gap: E.l },
  paso: { flexDirection: 'row', gap: E.m, flexGrow: 1, flexBasis: 260 },
  pasoNumero: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: N.bordeS,
    borderColor: C.tinta,
    backgroundColor: C.amarillo,
    textAlign: 'center',
    lineHeight: 26,
    fontFamily: F.titulo,
    fontSize: 15,
    color: C.tinta,
    overflow: 'hidden',
  },
  filaPrevia: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: E.m, padding: E.m },
  filaError: { backgroundColor: C.peligroSuave },
  numeroFila: { ...T.notaFuerte, color: C.texto, width: 56, paddingTop: 2 },
  filaBotonesIzq: { flexDirection: 'row', flexWrap: 'wrap', gap: E.s, alignItems: 'center' },
});
