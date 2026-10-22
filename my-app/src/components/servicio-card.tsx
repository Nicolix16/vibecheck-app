import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { Boton, Estado, Etiqueta, Icono, type NombreIcono } from '@/components/ui';
import { C, E, F, N, neo, R, T } from '@/constants/theme';
import type { Categoria, EstadoVigencia, Servicio } from '@/lib/api';
import { escribirWhatsApp, formatearFecha, formatearTelefono, llamar } from '@/lib/contacto';

export const VIGENCIA: Record<EstadoVigencia, { texto: string; icono: NombreIcono; color: string }> = {
  Vigente: { texto: 'Verificado', icono: 'checkmark-circle', color: C.exito },
  PorVencer: { texto: 'Verificación por vencer', icono: 'time', color: C.alerta },
  Vencido: { texto: 'Verificación vencida', icono: 'alert-circle', color: C.peligro },
  SinVerificar: { texto: 'Sin verificar', icono: 'help-circle', color: C.textoSecundario },
};

export const CATEGORIA: Record<Categoria, string> = {
  LineaTelefonica: 'Línea telefónica',
  CentroEscucha: 'Centro de escucha',
  Urgencias: 'Urgencias',
  BienestarInstitucional: 'Bienestar institucional',
};

function textoVerificacion(s: Servicio) {
  const v = VIGENCIA[s.estadoVigencia];
  if (s.diasDesdeVerificacion == null) return v.texto;
  const d = s.diasDesdeVerificacion;
  return `${v.texto} · ${d === 0 ? 'hoy' : d === 1 ? 'ayer' : `hace ${d} días`}`;
}

export function EstadoVigenciaVista({ s }: { s: Servicio }) {
  const v = VIGENCIA[s.estadoVigencia];
  return <Estado icono={v.icono} texto={textoVerificacion(s)} color={v.color} />;
}

function Disponibilidad({ s }: { s: Servicio }) {
  if (s.es24x7) return <Estado icono="ellipse" texto="Abierto 24/7" color={C.exito} />;
  if (s.abiertoAhora) return <Estado icono="ellipse" texto="Abierto ahora" color={C.exito} />;
  return <Estado icono="ellipse-outline" texto="Cerrado ahora" color={C.textoSecundario} />;
}

/**
 * Jerarquía: nombre → tipo y entidad → disponibilidad y verificación → contacto → fuente.
 * El contacto nunca se muestra si el dato no está verificado.
 */
