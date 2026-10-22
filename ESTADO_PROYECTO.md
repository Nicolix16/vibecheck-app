# Estado del proyecto — VibeCheck

**Fecha:** 22 de octubre de 2026 · Hackathon Villavicencio 2026 · Reto *Mente Sana Joven*
**Repositorio:** `vibecheck-app/` (backend .NET 10 + frontend Expo). Instrucciones de ejecución en [README.md](README.md).

---

## 1. Resumen en una línea

App que acerca a jóvenes de Villavicencio a servicios de apoyo **verificados** (fuente oficial + fecha), con un guía
(Ajo) que **nunca evalúa a la persona**, y espacios configurables por cada **colegio o universidad** (herramientas,
líneas propias, actividades y plan de bienestar cargado desde Excel) que el estudiante abre con un **QR, sin login**.

## 2. Estado técnico (verificado al cierre)

| Verificación | Resultado |
|---|---|
| Pruebas backend (`dotnet test`) | **145 / 145** pasan |
| Typecheck frontend (`npx tsc --noEmit`) | Sin errores |
| Lint frontend (`npx expo lint`) | Sin errores ni advertencias |
| Build web de producción (`npx expo export -p web`) | Compila |
| API en `http://localhost:5080` y web en `http://localhost:8081` | Funcionando |
| Base de datos de demo | Reiniciada a los datos semilla |

> ⚠️ **Hay cambios sin commitear** (espacios institucionales, login por usuario, actualización en vivo, plan de bienestar
> desde Excel, README y este documento). El último commit es `8dfe9f2 Quitar ruido de la interfaz`.

## 3. Funcionalidades

### Para el estudiante (sin registro)
| Funcionalidad | Dónde | Estado |
|---|---|---|
| Ruta guiada de 3 preguntas con recomendaciones explicadas | `/ruta` | ✅ |
| Directorio verificado con semáforo de vigencia (contacto oculto si >90 días o sin fuente) | `/directorio` | ✅ |
| Reporte anónimo de datos que no funcionan (filtro de datos personales) | Tarjetas de servicio | ✅ |
| Ajo, asistente de rutas (reglas fijas, sin IA generativa, deriva a líneas humanas) | `/asistente` | ✅ |
| Guías («¿Qué pasa cuando llamo?», «No sé qué decir», etc.) con lectura en voz alta | `/guias` | ✅ |
| «Pedir ayuda»: líneas 24/7 verificadas, con respaldo sin conexión | Botón permanente | ✅ |
| Fuente corta visible en cada dato («MinSalud · 19 oct 2026») con detalle a un toque | Todas las tarjetas | ✅ |
| Espacio de su institución vía QR: herramientas, líneas, actividades | `/espacio` | ✅ |
| Plan de bienestar con buscador, filtros y «sugerir» si no existe la actividad | `/plan` | ✅ |
| Módulos: pausa de respiración, Pomodoro, lista de pendientes (local), cuidar a Ajo | Dentro del espacio | ✅ |
| Actualización en vivo cuando la institución cambia algo (SignalR + aviso de Ajo) | Global | ✅ |
| Sugerencias anónimas al equipo de desarrollo | Espacio y plan | ✅ |

### Para cada institución (usuario y clave individuales)
| Funcionalidad | Estado |
|---|---|
| Login por **usuario (correo) + clave**, un administrador por persona | ✅ |
| Activar/desactivar módulos con interruptores | ✅ |
| QR generado automáticamente + «Ver como estudiante» | ✅ |
| Líneas de bienestar propias (fuente y fecha automáticas, semáforo de 90 días, reconfirmar/quitar) | ✅ |
| Actividades puntuales (publicar/quitar) | ✅ |
| **Plan de bienestar desde Excel**: plantilla descargable → vista previa con errores por fila → publicar | ✅ |
| Sugerencias al equipo de desarrollo | ✅ |

### Para el equipo VibeCheck (panel del verificador, `/verificador`)
| Funcionalidad | Estado |
|---|---|
| Reportes en tiempo real (SignalR) y re-verificación con fuente obligatoria | ✅ |
| Servicios por re-verificar y métricas anónimas agregadas | ✅ |
| Registrar instituciones con su administrador (clave mostrada una sola vez) | ✅ |
| Ver sugerencias de estudiantes e instituciones | ✅ |

## 4. Credenciales de demostración (datos ficticios)

| Rol | Usuario | Clave |
|---|---|---|
| Verificador (equipo VibeCheck) | — | `demo-local` |
| Admin **[Demo] Colegio Los Llanos** (`COL-DEMO-01`) | `bienestar@colegio-demo.test` | `colegio-demo` |
| Admin **[Demo] Universidad del Meta** (`UNI-DEMO-01`) | `bienestar@universidad-demo.test` | `universidad-demo` |

Planes de bienestar de ejemplo: el colegio ofrece natación, taekwondo, danza llanera, pintura, banda marcial y ajedrez;
la universidad, fútbol, voleibol, gimnasio, yoga, coro, teatro, tutorías de cálculo y club de lectura.

