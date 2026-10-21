# Código retirado (no se usa en la app)

Versión anterior de VibeCheck. Se retiró porque chocaba con las salvaguardas del reto Mente Sana Joven:

- `index.tsx`: registro de ánimo guardado en Supabase y alerta por "días difíciles" (datos de salud + calificación de riesgo).
- `chatbot.tsx`: chatbot conversacional de "escucha activa" (podía percibirse como sustituto profesional). Reemplazado por el **Asistente de rutas** (`src/app/asistente.tsx` + `backend/.../Logic/Asistente.cs`): solo plantillas fijas, servicios verificados y derivación a líneas humanas.
- `estudiantes.tsx`: tareas y Pomodoro (fuera del alcance del reto).
- `supabase.ts`: tenía la clave del proyecto escrita en el código. **Rotar esa clave en Supabase.**
- `explore.tsx`: directorio con números sin fuente ni fecha (uno de ellos era incorrecto).

Se conserva solo como registro de cambios (entregable "Registro y fuentes").