export function ServicioCard({
  s,
  motivos,
  onReportar,
  compacto,
}: {
  s: Servicio;
  motivos?: string[];
  onReportar?: (s: Servicio) => void;
  compacto?: boolean;
}) {
  return (
    <View style={styles.tarjeta}>
      <View style={{ gap: E.xs }}>
        <View style={styles.filaTitulo}>
          <Text style={[styles.nombre, { flexShrink: 1 }]} accessibilityRole="header">
            {s.nombre}
          </Text>
          {s.esDemo && <Etiqueta texto="Dato de prueba" />}
        </View>
        <Text style={[T.cuerpo, { fontSize: 14, color: C.textoSecundario }]}>
          {CATEGORIA[s.categoria]} / {s.entidad}
        </Text>
      </View>

      <View style={styles.meta}>
        <Disponibilidad s={s} />
        <EstadoVigenciaVista s={s} />
        {s.reportesPendientes > 0 && (
          <Estado
            icono="flag"
            texto={`${s.reportesPendientes} ${s.reportesPendientes === 1 ? 'reporte' : 'reportes'} en revisión`}
            color={C.alerta}
          />
        )}
      </View>

      {!compacto && <Text style={[T.cuerpo, { fontSize: 15, lineHeight: 21 }]}>{s.descripcion}</Text>}

      {motivos && motivos.length > 0 && (
        <View style={{ gap: E.xs }}>
          {motivos.map((m) => (
            <View key={m} style={styles.motivo}>
              <Icono nombre="checkmark" tam={16} color={C.violeta} />
              <Text style={[T.nota, { flex: 1, color: C.texto }]}>{m}</Text>
            </View>
          ))}
        </View>
      )}

      {s.contactoOculto ? (
        <View style={styles.oculto}>
          <Icono nombre="eye-off-outline" tam={18} />
          <Text style={[T.nota, { flex: 1 }]}>
            Contacto oculto hasta confirmarlo con una fuente oficial, para no mostrarte un número que podría no
            funcionar.
          </Text>
        </View>
      ) : (
        <View style={{ gap: E.s }}>
          {(s.direccion || !s.es24x7) && (
            <View style={{ gap: 2 }}>
              {s.direccion && <Text style={T.nota}>{s.direccion}</Text>}
              {!s.es24x7 && <Text style={T.nota}>Horario: {s.horario}</Text>}
            </View>
          )}
          <View style={styles.acciones}>
            {s.telefono && (
              <Boton
                texto={`Llamar ${formatearTelefono(s.telefono)}`}
                icono="call"
                etiqueta={`Llamar a ${s.nombre}`}
                onPress={() => llamar(s)}
                style={styles.accion}
              />
            )}
            {s.whatsApp && (
              <Boton
                texto="WhatsApp"
                icono="logo-whatsapp"
                colorIcono={C.whatsapp}
                variante="secundario"
                etiqueta={`Escribir por WhatsApp a ${s.nombre}`}
                onPress={() => escribirWhatsApp(s)}
                style={styles.accion}
              />
            )}
          </View>
        </View>
      )}

      <View style={styles.pie}>
        <Text style={[T.nota, { color: C.textoSecundario, flex: 1, minWidth: 200 }]}>
          Fuente: {s.fuenteNombre}
          {s.fechaVerificacion ? ` · ${formatearFecha(s.fechaVerificacion)}` : ''}
          {s.fuenteUrl ? ' · ' : ''}
          {s.fuenteUrl && (
            <Text style={styles.enlaceFuente} onPress={() => Linking.openURL(s.fuenteUrl!)} accessibilityRole="link">
              ver fuente
            </Text>
          )}
        </Text>
        {onReportar && (
          <Pressable
            onPress={() => onReportar(s)}
            accessibilityRole="button"
            accessibilityLabel={`Reportar un dato que no funciona de ${s.nombre}`}
            hitSlop={8}
            style={styles.reportar}>
            <Icono nombre="flag-outline" tam={14} color={C.textoSecundario} />
            <Text style={T.notaFuerte}>Reportar</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    ...neo(C.superficie, N.sombraPila),
    padding: E.xl,
    gap: E.l,
    marginRight: 7,
    marginBottom: 7,
    flexGrow: 1,
  },
  nombre: { fontSize: 17, lineHeight: 23, fontFamily: F.titulo, color: C.tinta, letterSpacing: -0.3 },
  filaTitulo: { flexDirection: 'row', alignItems: 'center', gap: E.s, flexWrap: 'wrap' },
  meta: { flexDirection: 'row', flexWrap: 'wrap', columnGap: E.l, rowGap: E.xs },
  motivo: { flexDirection: 'row', gap: E.s, alignItems: 'flex-start' },
  oculto: {
    flexDirection: 'row',
    gap: E.s,
    alignItems: 'flex-start',
    backgroundColor: C.neutroSuave,
    borderRadius: R.m,
    borderWidth: 2,
    borderColor: C.tinta,
    borderStyle: 'dashed',
    padding: E.m,
  },
  acciones: { flexDirection: 'row', gap: E.m, flexWrap: 'wrap' },
  accion: { flexGrow: 1, minWidth: 140 },
  pie: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: E.m,
    flexWrap: 'wrap',
    borderTopWidth: 2,
    borderTopColor: C.separador,
    paddingTop: E.m,
    marginTop: 'auto',
  },
  enlaceFuente: { color: C.violeta, fontFamily: F.textoMedio },
  reportar: { flexDirection: 'row', alignItems: 'center', gap: E.xs, minHeight: 32 },
});
