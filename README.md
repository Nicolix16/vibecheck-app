# VibeCheck — Rutas de apoyo verificadas (Villavicencio)

Prototipo TRL 4 para el reto **Mente Sana Joven** (Hackathon Villavicencio 2026).
Ayuda a jóvenes a encontrar el servicio de orientación correcto con **fuente oficial y fecha de verificación**.
No diagnostica, no evalúa a la persona y no reemplaza a un profesional.

| Parte | Tecnología | Carpeta |
|---|---|---|
| Backend | .NET 10 · ASP.NET Core Minimal API · EF Core + SQLite · SignalR | `backend/` |
| Pruebas | xUnit (145 casos, datos sintéticos) | `backend/tests/` |
| Frontend | Expo + React Native (web y móvil) · Reanimated | `my-app/` |

## Requisitos

- .NET SDK 10
- Node.js 20 o superior

## 1. Backend (API en http://localhost:5080)

```bash
cd backend
dotnet run --project src/VibeCheck.Api --launch-profile http
```

- Documentación interactiva: http://localhost:5080/swagger
- La base SQLite (`src/VibeCheck.Api/vibecheck.db`) se crea sola con los datos semilla.
- **Volver al estado inicial de la demo:** detén la API, borra `vibecheck.db` y vuelve a iniciarla.
- Clave del panel del verificador en desarrollo: `demo-local` (`appsettings.Development.json`).
  En cualquier otro entorno define la variable `Admin__Clave`.

Pruebas:

```bash
cd backend
dotnet test
```

## 2. Frontend (web en http://localhost:8081)

```bash
cd my-app
npm install
npx expo start --web --port 8081
```

Pantallas: Inicio, Ruta (3 preguntas), Ajo (asistente de rutas), Directorio, Guías,
Mi institución (`/espacio`), Plan de bienestar (`/plan`), Acceso para instituciones (`/colegio`)
y Panel del verificador (`/verificador`).

## Espacios institucionales

Cada colegio o universidad tiene su propio espacio dentro de la misma app:

1. El equipo VibeCheck registra la institución desde el **Panel del verificador** («Registrar institución») junto con
   el usuario (correo institucional) de su responsable de bienestar; la clave se genera y se muestra una sola vez.
2. Cada administrador entra por **Acceso instituciones** (barra lateral, o `/colegio`) con **su propio usuario y clave** y:
   - activa herramientas para sus estudiantes: **Pausa de respiración, Pomodoro, Lista de pendientes, Cuidar a Ajo**;
   - publica sus líneas de bienestar (la fuente es la institución y la fecha es la del registro; siguen el semáforo
     de vigencia y se ocultan si no se reconfirman en 90 días);
   - publica actividades y descarga su **QR**, que se genera solo;
   - carga su **plan de bienestar desde Excel** (ver abajo).
3. El estudiante escanea el QR → la app abre `Mi institución` con esa configuración. **Sin login ni datos personales**;
   el dispositivo solo recuerda el código. Las líneas de la institución también aparecen en el directorio, la ruta y Ajo.
   Cuando el administrador cambia algo, las apps abiertas en ese espacio se actualizan **en vivo** (SignalR) y Ajo lo avisa;
   al volver a la app también se trae la configuración más reciente.
4. Estudiantes e instituciones pueden enviar **sugerencias** anónimas que ve el equipo de desarrollo en el panel del verificador.

### Plan de bienestar desde Excel

Cada institución tiene una oferta distinta (una ofrece fútbol y voleibol; otra, natación y taekwondo).

1. En el panel, «Descargar plantilla» baja `plantilla-plan-bienestar.xlsx` (hojas *Plan*, *Instrucciones* y lista de categorías).
   Columnas: Actividad, Categoría, Días, Hora inicio, Hora fin, Lugar (obligatorias) y Descripción, Inscripción, Cupos.
   Días admite «Lunes y miércoles», «Mar, Jue», «L-V», «Lunes a viernes», «Fin de semana»; horas «16:00», «4:00 pm»
   o celdas con formato de hora.
2. «Cargar Excel» muestra una **vista previa** con los errores de cada fila («Fila 7: la hora de fin…»). Si hay errores,
   no se publica nada.
3. «Publicar plan» reemplaza el plan anterior y los estudiantes lo ven al instante.
4. El estudiante abre **Plan de bienestar** desde «Mi institución»: buscador (sin tildes ni mayúsculas), filtros por
   categoría y «Hoy», y marcas «Hoy» / «En curso ahora». Si busca algo que no existe («taekwondo»), Ajo le dice que la
   institución no lo ofrece y puede **sugerirlo** con un toque.

Ninguna herramienta mide ni registra el estado emocional; pendientes y juego se guardan solo en el dispositivo.

Administradores de demostración (instituciones ficticias, datos de prueba; también aparecen en la pantalla de acceso):

| Institución | Usuario | Clave |
|---|---|---|
| [Demo] Colegio Los Llanos (`COL-DEMO-01`) | `bienestar@colegio-demo.test` | `colegio-demo` |
| [Demo] Universidad del Meta (`UNI-DEMO-01`) | `bienestar@universidad-demo.test` | `universidad-demo` |

### Actualizaciones de la app

- **Configuración de cada institución:** no requiere actualizar nada; la app la descarga del servidor y se refresca en vivo.
- **Versión web / instalada desde el navegador (PWA):** siempre carga la última versión publicada.
- **App nativa (próximo paso):** con **EAS Update** de Expo, la app instalada revisa al abrirse si hay una versión nueva,
  la descarga sola y la aplica en el siguiente arranque, sin pasar por la tienda.

### Probar desde un celular (misma red Wi-Fi)

1. Averigua la IP del computador (por ejemplo `192.168.1.20`).
2. Inicia el frontend apuntando a esa IP:

   ```bash
   cd my-app
   EXPO_PUBLIC_API_URL=http://192.168.1.20:5080 npx expo start --web --port 8081
   ```

3. Abre `http://192.168.1.20:8081` en el celular. La API ya escucha en todas las interfaces (`0.0.0.0:5080`).

Para que el QR de Colegios abra la app en el celular, abre la página de Colegios desde esa misma IP
(el QR usa la dirección con la que se abrió la app).

## Datos

- **Reales con fuente:** Línea 106, Yo Te Escucho Villavicencio (316 390 7010) y 01 8000 931 089
  — Directorio de salud mental de MinSalud, citado en el Kickoff (consultado el 19 oct 2026).
- **Sin verificar (contacto oculto):** 123, Bienestar Unillanos, Urgencias del Hospital Departamental.
- **Ficticios** (etiquetados «Dato de prueba»; sus números no se marcan): sirven para demostrar el semáforo de vigencia.

Ningún dato personal ni de salud se guarda: la ruta y el asistente no almacenan respuestas; los reportes son anónimos
y rechazan teléfonos, correos o documentos; las métricas son solo conteos agregados.

## Estructura

```
backend/src/VibeCheck.Api/
  Domain/      entidades y enums
  Logic/       RutaGuiada, Vigencia, Horario, Asistente, Privacidad (lógica probada)
  Endpoints/   API pública y del verificador
  Hubs/        SignalR (reportes en tiempo real)
  Data/        DbContext y datos semilla
my-app/src/
  app/         pantallas (Expo Router)
  components/  UI compartida, Ajo, tarjetas, modales, animaciones
  data/        guías, líneas de respaldo sin conexión
  lib/         cliente de API, contacto, accesibilidad
my-app/legacy/ versión anterior retirada (ver su README)
```
