using System.Globalization;
using System.Text;
using VibeCheck.Api.Domain;

namespace VibeCheck.Api.Logic;

public enum Intencion
{
    Saludo,
    BuscarServicio,
    ComoFuncionaLlamada,
    QueDecir,
    SobreElAsistente,
    FueraDeAlcanceClinico,
    AcompanamientoHumano,
    QuitarPena,
    LineasEmergencia,
    NoEntendido,
}

/// <param name="MostrarGuion">El cliente muestra la tarjeta "Guion Rompehielo" (qué decir al llamar).</param>
/// <param name="MostrarMitos">El cliente muestra la tarjeta "Mitos vs. Realidad" de llamar a una línea.</param>
public record RespuestaAsistente(
    Intencion Intencion,
    string Texto,
    IReadOnlyList<Recomendacion> Recomendaciones,
    IReadOnlyList<ServicioDto> Lineas24,
    bool DestacarLineas24,
    IReadOnlyList<string> Guias,
    IReadOnlyList<string> Sugerencias,
    bool MostrarGuion = false,
    bool MostrarMitos = false);

/// <summary>
/// Ajo (asistente de VibeCheck): puente hacia líneas humanas verificadas (ver redefinicion_vibecheck.md, Pilar B).
/// NO es un chatbot conversacional, ni terapeuta, ni usa IA generativa.
/// Clasifica el mensaje por palabras clave y responde SOLO con textos fijos y
/// servicios verificados del directorio. Su único objetivo es:
/// 1. Validar a la persona y quitar el tabú/la vergüenza de llamar a una línea.
/// 2. Entregar la línea exacta con botón directo de Llamar o WhatsApp.
/// Límites del reto:
/// - No diagnostica, no recomienda tratamientos, no evalúa ni puntúa a la persona.
/// - Ante cualquier mensaje sobre emociones o malestar responde siempre lo mismo
///   (no evalúa gravedad) y muestra líneas humanas 24/7.
/// - No cuenta chistes ni conversa de otros temas.
/// - No guarda ni registra el texto que escribe la persona.
/// </summary>
public static class Asistente
{
    public const int MaxCaracteres = 500;

    /// <summary>Botones rápidos (pills) definidos en el Pilar B.</summary>
    public const string PillPena = "Me da pena llamar, ¿qué me van a preguntar?";
    public const string PillWhatsApp = "Necesito hablar con alguien por WhatsApp";
    public const string PillColapsado = "Estoy colapsado con la universidad";
    public const string PillEmergencia = "Números de emergencia 24/7";

    public static readonly IReadOnlyList<string> SugerenciasBase = [PillPena, PillWhatsApp, PillColapsado, PillEmergencia];

    public const string TextoBienvenida =
        "Hola, soy Ajo, el asistente automático de VibeCheck. No soy una persona ni un profesional de salud, y no guardo lo que escribes. " +
        "Estoy para recordarte que pedir ayuda no da pena y para conectarte en un toque con alguien que sí puede escucharte. " +
        "¿Qué necesitas encontrar?";

    /// <summary>Paso 1 (empatía + desmitificación) del flujo emocional. Texto fijo: no evalúa gravedad.</summary>
    public const string TextoAcompanamiento =
        "Totalmente válido sentirse así, no tienes por qué cargar con todo en silencio. " +
        "A veces da pena o nervios llamar a una línea de orientación, pero pedir orientación no es exagerar. " +
        "Estas líneas atienden 24/7 y te contesta una persona. Si algo te preocupa, puedes preguntar al inicio si tiene costo " +
        "y cómo manejan tu información:";

    public const string TextoPena =
        "Es normal que dé pena o nervios, y llamar no significa «estar loco». No tienes que saber qué decir al principio: " +
        "tú decides qué contar y hasta dónde, y puedes preguntar al inicio si la llamada tiene costo y cómo manejan tu información. " +
        "Si quieres, lee el guion de abajo tal cual al empezar:";

    public const string TextoEmergencia =
        "Estas líneas atienden 24 horas, todos los días. Llamar no es exagerar: " +
        "si sientes que no puedes esperar, marca ahora y te contesta una persona.";

    public const string TextoClinico =
        "Qué bueno que quieras entender lo que te pasa. No puedo diagnosticar, recomendar tratamientos ni medicamentos: " +
        "eso solo lo hace un profesional de salud. Lo que sí puedo es acercarte, sin pena, a quien te puede orientar:";

