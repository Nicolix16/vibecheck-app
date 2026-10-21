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
    NoEntendido,
}

public record RespuestaAsistente(
    Intencion Intencion,
    string Texto,
    IReadOnlyList<Recomendacion> Recomendaciones,
    IReadOnlyList<ServicioDto> Lineas24,
    bool DestacarLineas24,
    IReadOnlyList<string> Guias,
    IReadOnlyList<string> Sugerencias);

/// <summary>
/// Asistente de rutas: NO es un chatbot conversacional ni usa IA generativa.
/// Clasifica el mensaje por palabras clave y responde SOLO con textos fijos y
/// servicios verificados del directorio. Límites del reto:
/// - No diagnostica, no recomienda tratamientos, no evalúa ni puntúa a la persona.
/// - Ante cualquier mensaje sobre emociones o malestar responde siempre lo mismo:
///   que no es la persona indicada y muestra líneas humanas 24/7.
/// - No guarda ni registra el texto que escribe la persona.
/// </summary>
public static class Asistente
{
    public const int MaxCaracteres = 500;

    public static readonly IReadOnlyList<string> SugerenciasBase =
    [
        "Quiero hablar con alguien ahora",
        "¿Hay algo por WhatsApp?",
        "Busco ayuda para un amigo",
        "¿Qué pasa cuando llamo?",
        "Actividades de bienestar",
    ];

    public const string TextoBienvenida =
        "Hola, soy el asistente de rutas de VibeCheck. Te ayudo a encontrar servicios verificados en Villavicencio. " +
        "No soy una persona ni un profesional de salud, y no guardo lo que escribes. ¿Qué estás buscando?";

    public const string TextoAcompanamiento =
        "Gracias por escribirlo. Yo solo busco servicios y no puedo acompañarte en esto como lo haría una persona. " +
        "Estas líneas atienden 24 horas, todos los días, y te contesta alguien que puede escucharte y orientarte:";

    public const string TextoClinico =
        "No puedo diagnosticar, recomendar tratamientos ni medicamentos: eso solo lo hace un profesional de salud. " +
        "Lo que sí puedo es mostrarte servicios verificados que orientan sobre a dónde acudir:";

    // Palabras normalizadas (minúsculas, sin tildes).
    private static readonly string[] Emocional =
    [
        "suicid", "matarme", "quitarme la vida", "hacerme dano", "lastimarme", "autolesion", "cortarme",
        "no quiero vivir", "quiero morir", "me quiero morir", "morirme", "desaparecer",
        "me siento", "estoy mal", "estoy triste", "triste", "deprimid", "ansiedad", "ansios", "angustia",
        "panico", "no puedo mas", "llorar", "lloro", "estresad", "agobiad", "sin salida", "nadie me",
    ];

    private static readonly string[] Clinico =
    [
        "diagnost", "que tengo", "tengo depresion", "tengo ansiedad", "trastorno", "medicament", "pastilla",
        "receta", "dosis", "tratamiento", "psiquiatr", "que me recomiendas tomar",
    ];

    private static readonly string[] ComoFunciona =
    [
        "cuesta", "cobran", "gratis", "gratuit", "mi nombre", "anonim", "confidencial", "mis papas",
        "mis padres", "mi familia se entera", "que pasa si llamo", "que pasa cuando llamo", "quien contesta",
        "quien me contesta",
    ];

    private static readonly string[] Decir =
    [
        "que digo", "que le digo", "que decir", "como empiezo", "como empezar", "no se que escribir",
        "que escribo",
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
        var lineas = RutaGuiada.Resolver(new RutaRequest(ParaQuien.ParaMi, Necesidad.HablarAhora), servicios).SiempreDisponibles;
        var t = Normalizar(mensaje ?? "");

        if (t.Length == 0)
            return Simple(Intencion.Saludo, TextoBienvenida, lineas);

        // 1. Emociones o malestar: siempre la misma respuesta, sin evaluar gravedad.
        if (Contiene(t, Emocional))
            return new RespuestaAsistente(Intencion.AcompanamientoHumano, TextoAcompanamiento, [], lineas, true,
                ["que-pasa-cuando-llamo", "que-decir"], ["¿Qué pasa cuando llamo?", "No sé qué decir"]);

        // 2. Temas clínicos: fuera de alcance, se ofrecen servicios de orientación.
        if (Contiene(t, Clinico))
        {
            var ruta = RutaGuiada.Resolver(new RutaRequest(ParaQuien.ParaMi, Necesidad.Orientacion), servicios);
            return new RespuestaAsistente(Intencion.FueraDeAlcanceClinico, TextoClinico, ruta.Recomendaciones, lineas, false,
                ["sobre-la-app"], SugerenciasBase);
        }

        if (Contiene(t, ComoFunciona))
            return Guia(Intencion.ComoFuncionaLlamada,
                "Cada línea tiene sus reglas, pero en general te contesta una persona, tú decides qué contar y puedes colgar cuando quieras. " +
                "Puedes preguntar al inicio si tiene costo y cómo manejan tu información. Mira la guía completa:",
                "que-pasa-cuando-llamo", lineas);

        if (Contiene(t, Decir))
            return Guia(Intencion.QueDecir,
                "No necesitas tener todo claro. Puedes empezar con: «Hola, quiero recibir orientación. ¿Me pueden ayudar?». " +
                "En la guía hay más frases que puedes copiar o enviar por WhatsApp:",
                "que-decir", lineas);

        if (Contiene(t, SobreMi))
            return Guia(Intencion.SobreElAsistente,
                "Soy un asistente automático de búsqueda: no soy una persona ni un profesional de salud. " +
                "Respondo solo con servicios verificados del directorio, no guardo lo que escribes y no evalúo cómo estás.",
                "sobre-la-app", lineas);

        if (Contiene(t, Busqueda))
            return Buscar(t, servicios, lineas);

        if (Contiene(t, Saludos))
            return Simple(Intencion.Saludo, TextoBienvenida, lineas);

        return Simple(Intencion.NoEntendido,
            "Solo puedo ayudarte a encontrar servicios verificados y explicar cómo funcionan. Prueba con una de estas opciones:",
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
        var texto = n == 0
            ? $"No encontré un servicio verificado para {string.Join(", ", partes)} en este momento."
            : $"Encontré {n} {(n == 1 ? "opción verificada" : "opciones verificadas")} para {string.Join(", ", partes)}:";
        if (ruta.Aviso is not null) texto += " " + ruta.Aviso;

        return new RespuestaAsistente(Intencion.BuscarServicio, texto, ruta.Recomendaciones, lineas, n == 0,
            ruta.Guias, SugerenciasBase);
    }

    private static RespuestaAsistente Guia(Intencion i, string texto, string guia, IReadOnlyList<ServicioDto> lineas) =>
        new(i, texto, [], lineas, false, [guia], SugerenciasBase);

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
