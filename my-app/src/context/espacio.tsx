import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr';
import { useGlobalSearchParams } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';

import { almacen } from '@/lib/almacen';
import { API_URL, api, CODIGO_CIUDAD, fijarEspacioApi, leerConfigApk, type Institucion, type ModuloInstitucional } from '@/lib/api';

/**
 * Espacio activo:
 * - Por defecto (`codigo === 'CIUDAD'`): muestra los eventos, herramientas y rutas de apoyo de la ciudad
 *   (Alcaldía de Villavicencio), sin mezclar rutas de instituciones educativas.
 * - En una institución educativa (abierta con su QR o APK propio): activa la sección «Mi institución»
 *   y suma las rutas propias de esa institución a las de la ciudad.
 */
type Espacio = {
  codigo: string | null;
  datos: Institucion | null;
  cargando: boolean;
  /** `true` cuando está en el modo por defecto de la ciudad (sin colegio/universidad activo). */
  esCiudad: boolean;
  /** `true` cuando está en una institución educativa (colegio o universidad). */
  esInstitucion: boolean;
  /** `true` cuando la app corre desde el APK exclusivo de esa institución. */
  esFijo: boolean;
  /** `true` si la última sincronización con el servidor tuvo conexión. */
  enLinea: boolean;
  tieneModulo: (m: ModuloInstitucional) => boolean;
  entrar: (codigo: string) => Promise<boolean>;
  salir: () => void;
  recargar: () => void;
  /** Aviso breve cuando la institución o la ciudad publicó actividades nuevas. */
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
  const esFijo = Boolean(configApk?.codigo && configApk.codigo.toUpperCase() !== CODIGO_CIUDAD);

  const [codigo, setCodigo] = useState<string | null>(() => {
    if (!esFijo) almacen.borrar(CLAVE);
    const desdeUrl = typeof inst === 'string' && inst.trim() ? inst.trim().toUpperCase() : null;
    const inicial = configApk?.codigo?.toUpperCase() ?? desdeUrl ?? CODIGO_CIUDAD;
    fijarEspacioApi(inicial);
    return inicial;
  });
  const [datos, setDatos] = useState<Institucion | null>(() => {
    const desdeUrl = typeof inst === 'string' && inst.trim() ? inst.trim().toUpperCase() : null;
    return leerDatosGuardados(configApk?.codigo?.toUpperCase() ?? desdeUrl ?? CODIGO_CIUDAD);
  });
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
      if (esFijo && d.codigo !== CODIGO_CIUDAD) {
        almacen.guardar(CLAVE, d.codigo);
      } else {
        almacen.borrar(CLAVE);
      }
      almacen.guardar(claveDatos(d.codigo), JSON.stringify(d));
      datosRef.current = d;
      setCodigo(d.codigo);
      setDatos(d);
      setEnLinea(true);
      api.plan(d.codigo).catch(() => undefined);

      if (
        silencioso &&
        previo &&
        previo.codigo === d.codigo &&
        d.actividades.some((a) => !previo.actividades.some((p) => p.id === a.id))
      ) {
        mostrarAviso(
          d.codigo === CODIGO_CIUDAD
            ? 'Se actualizaron los próximos eventos de la ciudad.'
            : 'Se actualizaron las próximas actividades de tu institución.'
        );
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
  }, [esFijo, mostrarAviso]);

  // Al abrir con ?inst=CODIGO, con el APK de la institución o por defecto (CIUDAD).
  useEffect(() => {
    const desdeUrl = typeof inst === 'string' && inst.trim() ? inst.trim().toUpperCase() : null;
    const elegido = configApk?.codigo?.toUpperCase() ?? desdeUrl ?? codigo ?? CODIGO_CIUDAD;
    const t = setTimeout(() => {
      cargar(elegido, datosRef.current?.codigo === elegido);
      if (desdeUrl && qr === '1') api.evento('QrEscaneado', undefined, desdeUrl);
    }, 0);
    return () => clearTimeout(t);
  }, [inst, qr, codigo, configApk?.codigo, cargar]);

  // Actualización en vivo por SignalR y al reconectarse a internet.
  useEffect(() => {
    const actual = codigo ?? CODIGO_CIUDAD;
    const conexion = new HubConnectionBuilder()
      .withUrl(`${API_URL}/hubs/verificador`)
      .withAutomaticReconnect()
      .configureLogging(LogLevel.None)
      .build();
    conexion.on('EspacioActualizado', async (cambiado: string) => {
      if (cambiado !== actual) return;
      if (await cargar(actual, true)) {
        mostrarAviso(
          actual === CODIGO_CIUDAD
            ? 'Se actualizaron los eventos y rutas de la ciudad.'
            : 'Tu institución actualizó tu espacio.'
        );
      }
    });
    conexion.onreconnected(() => {
      cargar(actual, true);
    });
    conexion.start().catch(() => undefined);
    return () => {
      conexion.stop();
    };
  }, [codigo, cargar, mostrarAviso]);

  // Sincronización automática al conectarse a internet, volver a la app o periódicamente en segundo plano.
  useEffect(() => {
    const actual = codigo ?? CODIGO_CIUDAD;
    const refrescar = () => {
      cargar(actual, true);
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
    if (codigo && codigo !== CODIGO_CIUDAD) almacen.borrar(claveDatos(codigo));
    almacen.borrar(CLAVE);
    fijarEspacioApi(null);
    cargar(CODIGO_CIUDAD, false);
  }, [codigo, esFijo, cargar]);

  const esCiudad = (datos?.codigo ?? codigo ?? CODIGO_CIUDAD) === CODIGO_CIUDAD;
  const esInstitucion = Boolean(datos && datos.codigo !== CODIGO_CIUDAD);

  const valor: Espacio = {
    codigo,
    datos,
    cargando,
    esCiudad,
    esInstitucion,
    esFijo,
    enLinea,
    tieneModulo: (m) => !!datos?.modulos.includes(m),
    entrar: (c: string) => cargar(c, false),
    salir,
    recargar: () => {
      cargar(codigo ?? CODIGO_CIUDAD, false);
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
