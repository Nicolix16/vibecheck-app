import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr';
import { useGlobalSearchParams } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';

import { almacen } from '@/lib/almacen';
import { API_URL, api, fijarEspacioApi, type Institucion, type ModuloInstitucional } from '@/lib/api';

/**
 * Espacio institucional: el QR de un colegio o universidad abre la app con `?inst=CODIGO`.
 * Sin login para el estudiante: solo se recuerda el código en el dispositivo para mostrar
 * las líneas, actividades y herramientas que su institución activó.
 */
type Espacio = {
  codigo: string | null;
  datos: Institucion | null;
  cargando: boolean;
  tieneModulo: (m: ModuloInstitucional) => boolean;
  entrar: (codigo: string) => Promise<boolean>;
  salir: () => void;
  recargar: () => void;
  /** Aviso breve cuando la institución cambió algo mientras la app estaba abierta. */
  aviso: string | null;
  cerrarAviso: () => void;
};

const CLAVE = 'vc.espacio';
const EspacioContext = createContext<Espacio | null>(null);

export function EspacioProvider({ children }: { children: ReactNode }) {
  const { inst, qr } = useGlobalSearchParams<{ inst?: string; qr?: string }>();
  const [codigo, setCodigo] = useState<string | null>(() => {
    const guardado = almacen.leer(CLAVE);
    fijarEspacioApi(guardado); // las primeras consultas ya incluyen el espacio recordado
    return guardado;
  });
  const [datos, setDatos] = useState<Institucion | null>(null);
  const [cargando, setCargando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const temporizadorAviso = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cargar = useCallback(async (c: string) => {
    setCargando(true);
    try {
      const d = await api.institucion(c);
      fijarEspacioApi(d.codigo);
      almacen.guardar(CLAVE, d.codigo);
      setCodigo(d.codigo);
      setDatos(d);
      return true;
    } catch {
      return false;
    } finally {
      setCargando(false);
    }
  }, []);

  // Al abrir el QR (o un enlace con ?inst=) se activa ese espacio.
  useEffect(() => {
    const desdeUrl = typeof inst === 'string' && inst.trim() ? inst.trim().toUpperCase() : null;
    const elegido = desdeUrl ?? codigo;
    if (!elegido || datos?.codigo === elegido) return;
    const t = setTimeout(() => {
      cargar(elegido);
      if (desdeUrl && qr === '1') api.evento('QrEscaneado', undefined, desdeUrl);
    }, 0);
    return () => clearTimeout(t);
  }, [inst, qr, codigo, datos?.codigo, cargar]);

  // Actualización en vivo: el panel institucional avisa por SignalR y la app recarga la configuración.
  useEffect(() => {
    if (!codigo) return;
    const conexion = new HubConnectionBuilder()
      .withUrl(`${API_URL}/hubs/verificador`)
      .withAutomaticReconnect()
      .configureLogging(LogLevel.None)
      .build();
    conexion.on('EspacioActualizado', async (cambiado: string) => {
      if (cambiado !== codigo) return;
      if (await cargar(codigo)) {
        setAviso('Tu institución actualizó tu espacio.');
        if (temporizadorAviso.current) clearTimeout(temporizadorAviso.current);
        temporizadorAviso.current = setTimeout(() => setAviso(null), 5000);
      }
    });
    conexion.start().catch(() => undefined);
    return () => {
      conexion.stop();
    };
  }, [codigo, cargar]);

  // Al volver a la app (o a la pestaña) se trae la configuración más reciente.
  useEffect(() => {
    if (!codigo) return;
    const refrescar = () => cargar(codigo);
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const alCambiar = () => document.visibilityState === 'visible' && refrescar();
      document.addEventListener('visibilitychange', alCambiar);
      return () => document.removeEventListener('visibilitychange', alCambiar);
    }
    const sub = AppState.addEventListener('change', (estado) => estado === 'active' && refrescar());
    return () => sub.remove();
  }, [codigo, cargar]);

  const salir = useCallback(() => {
    almacen.borrar(CLAVE);
    fijarEspacioApi(null);
    setCodigo(null);
    setDatos(null);
  }, []);

  const valor: Espacio = {
    codigo,
    datos,
    cargando,
    tieneModulo: (m) => !!datos?.modulos.includes(m),
    entrar: cargar,
    salir,
    recargar: () => {
      if (codigo) cargar(codigo);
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
