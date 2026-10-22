# Redefinición Estratégica y Funcional de VibeCheck

Este documento consolida y aterriza las ideas planteadas por el equipo (**acceso sin login tradicional, mascota tipo Tamagotchi y chatbot enfocado en líneas de ayuda y desestigmatización**), contrastándolas con la arquitectura actual del proyecto en Expo / React Native y Supabase, y proponiendo nuevas funcionalidades sencillas de implementar.

---

## 1. Diagnóstico del Proyecto Actual vs. Nueva Visión

Actualmente, la aplicación cuenta con una base sólida en **Expo Router + Supabase**, pero presenta fricciones que van en contra de la premisa central: ***"Debe ser algo fácil y sencillo"*** (especialmente cuando un estudiante está estresado o en crisis).

| Módulo Actual | Archivos Implicados | Problema Detectado (Fricción) | Solución Redefinida |
| :--- | :--- | :--- | :--- |
| **Autenticación tradicional** | [`auth-screen.tsx`](file:///c:/Users/samun/Downloads/Vibecheck/vibecheck-app/my-app/src/components/auth-screen.tsx)<br>[`auth-context.tsx`](file:///c:/Users/samun/Downloads/Vibecheck/vibecheck-app/my-app/src/context/auth-context.tsx)<br>[`supabase_schema.sql`](file:///c:/Users/samun/Downloads/Vibecheck/vibecheck-app/my-app/supabase_schema.sql) | Pedir correo, contraseña de 6+ caracteres y confirmación de email bloquea la entrada inmediata y genera desconfianza sobre el anonimato. | **"Chao Login" → Identidad Ligera (Nombre + ID/Código):** Entrada en 1 paso con solo apodo/nombre y un ID único autogenerado o código estudiantil. |
| **VibeBot Multipropósito** | [`chatbot.tsx`](file:///c:/Users/samun/Downloads/Vibecheck/vibecheck-app/my-app/src/app/chatbot.tsx)<br>[`index.tsx`](file:///c:/Users/samun/Downloads/Vibecheck/vibecheck-app/my-app/src/app/index.tsx) | Intenta contar chistes, dar frases y conversar abierto, diluyendo su propósito crítico y corriendo el riesgo de que el usuario espere terapia de una IA. | **Chatbot Puente de Desestigmatización:** Respuestas cálidas y directas que normalizan pedir ayuda (*"no da pena llamar"*) y entregan tarjetas accionables de líneas de ayuda. |
| **Bienestar Pasivo** | [`index.tsx`](file:///c:/Users/samun/Downloads/Vibecheck/vibecheck-app/my-app/src/app/index.tsx)<br>[`estudiantes.tsx`](file:///c:/Users/samun/Downloads/Vibecheck/vibecheck-app/my-app/src/app/estudiantes.tsx) | El registro de ánimo y las tareas son formularios estáticos; falta un incentivo visual y amigable para volver cada día sin sentirse evaluado. | **Mascota Tamagotchi ("VibePet"):** Compañero virtual sencillo cuyo estado se alimenta automáticamente al registrar el ánimo, completar una tarea o hacer un Pomodoro. |

---

## 2. Redefinición de los 3 Pilares Principales

### Pilar A: "Chao Login" — Acceso Instantáneo por Nombre + ID

> [!IMPORTANT]
> En una app de salud mental y bienestar estudiantil, cada campo adicional en el registro reduce drásticamente el uso. Eliminar correo y contraseña garantiza **cero fricción** y **sensación real de privacidad**.

#### ¿Cómo debe funcionar?
1. **Pantalla de Bienvenida Ultra-Simple (Onboarding de 5 segundos):**
   - Un único campo obligatorio: **¿Cómo quieres que te llamemos?** (Nombre o apodo, ej. *Diego*).
   - Selector rápido de ciudad (por defecto *Villavicencio*).
   - Generación automática de un **ID corto amigable** (ej. `VIBE-4829`) o ingreso opcional de un código/ID propio para recuperar sus datos si cambia de navegador/celular.
2. **Impacto Técnico en el Proyecto:**
   - **En [`supabase_schema.sql`](file:///c:/Users/samun/Downloads/Vibecheck/vibecheck-app/my-app/supabase_schema.sql):** Cambiar `user_id uuid references auth.users(id)` por `user_code text not null` (y `user_name text`). Así no dependemos de `auth.users` de Supabase y las inserciones nunca fallan por permisos de sesión.
   - **En [`auth-context.tsx`](file:///c:/Users/samun/Downloads/Vibecheck/vibecheck-app/my-app/src/context/auth-context.tsx):** Reemplazar `signIn` / `signUp` por una función `enterWithIdentity(name: string, customId?: string)` que guarde el perfil en almacenamiento local (`localStorage` / `AsyncStorage`) y sincronice con una tabla ligera `public.profiles (id_code, display_name, city, pet_xp)`.

```mermaid
flowchart LR
    A["Abre VibeCheck"] --> B{"¿Tiene Nombre + ID guardado?"}
    B -- "Sí" --> C["Entra directo al Dashboard"]
    B -- "No" --> D["Escribe su Nombre + Ciudad"]
    D --> E["Se asigna/ingresa ID corto (ej. VIBE-4829)"]
    E --> C
```

---

### Pilar B: Chatbot Enfocado en Líneas de Ayuda y Cero Vergüenza

#### Redefinición del concepto
En lugar de fingir ser un psicólogo o un comediante, **VibeBot pasa a ser un "Primer Validador Emocional"**. Su único objetivo es:
1. **Quitar el tabú y la vergüenza:** Recordarle al estudiante que llamar a una línea de escucha no es "estar loco", ni siquiera hay que saber qué decir al principio; los profesionales al otro lado están entrenados para guiar la conversación de forma gratuita y confidencial.
2. **Entregar la línea exacta en 1 toque:** Mostrar dentro de la misma burbuja del chat el botón directo de **Llamar** o **Escribir por WhatsApp** según lo que el usuario exprese.

#### Flujo de respuesta de VibeBot (Fácil y Determinista)
- **Si el usuario escribe cómo se siente (ej. *"Estoy muy estresado"*, *"Me siento solo"*, *"No doy más con el semestre"*):**
  - **Paso 1 (Empatía + Desmitificación):** *"Totalmente válido sentirse así, no tienes por qué cargar con todo en silencio. A veces da pena o nervios llamar a una línea de orientación, pero es 100% confidencial, gratuito y nadie te va a juzgar ni calificar."*
  - **Paso 2 (Líneas recomendadas con botón integrado):**
    - 📞 **Línea "Yo Te Escucho" (Villavicencio):** `316 875 0876` (Llamada o WhatsApp 24/7).
    - 🏫 **Bienestar Universitario Unillanos:** `608 661 6800` / WhatsApp `310 248 5433`.
    - 🚨 **Línea 123 / Línea 106:** Para atención inmediata en crisis.
- **Botones rápidos (Pills) en [`chatbot.tsx`](file:///c:/Users/samun/Downloads/Vibecheck/vibecheck-app/my-app/src/app/chatbot.tsx):**
  - *"Me da pena llamar, ¿qué me van a preguntar?"*
  - *"Necesito hablar con alguien por WhatsApp"*
  - *"Estoy colapsado con la universidad"*
  - *"Números de emergencia 24/7"*

---

### Pilar C: La Mascota Tamagotchi ("VibePet") — Sencilla y Sin Castigos

> [!TIP]
> **Regla de oro para un Tamagotchi en una app de salud mental:** La mascota **NUNCA muere ni castiga al usuario** por no entrar a la app. Si un estudiante está deprimido y su mascota virtual "muere" o se enferma por su culpa, generamos más ansiedad. La mascota siempre debe ser un reflejo compasivo y fácil de cuidar.

#### Mecánica Simple (3 Estados + 3 Acciones)
No hace falta un motor de videojuegos complejo; se puede construir directamente en React Native con emojis animados / SVG o ilustraciones limpias y una barra de energía/cuidado:

| Acción del Estudiante en la App | Efecto en la Mascota (Tamagotchi) | Mensaje de la Mascota |
| :--- | :--- | :--- |
| **Registrar cómo se siente hoy** ([`index.tsx`](file:///c:/Users/samun/Downloads/Vibecheck/vibecheck-app/my-app/src/app/index.tsx)) | 🍎 **Alimentar (+25% Energía):** Reconocer tus emociones nutre a tu mascota (incluso si el ánimo es "Estresado" o "Cansado"). | *"¡Gracias por ser honesto con cómo te sientes hoy!"* |
| **Completar 1 tarea estudiantil** ([`estudiantes.tsx`](file:///c:/Users/samun/Downloads/Vibecheck/vibecheck-app/my-app/src/app/estudiantes.tsx)) | ⭐ **Subir Ánimo (+25% Felicidad):** Tachaste un pendiente académico. | *"¡Un peso menos encima! Vamos paso a paso."* |
| **Hacer una pausa Pomodoro o tomar agua** | 💤 **Descanso (+25% Calma):** La mascota descansa junto al estudiante. | *"Descansar también es avanzar."* |

#### Estados visuales de la mascota:
1. **Recargando / Somnolienta (0% - 30%):** Invita suavemente a hacer un check-in de ánimo o tomar un vaso de agua.
2. **Tranquila / Compañera (31% - 75%):** Acompaña en el dashboard con animaciones suaves.
3. **Radiante / Motivada (76% - 100%):** Celebra que el estudiante dedicó un momento a su autocuidado hoy.

---

## 3. Nuevas Ideas (Fáciles de Implementar y de Alto Impacto)

Siguiendo la filosofía de Diego (*"fácil y sencillo"*), estas 5 ideas requieren muy poco código pero elevan enormemente el valor del proyecto para una sustentación o entrega:

### Idea 1: "Guion Rompehielo" para perder el miedo a llamar
Muchos jóvenes no llaman a la línea de ayuda porque **no saben qué decir cuando contestan**.
- **Qué es:** Una pequeña tarjeta desplegable en el Chatbot y el Directorio llamada *"¿No sabes qué decir al llamar? Lee esto"*.
- **Contenido:** Una frase lista para leer en voz alta o copiar en WhatsApp:
  > *"Hola, es la primera vez que llamo. Me siento muy abrumado con mis estudios/mi semana y no sé bien por dónde empezar, ¿me pueden orientar?"*

### Idea 2: Botón de "Respiración en 1 Minuto" junto al Tamagotchi
- **Qué es:** Un círculo que se expande y contrae durante 60 segundos (*Inhala 4s, Sostén 4s, Exhala 4s*) acompañado por la mascota Tamagotchi respirando al mismo ritmo.
- **Por qué funciona:** Es visualmente muy atractivo en la presentación del proyecto, ayuda en crisis de ansiedad antes de un parcial y se programa en menos de 40 líneas con `react-native-reanimated`.

### Idea 3: "Rompedor de Tareas" (Micro-pasos para cuando estás bloqueado)
- **Qué es:** En [`estudiantes.tsx`](file:///c:/Users/samun/Downloads/Vibecheck/vibecheck-app/my-app/src/app/estudiantes.tsx), cuando el estudiante agrega una tarea grande (ej. *"Hacer proyecto final"*), un botón **"Dividir en 3 pasos fáciles"** la parte automáticamente en:
  1. *Abrir el documento y escribir solo el título (5 min).*
  2. *Adelantar el primer punto durante un bloque corto (15 min).*
  3. *Revisar y descansar.*

### Idea 4: Tarjeta de "Mitos vs. Realidad de llamar a una línea de escucha"
- **Qué es:** Un carrusel corto o acordeón en el Chatbot que desmiente miedos comunes de los estudiantes:
  - ❌ *Mito:* "Le van a avisar a mis papás o a mi facultad." → ✅ *Realidad:* Es 100% confidencial.
  - ❌ *Mito:* "Solo debo llamar si tengo una emergencia extrema." → ✅ *Realidad:* Puedes llamar por estrés académico, insomnio, tristeza o ansiedad antes de que crezca.
  - ❌ *Mito:* "Me van a cobrar o pedir EPS." → ✅ *Realidad:* Las líneas públicas son gratuitas para todos.

### Idea 5: Personalización Rápida del Tamagotchi (Nombre y Especie Local)
- Permitir elegir al entrar entre 3 mascotas sencillas (incluso con guiño regional del Meta/Colombia):
  - 🐾 **Chigüiro Zen** (El más relajado y amigable)
  - 🦉 **Búho Nocturno** (Ideal para estudiantes que trasnochan)
  - 🌱 **Brotecito** (Crece con tus hábitos diarios)

---

## 4. Hoja de Ruta Técnica para Aplicar en el Proyecto

Si decides que pasemos a implementarlo en el código ahora mismo, estos son los cambios exactos que haremos:

1. **Simplificar Identidad ([`auth-context.tsx`](file:///c:/Users/samun/Downloads/Vibecheck/vibecheck-app/my-app/src/context/auth-context.tsx) y [`auth-screen.tsx`](file:///c:/Users/samun/Downloads/Vibecheck/vibecheck-app/my-app/src/components/auth-screen.tsx)):**
   - Eliminar campos de correo y contraseña.
   - Dejar únicamente **Nombre + ID (autogenerado o manual) + Selección de Mascota y Ciudad**.
2. **Actualizar Esquema Supabase ([`supabase_schema.sql`](file:///c:/Users/samun/Downloads/Vibecheck/vibecheck-app/my-app/supabase_schema.sql)):**
   - Cambiar `user_id` para que acepte el `id` simple de texto (`user_code`) y guardar el estado de la mascota (`pet_name`, `pet_type`, `pet_energy`).
3. **Integrar Componente Tamagotchi (`src/components/vibe-pet.tsx` + [`index.tsx`](file:///c:/Users/samun/Downloads/Vibecheck/vibecheck-app/my-app/src/app/index.tsx)):**
   - Crear la tarjeta interactiva de la mascota en el Dashboard principal que reaccione al registrar ánimo, tomar agua, respirar o completar tareas.
4. **Reenfocar VibeBot ([`chatbot.tsx`](file:///c:/Users/samun/Downloads/Vibecheck/vibecheck-app/my-app/src/app/chatbot.tsx) e [`index.tsx`](file:///c:/Users/samun/Downloads/Vibecheck/vibecheck-app/my-app/src/app/index.tsx)):**
   - Rediseñar las respuestas del bot para que siempre validen al estudiante, eliminen la pena de pedir ayuda, incluyan el "Guion Rompehielo" y muestren botones directos de llamada y WhatsApp a las líneas de ayuda.