    // Palabras normalizadas (minúsculas, sin tildes).
    private static readonly string[] Emocional =
    [
        "suicid", "matarme", "quitarme la vida", "hacerme dano", "lastimarme", "autolesion", "cortarme",
        "no quiero vivir", "quiero morir", "me quiero morir", "morirme", "desaparecer",
        "me siento", "estoy mal", "estoy triste", "triste", "deprimid", "ansiedad", "ansios", "angustia",
        "panico", "no puedo mas", "no doy mas", "no aguanto", "llorar", "lloro", "estres", "agobiad", "abrumad",
        "colapsad", "sin salida", "nadie me", "estoy solo", "estoy sola", "muy solo", "muy sola",
    ];

    private static readonly string[] Emergencia =
    [
        "emergencia", "urgencia", "crisis", "24/7", "24 horas", "123", "numeros de ayuda",
    ];

    private static readonly string[] Clinico =
    [
        "diagnost", "que tengo", "tengo depresion", "tengo ansiedad", "trastorno", "medicament", "pastilla",
        "receta", "dosis", "tratamiento", "psiquiatr", "que me recomiendas tomar",
    ];

    private static readonly string[] Pena =
    [
        "da pena", "me da pena", "verguenza", "nervios", "miedo de llamar", "miedo a llamar", "me da miedo",
        "que me van a preguntar", "que me preguntan", "que preguntan", "me van a juzgar", "juzgar",
        "estar loc", "estoy loc", "creen que estoy",
    ];

    private static readonly string[] ComoFunciona =
    [
        "cuesta", "cobran", "gratis", "gratuit", "eps", "mi nombre", "anonim", "confidencial", "mis papas",
        "mis padres", "mi familia se entera", "se enteran", "facultad se entera", "que pasa si llamo",
        "que pasa cuando llamo", "quien contesta", "quien me contesta",
    ];

    private static readonly string[] Decir =
    [
        "que digo", "que le digo", "que decir", "como empiezo", "como empezar", "no se que escribir",
        "que escribo", "guion",
    ];

    private static readonly string[] SobreMi =
    [
        "quien eres", "que eres", "eres un robot", "eres humano", "eres una persona", "eres real",
        "privacidad", "guardan", "mis datos", "que haces", "para que sirves",
    ];

    private static readonly string[] Busqueda =
    [
        "linea", "numero", "telefono", "llamar", "llamada", "whatsapp", "wasap", "escribir", "servicio",
        "ayuda", "orientacion", "orientar", "hablar", "abierto", "donde", "a quien", "contacto", "atencion",
        "informacion", "actividad", "taller", "evento", "feria", "charla", "amigo", "amiga", "colegio",
        "docente", "profesor", "estudiantes", "presencial", "en persona", "ahora", "hoy", "noche", "bienestar",
    ];

    private static readonly string[] Saludos = ["hola", "buenas", "buenos dias", "buenas tardes", "buenas noches", "hey", "que tal"];

