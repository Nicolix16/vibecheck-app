# VibeCheck — Rutas de apoyo verificadas (Villavicencio)

Prototipo TRL 4 para el reto **Mente Sana Joven** (Hackathon Villavicencio 2026).
Ayuda a jóvenes a encontrar el servicio de orientación correcto con **fuente oficial y fecha de verificación**.
No diagnostica, no evalúa a la persona y no reemplaza a un profesional.

| Parte | Tecnología | Carpeta |
|---|---|---|
| Backend | .NET 10 · ASP.NET Core Minimal API · EF Core + SQLite · SignalR | `backend/` |
| Pruebas | xUnit (93 casos, datos sintéticos) | `backend/tests/` |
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

Pantallas: Inicio, Ruta (3 preguntas), Ajo (asistente de rutas), Directorio, Guías, Colegios (`/colegio`)
y Panel del verificador (`/verificador`, protegido con clave).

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