**Reiniciar la demo:** detener la API, borrar `backend/src/VibeCheck.Api/vibecheck.db` y volver a iniciarla.

## 5. Salvaguardas del reto y cómo se cumplen

| Regla del reto | Cómo la cumple la app |
|---|---|
| Ningún teléfono sin fuente oficial y fecha | Cada dato muestra fuente y fecha; sin verificación o con más de 90 días el contacto se **oculta** |
| No diagnosticar, no calificar riesgo | No hay registro de ánimo ni puntajes; Ajo responde igual a cualquier mensaje emocional y deriva a líneas humanas |
| Chatbots no actúan como profesional | Asistente de reglas fijas con límites visibles; pruebas que impiden afirmar datos no verificados |
| Cero datos personales/de salud | Estudiantes sin cuenta; reportes, sugerencias y comentarios rechazan teléfonos, correos y documentos; pendientes y juego solo en el dispositivo; métricas solo agregadas |
| Cero credenciales en el código | Claves de administradores guardadas como hash (PBKDF2); clave del verificador por configuración |
| Datos sintéticos | Servicios e instituciones de prueba marcados «Dato de prueba» / «Institución ficticia»; sus números no se marcan |

## 6. Arquitectura

```
backend/src/VibeCheck.Api/
  Domain/      Servicio, Reporte, Evento, Institucion, AdminInstitucional, OfertaBienestar, Actividad, Sugerencia
  Logic/       RutaGuiada · Vigencia · Horario · Asistente · Privacidad · PlanBienestar · PlanExcel (lógica probada)
  Endpoints/   Public · Admin (verificador) · Institucion (panel institucional + plan Excel)
  Hubs/        VerificadorHub (reportes, servicios, métricas y espacios en vivo)
  Data/        AppDb (EF Core + SQLite) · Semilla
backend/tests/ 145 pruebas xUnit (ruta, asistente, vigencia, privacidad, horarios, API, instituciones, plan Excel)

my-app/src/
  app/         index · ruta · asistente · directorio · guias · espacio · plan · colegio (panel institucional) · verificador
  components/  ui · ajo · animacion · modulos · servicio-card · fuente · modales · app-shell · apoyo-chat
  context/     espacio (QR → configuración, actualización en vivo)
  lib/         api (cliente HTTP, espacio activo, subida de Excel) · contacto · accesibilidad · almacen
```

Dependencias agregadas en esta etapa: **ClosedXML** (MIT, leer/generar Excel), **expo-document-picker** (elegir el archivo),
`@expo/vector-icons`, `@microsoft/signalr`, `expo-speech`, `expo-clipboard`, `QRCoder`.

## 7. Pendiente / conocido

### Antes de entregar
- [ ] **Commit** de todos los cambios (ver sección 2).
- [ ] **Documentos de entrega** del reto: evidencia TRL 4 (tabla de casos de prueba), plan de operación, registro de cambios y fuentes, declaración del equipo (herramientas, licencias, uso de asistentes de IA).
- [ ] **Guion del pitch** (5 min) y ensayo de la demo.
- [ ] Configurar IP o túnel para que celulares reales abran la app y el QR (ver README).
- [ ] Verificar con fuente oficial: línea 123, nombre de la línea 01 8000 931 089, guías marcadas como borrador.
- [ ] **Rotar la clave de Supabase** que quedó en el historial (`my-app/legacy/supabase.ts`).
- [ ] Corregir `redefinicion_vibecheck.md`: aún menciona el número incorrecto de Yo Te Escucho (316 875 0876).

### Sin probar en navegador (cubierto por pruebas del backend)
- Elegir el archivo con el selector del sistema en el panel institucional (la subida multipart sí se probó desde la página).
- Formulario «Registrar institución» y lista de sugerencias del verificador.
- Publicar/quitar actividades puntuales; aviso en vivo en vista móvil; celular real / Expo Go.

### Limitaciones del prototipo (TRL 4)
- Sesiones de administradores en memoria: reiniciar la API las cierra.
- Un solo administrador por institución en la demo (el modelo ya admite varios).
- No hay recuperación de clave ni gestión de administradores desde la interfaz.
- El nombre bajo «VibeCheck» corresponde al espacio de estudiante recordado en el dispositivo, no al administrador conectado.
- En capturas automáticas a veces el contenido aparece semitransparente durante la animación de entrada; en uso normal termina en < 0,6 s.

## 8. Próximos pasos sugeridos (para el pitch)
- **App nativa con EAS Update**: actualizaciones automáticas al abrir la app, sin pasar por la tienda.
- **Convenio con la Secretaría de Salud** para la verificación oficial de líneas.
- Solicitudes de registro y de corrección de datos propuestas por instituciones o ciudadanos, siempre aprobadas por el verificador.
- Validación de correos institucionales (dominio `.edu.co`) para administradores.
- Sesiones persistentes y gestión de varios administradores por institución.
