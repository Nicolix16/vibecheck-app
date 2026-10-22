# VibeCheck — Hoja de ruta del equipo

Documento de trabajo para continuar el proyecto en equipo. Reúne **lo que ya está hecho**, **lo que falta** y
**lo que toca mejorar**, junto con las ideas y decisiones acordadas durante la Hackathon.

- Cómo ejecutar el proyecto: [README.md](README.md)
- Foto técnica del estado al 22 oct 2026: [ESTADO_PROYECTO.md](ESTADO_PROYECTO.md)

> **Regla de oro del proyecto:** VibeCheck **no evalúa a la persona**: la conecta con servicios verificados.
> Toda funcionalidad nueva debe pasar el [checklist de salvaguardas](#7-checklist-de-salvaguardas-para-cada-cambio) antes de integrarse.

---

## Índice

1. [Visión y decisiones tomadas](#1-visión-y-decisiones-tomadas)
2. [Lo que ya está hecho](#2-lo-que-ya-está-hecho)
3. [Lo que falta](#3-lo-que-falta)
4. [Lo que toca mejorar](#4-lo-que-toca-mejorar)
5. [Especificación: plan de bienestar visual con imágenes](#5-especificación-plan-de-bienestar-visual-con-imágenes)
6. [Ideas para después (backlog)](#6-ideas-para-después-backlog)
7. [Checklist de salvaguardas para cada cambio](#7-checklist-de-salvaguardas-para-cada-cambio)
8. [Forma de trabajo del equipo](#8-forma-de-trabajo-del-equipo)
9. [Preguntas abiertas](#9-preguntas-abiertas)

---

## 1. Visión y decisiones tomadas

**Problema (reto Mente Sana Joven):** los servicios de apoyo existen, pero un joven no sabe a quién llamar, le da
miedo o encuentra números que ya no funcionan.

**Propuesta:** un directorio que **se verifica a sí mismo** (fuente + fecha; si un dato no está confirmado, no se
muestra), un guía amable (Ajo) que acompaña a dar el primer paso, y una **plataforma para instituciones educativas**
donde cada colegio o universidad configura su propio espacio de bienestar, que los estudiantes abren con un QR.

### Decisiones y por qué (no revertir sin discutirlo en equipo)

| Decisión | Motivo |
|---|---|
| Sin registro de ánimo ni alertas de «días difíciles» | El reto prohíbe calificar riesgo y usar datos de salud. |
| Ajo es **guía de la app**, no compañero emocional | Su expresión refleja lo que pasa en la app, nunca el ánimo de la persona. |
| Asistente con **reglas fijas**, sin IA generativa | «IA con límites»: solo información validada y derivación a personas. |
| Nada de «100 % confidencial», «gratuito» o «entrenado» sin verificar | Regla de información validada; hay pruebas que lo impiden. |
| Fuentes en **versión corta** con detalle a un toque | La fuente y la fecha son obligatorias, pero no deben saturar la interfaz. |
| Estudiantes **sin login**; administradores **con usuario y clave** | Privacidad del estudiante; responsabilidad de quien publica. |
| Se quitó «Salir rápido» | Decisión del equipo. |
| Se retiraron tareas y Pomodoro del inicio, y luego volvieron como **módulos opcionales por institución** | Quedan fuera del flujo principal y cada institución decide si los activa. |
| Mismo código para todas las instituciones (no una app por colegio) | El QR abre la misma app con la configuración de cada institución. |

---

## 2. Lo que ya está hecho

Todo lo marcado está implementado y verificado (145 pruebas backend, typecheck y lint limpios, build web).

### Para el estudiante
- [x] **Inicio** con una acción principal («Empezar ruta en 3 toques»), Ajo y líneas directas 24/7.
- [x] **Ruta guiada** de 3 preguntas (para quién, qué necesita, canal) con recomendaciones explicadas.
- [x] **Directorio verificado** con semáforo de vigencia: vigente ≤30 días, por vencer ≤90, vencido o sin fuente → **contacto oculto**.
- [x] **Fuente corta** en cada dato («MinSalud · 19 oct 2026») con el detalle completo a un toque.
- [x] **Reporte anónimo** de datos que no funcionan (rechaza teléfonos, correos y documentos en el comentario).
- [x] **Ajo, asistente de rutas** (chat): pena de llamar, guion rompehielo, mitos vs. realidad (corregidos), líneas 24/7.
- [x] **Guías** con lectura en voz alta (estado «borrador pendiente de validación» visible).
- [x] **«Pedir ayuda»** siempre visible, con copia local si no hay conexión.
- [x] **Mi institución** (abre con el QR): herramientas, líneas propias y actividades de su institución.
- [x] **Módulos activables por institución:** pausa de respiración (1 min, sin afirmaciones de salud), Pomodoro,
      lista de pendientes (solo en el dispositivo), cuidar a Ajo (juego sin medir el ánimo).
- [x] **Plan de bienestar** con buscador (sin tildes ni mayúsculas), filtros por categoría y «Hoy», marcas «Hoy» y
      «En curso ahora». Si no existe la actividad, Ajo lo dice y ofrece **sugerirla** a la institución.
- [x] **Actualización en vivo** (SignalR): si la institución cambia algo, la app se actualiza y Ajo avisa.
- [x] **Sugerencias anónimas** al equipo de desarrollo.

### Para cada institución (panel `/colegio`)
- [x] **Login por usuario (correo) y clave**, individual por persona; claves guardadas como hash.
- [x] Interruptores para activar módulos.
- [x] **QR automático** + «Ver como estudiante» + descarga.
- [x] **Líneas de bienestar propias** (fuente y fecha automáticas, reconfirmar, quitar, semáforo de 90 días).
- [x] **Actividades puntuales** (publicar/quitar).
- [x] **Plan de bienestar desde Excel:** plantilla descargable (instrucciones, ejemplos, lista de categorías) →
      vista previa con errores por fila → publicar (reemplaza el plan; nada se publica a medias).
- [x] Sugerencias al equipo de desarrollo.

### Para el equipo VibeCheck (panel `/verificador`)
- [x] Reportes en tiempo real, re-verificación con fuente obligatoria, servicios por re-verificar.
- [x] Métricas anónimas agregadas (sin datos de personas).
- [x] **Registro de instituciones** con su administrador (la clave se muestra una sola vez).
- [x] Lista de sugerencias.

### Calidad y diseño
- [x] Sistema de diseño (neobrutalismo suave): tokens de color, tipografía (Fredoka y Quicksand), espaciado y componentes reutilizables.
- [x] Animaciones con Reanimated (entradas escalonadas, Ajo flotando, transiciones) respetando «reducir movimiento».
- [x] Accesibilidad: roles y etiquetas, foco visible con teclado, estados de interruptores y casillas, lectura en voz alta.
- [x] Responsive (escritorio con panel lateral, móvil con pestañas).

---

## 3. Lo que falta

Ordenado por prioridad. Cada ítem tiene un **responsable** por asignar.

### P0 — Obligatorio para la entrega del reto
| # | Tarea | Responsable | Notas |
|---|---|---|---|
| 1 | **Commit y push** de todos los cambios | | Hoy hay trabajo sin commitear (ver `git status`). |
| 2 | **Evidencia TRL 4**: tabla de casos de prueba (entrada, esperado, obtenido) | | Base: pruebas `CP01–CP12`, `AS01–AS19`, `IN01–IN12`, `PB01–PB10`, `PA01–PA05`. |
| 3 | **Plan de operación**: quién verifica, cada cuánto y cómo se reporta un número caído | | Ya está en el producto (semáforo, reportes, panel); falta el documento. |
| 4 | **Registro de cambios y fuentes** | | Incluir lo retirado de la versión anterior y por qué (`my-app/legacy/README.md`). |
| 5 | **Declaración del equipo**: trabajo previo, herramientas, librerías y licencias, uso de asistentes de IA | | Ver dependencias en `ESTADO_PROYECTO.md`. |
| 6 | **Guion del pitch (5 min)** y ensayo de la demo | | Historia: «un número que no contesta es una puerta cerrada». |
| 7 | Demo con celulares: IP o túnel para que el QR abra la app | | Instrucciones en el README. |

### P1 — Datos y seguridad
| # | Tarea | Notas |
|---|---|---|
| 8 | Verificar con fuente oficial la **línea 123** y el nombre de la **01 8000 931 089** | Hoy el 123 está oculto (sin verificar). |
| 9 | Validar las **guías en borrador** con la Secretaría de Salud | Están marcadas como borrador en la app. |
| 10 | **Rotar la clave de Supabase** que quedó en el historial (`my-app/legacy/supabase.ts`) | Aunque el código ya no la usa. |
| 11 | Corregir `redefinicion_vibecheck.md`: número de Yo Te Escucho incorrecto (316 875 0876) | El correcto es **316 390 7010**. |

### P2 — Funcionalidades acordadas, aún sin construir
| # | Funcionalidad | Detalle |
|---|---|---|
| 12 | **Plan de bienestar visual con imágenes** | Ver la [especificación completa](#5-especificación-plan-de-bienestar-visual-con-imágenes). |
| 13 | **Solicitudes de registro y corrección** | Una institución no registrada propone sus líneas; cualquiera propone «el número correcto es…». Todo entra como **solicitud pendiente** y solo se publica cuando el verificador la aprueba con fuente oficial. |
| 14 | **Gestión de administradores** desde el panel | Invitar a otro miembro del equipo de bienestar, desactivar, cambiar clave, recuperar clave. |
| 15 | **App nativa con EAS Update** | Publicar en las tiendas y actualizar sola al abrir, sin pasar por la tienda. |
| 16 | **Instalar como app desde el navegador (PWA)** | Ícono en la pantalla de inicio al escanear el QR; copia sin conexión. |

---

## 4. Lo que toca mejorar

### Producto y UX
- [ ] **Separar el rol de administrador del espacio de estudiante** en el mismo dispositivo: hoy el nombre bajo «VibeCheck» es el del espacio recordado, aunque el administrador conectado sea de otra institución.
- [ ] Mostrar los horarios del plan también en formato de 12 horas («4:00 p. m. – 6:00 p. m.») según preferencia.
- [ ] Colores e íconos automáticos para **categorías nuevas** que invente cada institución (hoy solo las sugeridas tienen color e ícono propios).
- [ ] Búsqueda con **sinónimos** («gym» → gimnasio, «basket» → baloncesto, «fútbol sala» → microfútbol).
- [ ] Filtros adicionales en el plan: día de la semana, mañana/tarde/noche, «con cupos».
- [ ] Permitir que una actividad del plan tenga **varios horarios** (por ejemplo, grupo A lunes 7 a. m. y grupo B martes 4 p. m.); hoy se repite la fila.
- [ ] Probar todo en **celular real** y Expo Go, no solo en la emulación del navegador.

### Técnico
- [ ] **Sesiones persistentes** de administradores (hoy se guardan en memoria y se pierden al reiniciar la API).
- [ ] **Migraciones de EF Core** en lugar de `EnsureCreated` (hoy un cambio de esquema exige borrar la base).
- [ ] Base de datos de producción (PostgreSQL) y despliegue (Render, Railway o Azure) con variables de entorno.
- [ ] Límite de intentos de login y de envíos de reportes/sugerencias (contra abuso).
- [ ] Pruebas automatizadas del **frontend** (componentes y flujos clave con Jest/Testing Library).
- [ ] Integración continua: `dotnet test`, `tsc` y `expo lint` en cada pull request.
- [ ] Revisar la animación de entrada en la **primera carga** en equipos lentos (las capturas automáticas a veces la muestran a medias).
- [ ] Limpiar restos de la plantilla de Expo que no se usan (`themed-*`, `hint-row`, `web-badge`, `collapsible`).

### Contenido y datos
- [ ] Reemplazar los datos ficticios por datos reales verificados de al menos **una institución piloto**.
- [ ] Ampliar el directorio con más servicios verificados de Villavicencio.

---

## 5. Especificación: plan de bienestar visual con imágenes

**Objetivo:** que a partir del Excel se genere automáticamente una vista de tarjetas como la de referencia
(imagen, nombre, etiqueta de categoría, días, horario, lugar y descripción), con buscador y filtros.

### 5.1 Lo que ya existe y se reutiliza
- Plantilla de Excel con: Actividad, Categoría, Días, Hora inicio, Hora fin, Lugar, Descripción, Inscripción y Cupos.
- Lectura flexible de días y horas, vista previa con errores por fila y publicación sin estados a medias.
- Vista `/plan` con buscador, filtros, agrupación por categoría y «Sugerir» cuando no hay resultados.

### 5.2 Imágenes: cómo se obtienen (combinación acordada)
1. **Imagen en el Excel (principal):** el administrador pega la foto en la fila de la actividad. El sistema la asocia
   por la **celda donde queda anclada** (ClosedXML lee las imágenes flotantes y su posición).
   - La plantilla debe indicar **cómo insertarla** (imagen flotante, no la opción «imagen dentro de la celda», que se
     guarda distinto y puede no leerse).
   - Al cargar, el backend **reduce y comprime** cada imagen (por ejemplo, WebP de 800 px de ancho) para no inflar la app.
2. **Biblioteca automática (respaldo):** si la fila no trae imagen, se asigna una **ilustración propia** según la
   actividad (balón → fútbol, piscina → natación, tablero → ajedrez…) o, si no la reconoce, según la categoría.
   La vista nunca queda con huecos.
3. **«Cambiar imagen» en el panel (corrección):** después de publicar, cada tarjeta permite reemplazar o quitar la imagen.

### 5.3 Reglas obligatorias para las imágenes
- **Nada de personas identificables**, en especial en **colegios** (menores de edad): usar fotos de espacios u objetos
  (la cancha, el balón, el tatami), personas de espaldas o sin rostro reconocible, o ilustraciones.
- **Derechos de uso:** solo imágenes propias de la institución o de bancos libres. El panel pide confirmar:
  «La institución tiene derecho a usar estas imágenes y no muestran personas identificables».
- Texto alternativo automático para lectores de pantalla («Imagen de la actividad Fútbol»).
- Tamaño máximo por imagen y por archivo, y formatos permitidos (JPG, PNG, WebP).

### 5.4 Cambios previstos (sin implementar)
| Capa | Cambio |
|---|---|
| Plantilla | Nueva columna **«Imagen»** (donde se pega la foto) e instrucciones sobre cómo insertarla y qué fotos se permiten. |
| Modelo | `OfertaBienestar.ImagenId` (opcional) y una tabla de imágenes con contenido comprimido, tipo y tamaño. |
| Lectura del Excel | Extraer imágenes ancladas, asociarlas a su fila, comprimirlas y validarlas (formato, tamaño). |
| Vista previa | Miniatura por fila, aviso si falta la imagen («se usará la ilustración automática») o si no se pudo leer. |
| API | `GET /api/imagenes/{id}` (con caché) y endpoints del panel para cambiar o quitar la imagen de una actividad. |
| Biblioteca | Conjunto de ilustraciones propias (sin personas) con palabras clave por actividad y por categoría. |
| Vista `/plan` | Tarjetas como la referencia: imagen arriba, título, etiqueta de categoría con su color, íconos de calendario y lugar, separador y descripción. Cuadrícula responsive (4 columnas en escritorio, 1 en móvil). |

### 5.5 Criterios de aceptación
- [ ] Un Excel con imágenes pegadas genera las tarjetas con **su** imagen en la actividad correcta.
- [ ] Un Excel **sin** imágenes genera las tarjetas con ilustraciones automáticas, sin huecos.
- [ ] La vista previa muestra las miniaturas y señala las filas sin imagen o con imagen inválida.
- [ ] Las imágenes se sirven comprimidas y la vista carga rápido en datos móviles.
- [ ] Se puede cambiar o quitar la imagen de una actividad desde el panel.
- [ ] El buscador, los filtros, «Hoy», «En curso ahora» y «Sugerir» siguen funcionando.
- [ ] Pruebas: asociación imagen→fila, archivo sin imágenes, imagen demasiado grande, formato no permitido.

---

## 6. Ideas para después (backlog)

- **Convenio con la Secretaría de Salud** para que la verificación de líneas sea oficial.
- **Validación de dominio institucional** para administradores (por ejemplo, solo correos `.edu.co`).
- **Recordatorios opcionales** del plan («Hoy hay yoga a las 7:00 a. m.»), activados por el estudiante y sin cuenta.
- **Inscripción a actividades** desde la app (requiere decidir qué datos mínimos se piden y con qué consentimiento).
- **Métricas para la institución** (solo agregadas): actividades más buscadas, búsquedas sin resultado (qué piden los estudiantes y no existe).
- **Varios idiomas** o lenguaje sencillo/lectura fácil.
- **Modo oscuro**.

---

## 7. Checklist de salvaguardas para cada cambio

Antes de integrar cualquier funcionalidad, responder **sí** a todo:

- [ ] ¿Evita diagnosticar, recomendar tratamientos o evaluar el estado de la persona?
- [ ] ¿Evita guardar datos personales o de salud del estudiante? (Si guarda algo, ¿queda solo en su dispositivo?)
- [ ] ¿Todo teléfono o servicio mostrado tiene **fuente y fecha**, o se oculta?
- [ ] ¿Los textos evitan afirmar cosas no verificadas (gratuidad, confidencialidad, formación del personal)?
- [ ] ¿Si toca temas emocionales, deriva a **personas reales** (líneas 24/7)?
- [ ] ¿Las imágenes evitan personas identificables y tienen derechos de uso?
- [ ] ¿Se puede usar sin cuenta como estudiante?
- [ ] ¿Funciona con «reducir movimiento», lector de pantalla y teclado?
- [ ] ¿Tiene pruebas y pasan `dotnet test`, `npx tsc --noEmit` y `npx expo lint`?

---

## 8. Forma de trabajo del equipo

### Ramas y revisiones
- Una rama por tarea (`feature/plan-imagenes`, `fix/sesiones-persistentes`…), pull request a `main` y **una revisión** de otra persona.
- El PR debe incluir: qué cambia, capturas si hay cambios visuales y el checklist de salvaguardas.

### Antes de abrir un PR
```bash
cd backend && dotnet test
cd my-app && npx tsc --noEmit && npx expo lint
```

### Convenciones
- Código, comentarios y textos de la interfaz **en español**.
- Componentes de interfaz desde `my-app/src/components/ui.tsx` y colores/tipografía desde `my-app/src/constants/theme.ts`; no escribir colores a mano.
- La lógica de negocio va en `backend/src/VibeCheck.Api/Logic/` con su prueba en `backend/tests/`.
- Datos de prueba siempre marcados como ficticios («[Demo]», «Dato de prueba»).

### Áreas sugeridas para repartir
| Área | Incluye |
|---|---|
| Backend | API, Excel, imágenes, sesiones, migraciones, despliegue |
| Frontend | Vistas, panel institucional, accesibilidad, animaciones |
| Contenido y datos | Verificación de líneas, guías, plan de la institución piloto, ilustraciones |
| Entrega y pitch | Documentos del reto, guion, demo, relación con instituciones |

---

## 9. Preguntas abiertas

- ¿Qué **institución piloto** real usaremos y quién será su administrador?
- ¿Quién hará la **verificación oficial** de las líneas (equipo, Secretaría de Salud, cada institución)?
- ¿Cada institución podrá crear sus propios administradores o siempre los crea el equipo VibeCheck?
- Para las imágenes del plan: ¿se aceptan fotos con personas si la institución tiene autorización escrita, o solo espacios, objetos e ilustraciones?
- ¿Se permitirá inscribirse a actividades desde la app? ¿Con qué datos mínimos?
- ¿Modelo de sostenibilidad: convenio con la Alcaldía, suscripción por institución o ambos?