    public static RespuestaAsistente Responder(string? mensaje, IReadOnlyList<ServicioDto> servicios)
    {
        var lineas = LineasOrdenadas(servicios);
        var t = Normalizar(mensaje ?? "");

        if (t.Length == 0)
            return Simple(Intencion.Saludo, TextoBienvenida, lineas);

        // 1. Emociones o malestar: siempre la misma respuesta, sin evaluar gravedad.
        //    Paso 1: empatía + desmitificación. Paso 2: líneas con botón + bienestar institucional.
        if (Contiene(t, Emocional))
            return new RespuestaAsistente(Intencion.AcompanamientoHumano, TextoAcompanamiento, Bienestar(servicios), lineas, true,
                ["que-pasa-cuando-llamo", "que-decir"], [PillPena, PillWhatsApp, PillEmergencia],
                MostrarGuion: true, MostrarMitos: true);

        // 2. Números de emergencia 24/7: solo líneas verificadas, destacadas.
        if (Contiene(t, Emergencia))
            return new RespuestaAsistente(Intencion.LineasEmergencia, TextoEmergencia, [], lineas, true,
                ["que-pasa-cuando-llamo"], SugerenciasBase, MostrarGuion: true);

        // 3. Temas clínicos: fuera de alcance, se ofrecen servicios de orientación.
        if (Contiene(t, Clinico))
        {
            var ruta = RutaGuiada.Resolver(new RutaRequest(ParaQuien.ParaMi, Necesidad.Orientacion), servicios);
            return new RespuestaAsistente(Intencion.FueraDeAlcanceClinico, TextoClinico, ruta.Recomendaciones, lineas, true,
                ["sobre-la-app"], SugerenciasBase);
        }

        // 4. Pena o miedo de llamar: desmitificar + guion + mitos.
        if (Contiene(t, Pena))
            return new RespuestaAsistente(Intencion.QuitarPena, TextoPena, [], lineas, true,
                ["que-pasa-cuando-llamo", "que-decir"], SugerenciasBase, MostrarGuion: true, MostrarMitos: true);

        if (Contiene(t, ComoFunciona))
            return new RespuestaAsistente(Intencion.ComoFuncionaLlamada,
                "Buena pregunta, y no da pena hacerla. Cada línea tiene sus propias reglas, así que lo mejor es preguntarlo al inicio: " +
                "«¿Tiene costo?», «¿Tengo que dar mi nombre?», «¿Cómo manejan lo que les cuento?». Las líneas 01 8000 no tienen costo para quien llama. " +
                "Te contesta una persona, tú decides qué contar y puedes colgar cuando quieras:",
                [], lineas, true, ["que-pasa-cuando-llamo"], SugerenciasBase, MostrarGuion: true, MostrarMitos: true);

        if (Contiene(t, Decir))
            return new RespuestaAsistente(Intencion.QueDecir,
                "No necesitas tener todo claro para empezar. " +
                "Puedes leer este guion en voz alta o enviarlo por WhatsApp tal cual:",
                [], lineas, true, ["que-decir"], SugerenciasBase, MostrarGuion: true);

        if (Contiene(t, SobreMi))
            return new RespuestaAsistente(Intencion.SobreElAsistente,
                "Soy Ajo, un asistente automático: no soy una persona ni un profesional de salud, y no reemplazo una conversación real. " +
                "Mi único trabajo es quitarte la pena de pedir ayuda y llevarte a una línea verificada donde sí te escucha una persona. " +
                "No guardo lo que escribes y no evalúo cómo estás.",
                [], lineas, false, ["sobre-la-app"], SugerenciasBase);

        if (Contiene(t, Busqueda))
            return Buscar(t, servicios, lineas);

        if (Contiene(t, Saludos))
            return Simple(Intencion.Saludo, TextoBienvenida, lineas);

        return Simple(Intencion.NoEntendido,
            "No cuento chistes ni converso de otros temas: estoy aquí para ayudarte a pedir ayuda sin pena. " +
            "Dime qué servicio buscas o elige una de estas opciones:",
            lineas);
    }

    public record Consulta(ParaQuien Para, Necesidad Necesidad, Canal Canal);

    /// <summary>Extrae para quién, qué necesidad y qué canal a partir del texto.</summary>
    public static Consulta Interpretar(string textoNormalizado)
    {
        var t = textoNormalizado;
        var para = Contiene(t, ["amigo", "amiga", "companero", "companera", "hermano", "hermana", "otra persona", "alguien que"])
            ? ParaQuien.UnAmigo
            : Contiene(t, ["docente", "profesor", "profesora", "mis estudiantes", "soy del colegio", "orientador"])
                ? ParaQuien.Docente
                : ParaQuien.ParaMi;

        var canal = Contiene(t, ["whatsapp", "wasap", "escribir", "mensaje", "chat"])
            ? Canal.WhatsApp
            : Contiene(t, ["presencial", "en persona", "ir a", "direccion", "lugar"])
                ? Canal.Presencial
                : Contiene(t, ["llamar", "llamada", "telefono"])
                    ? Canal.Llamada
                    : Canal.Cualquiera;

        var necesidad = Contiene(t, ["actividad", "taller", "evento", "feria", "charla"])
            ? Necesidad.Actividades
            : Contiene(t, ["ahora", "ya mismo", "hoy", "esta noche", "noche", "urgente", "hablar"])
                ? Necesidad.HablarAhora
                : Contiene(t, ["informacion", "como funciona", "que servicios", "que hay"])
                    ? Necesidad.Informacion
                    : Necesidad.Orientacion;

        return new Consulta(para, necesidad, canal);
    }

