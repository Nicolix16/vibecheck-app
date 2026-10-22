import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr';
import { useGlobalSearchParams } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';

import { almacen } from '@/lib/almacen';
import { API_URL, api, fijarEspacioApi, leerConfigApk, type Institucion, type ModuloInstitucional } from '@/lib/api';

/**
 * Espacio institucional:
 * - Usuario por defecto: `codigo` y `datos` son `null`; no existe la sección "Mi institución"
 *   ni se mezclan números institucionales en las vistas por defecto.
 * - Usuario con la versión de su institución (descargada con el QR propio de esa institución):
 *   activa automáticamente su sección "Mi institución", guarda copia local y sincroniza
 *   las próximas actividades apenas se conecta a internet, sin volver a descargar el APK.
 */
type Espacio = {
  codigo: string | null;
  datos: Institucion | null;
  cargando: boolean;
  /** `true` cuando la app corre desde el APK exclusivo de esa institución. */
  esFijo: boolean;
  /** `true` si la última sincronización con el servidor tuvo conexión. */
  enLinea: boolean;
  tieneModulo: (m: ModuloInstitucional) => boolean;
  entrar: (codigo: string) => Promise<boolean>;
  salir: () => void;
  recargar: () => void;
  /** Aviso breve cuando la institución cambió algo o publicó actividades nuevas. */
  aviso: string | null;
  cerrarAviso: () => void;
};

const CLAVE = 'vc.espacio';
const claveDatos = (codigo: string) => `vc.espacio.datos.${codigo.toUpperCase()}`;

function leerDatosGuardados(codigo: string | null): Institucion | null {
  if (!codigo) return null;
  try {
    const raw = almacen.leer(claveDatos(codigo));
    if (raw) return JSON.parse(raw) as Institucion;
  } catch {
    // ignorar caché corrupta
  }
  const cfg = leerConfigApk();
  if (cfg?.codigo?.toUpperCase() === codigo.toUpperCase() && cfg.datos) {
    return cfg.datos;
  }
  return null;
}

const EspacioContext = createContext<Espacio | null>(null);

export function EspacioProvider({ children }: { children: ReactNode }) {
  const { inst, qr } = useGlobalSearchParams<{ inst?: string; qr?: string }>();
  const configApk = leerConfigApk();
  const esFijo = Boolean(configApk?.codigo);

  const [codigo, setCodigo] = useState<string | null>(() => {
    const inicial = configApk?.codigo?.toUpperCase() ?? almacen.leer(CLAVE);
    fijarEspacioApi(inicial);
    return inicial;
  });
  const [datos, setDatos] = useState<Institucion | null>(() => leerDatosGuardados(
    configApk?.codigo?.toUpperCase() ?? almacen.leer(CLAVE)
  ));
  const [cargando, setCargando] = useState(false);
  const [enLinea, setEnLinea] = useState(true);
  const [aviso, setAviso] = useState<string | null>(null);
  const temporizadorAviso = useRef<ReturnType<typeof setTimeout> | null>(null);
  const datosRef = useRef<Institucion | null>(datos);

  useEffect(() => {
    datosRef.current = datos;
  }, [datos]);

  const mostrarAviso = useCallback((texto: string) => {
    setAviso(texto);
    if (temporizadorAviso.current) clearTimeout(temporizadorAviso.current);
    temporizadorAviso.current = setTimeout(() => setAviso(null), 5000);
  }, []);

  const cargar = useCallback(async (c: string, silencioso = false) => {
    const normalizado = c.trim().toUpperCase();
    if (!silencioso) setCargando(true);
    try {
      const d = await api.institucion(normalizado);
      const previo = datosRef.current;
      fijarEspacioApi(d.codigo);
      almacen.guardar(CLAVE, d.codigo);
      almacen.guardar(claveDatos(d.codigo), JSON.stringify(d));
      datosRef.current = d;
      setCodigo(d.codigo);
      setDatos(d);
      setEnLinea(true);
      // Actualiza también la caché del plan de bienestar cuando hay internet.
      api.plan(d.codigo).catch(() => undefined);

      if (
        silencioso &&
        previo &&
        previo.codigo === d.codigo &&
        d.actividades.some((a) => !previo.actividades.some((p) => p.id === a.id))
      ) {
        mostrarAviso('Se actualizaron las próximas actividades de tu institución.');
      }
      return true;
    } catch {
      setEnLinea(false);
      const respaldo = leerDatosGuardados(normalizado);
      if (respaldo) {
        fijarEspacioApi(respaldo.codigo);
        datosRef.current = respaldo;
        setCodigo(respaldo.codigo);
        setDatos(respaldo);
        return true;
      }
      return false;
    } finally {
      if (!silencioso) setCargando(false);
    }
  }, [mostrarAviso]);

  // Al abrir con ?inst=CODIGO o con el APK de la institución se activa ese espacio.
  useEffect(() => {
    const desdeUrl = typeof inst === 'string' && inst.trim() ? inst.trim().toUpperCase() : null;
    const elegido = configApk?.codigo?.toUpperCase() ?? desdeUrl ?? codigo;
    if (!elegido) return;
    const t = setTimeout(() => {
      cargar(elegido, datosRef.current?.codigo === elegido);
      if (desdeUrl && qr === '1') api.evento('QrEscaneado', undefined, desdeUrl);
    }, 0);
    return () => clearTimeout(t);
  }, [inst, qr, codigo, configApk?.codigo, cargar]);

  // Actualización en vivo por SignalR y al reconectarse a internet.
  useEffect(() => {
    if (!codigo) return;
    const conexion = new HubConnectionBuilder()
      .withUrl(`${API_URL}/hubs/verificador`)
      .withAutomaticReconnect()
      .configureLogging(LogLevel.None)
      .build();
    conexion.on('EspacioActualizado', async (cambiado: string) => {
      if (cambiado !== codigo) return;
      if (await cargar(codigo, true)) {
        mostrarAviso('Tu institución actualizó tu espacio.');
      }
    });
    conexion.onreconnected(() => {
      cargar(codigo, true);
    });
    conexion.start().catch(() => undefined);
    return () => {
      conexion.stop();
    };
  }, [codigo, cargar, mostrarAviso]);

  // Sincronización automática al conectarse a internet, volver a la app o periódicamente en segundo plano.
  useEffect(() => {
    if (!codigo) return;
    const refrescar = () => {
      cargar(codigo, true);
    };
    const intervalo = setInterval(refrescar, 15000);

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const alVisibilidad = () => document.visibilityState === 'visible' && refrescar();
      window.addEventListener('online', refrescar);
      document.addEventListener('visibilitychange', alVisibilidad);
      return () => {
        clearInterval(intervalo);
        window.removeEventListener('online', refrescar);
        document.removeEventListener('visibilitychange', alVisibilidad);
      };
    }
    const sub = AppState.addEventListener('change', (estado) => estado === 'active' && refrescar());
    return () => {
      clearInterval(intervalo);
      sub.remove();
    };
  }, [codigo, cargar]);

  const salir = useCallback(() => {
    if (esFijo) return;
    if (codigo) almacen.borrar(claveDatos(codigo));
    almacen.borrar(CLAVE);
    fijarEspacioApi(null);
    setCodigo(null);
    setDatos(null);
  }, [codigo, esFijo]);

  const valor: Espacio = {
    codigo,
    datos,
    cargando,
    esFijo,
    enLinea,
    tieneModulo: (m) => !!datos?.modulos.includes(m),
    entrar: (c: string) => cargar(c, false),
    salir,
    recargar: () => {
      if (codigo) cargar(codigo, false);
    },
    aviso,
    cerrarAviso: () => setAviso(null),
  };

  return <EspacioContext.Provider value={valor}>{children}</EspacioContext.Provider>;
}

export function useEspacio() {
  const ctx = useContext(EspacioContext);
  if (!ctx) throw new Error('useEspacio debe usarse dentro de EspacioProvider');
  return ctx;
}