    private static RespuestaAsistente Buscar(string t, IReadOnlyList<ServicioDto> servicios, IReadOnlyList<ServicioDto> lineas)
    {
        var c = Interpretar(t);
        var ruta = RutaGuiada.Resolver(new RutaRequest(c.Para, c.Necesidad, c.Canal), servicios);

        var partes = new List<string>();
        partes.Add(c.Necesidad switch
        {
            Necesidad.HablarAhora => "hablar con alguien ahora",
            Necesidad.Actividades => "actividades de bienestar",
            Necesidad.Informacion => "información",
            _ => "orientación",
        });
        if (c.Canal != Canal.Cualquiera)
            partes.Add(c.Canal switch { Canal.WhatsApp => "por WhatsApp", Canal.Llamada => "por llamada", _ => "en persona" });
        if (c.Para == ParaQuien.UnAmigo) partes.Add("para un amigo o amiga");
        if (c.Para == ParaQuien.Docente) partes.Add("para tu institución");

        var n = ruta.Recomendaciones.Count;
        var validacion = c.Necesidad == Necesidad.Actividades
            ? "Cuidarte también es esto. "
            : "Buena decisión: pedir ayuda no da pena. ";
        var texto = validacion + (n == 0
            ? $"No encontré un servicio verificado para {string.Join(", ", partes)} en este momento."
            : $"Encontré {n} {(n == 1 ? "opción verificada" : "opciones verificadas")} para {string.Join(", ", partes)}:");
        if (ruta.Aviso is not null) texto += " " + ruta.Aviso;

        return new RespuestaAsistente(Intencion.BuscarServicio, texto, ruta.Recomendaciones, lineas, n == 0,
            ruta.Guias, SugerenciasBase, MostrarGuion: c.Necesidad != Necesidad.Actividades);
    }

    /// <summary>
    /// Líneas 24/7 verificadas en el orden del Pilar B: primero la línea local con
    /// WhatsApp (Yo Te Escucho), luego las nacionales y al final las de emergencia.
    /// </summary>
    private static List<ServicioDto> LineasOrdenadas(IReadOnlyList<ServicioDto> servicios) =>
        RutaGuiada.Resolver(new RutaRequest(ParaQuien.ParaMi, Necesidad.HablarAhora), servicios).SiempreDisponibles
            .OrderBy(s => s.Categoria == CategoriaServicio.Urgencias)
            .ThenByDescending(s => !string.IsNullOrEmpty(s.WhatsApp))
            .ThenBy(s => s.Nombre)
            .ToList();

    /// <summary>Bienestar universitario/institucional con contacto verificado (nunca ocultos ni vencidos).</summary>
    private static List<Recomendacion> Bienestar(IReadOnlyList<ServicioDto> servicios) =>
        servicios
            .Where(s => s.Categoria == CategoriaServicio.BienestarInstitucional
                        && !s.ContactoOculto
                        && s.EstadoVigencia != EstadoVigencia.Vencido)
            .OrderBy(s => s.EsDemo)
            .ThenBy(s => s.Nombre)
            .Take(2)
            .Select(s => new Recomendacion(s,
            [
                "Bienestar de tu institución: también puedes acudir en persona",
                s.AbiertoAhora ? "Está abierto ahora" : $"Horario: {s.Horario}",
                s.EsDemo ? "Dato de prueba, no es un servicio real" : "Verificado con fuente oficial",
            ]))
            .ToList();

    private static RespuestaAsistente Simple(Intencion i, string texto, IReadOnlyList<ServicioDto> lineas) =>
        new(i, texto, [], lineas, false, [], SugerenciasBase);

    private static bool Contiene(string texto, IEnumerable<string> claves) => claves.Any(texto.Contains);

    public static string Normalizar(string s)
    {
        var sinTildes = new StringBuilder(s.Length);
        foreach (var ch in s.ToLowerInvariant().Normalize(NormalizationForm.FormD))
            if (CharUnicodeInfo.GetUnicodeCategory(ch) != UnicodeCategory.NonSpacingMark)
                sinTildes.Append(ch);
        return string.Join(' ', sinTildes.ToString().Normalize(NormalizationForm.FormC)
            .Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries));
    }
}
