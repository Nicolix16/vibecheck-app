using System.Globalization;
using System.Text.RegularExpressions;

namespace VibeCheck.Api.Logic;

/// <summary>Fila tal como viene del Excel (todo como texto), con su número de fila para reportar errores.</summary>
public record FilaPlan(
    int Fila,
    string? Actividad,
    string? Categoria,
    string? Dias,
    string? HoraInicio,
    string? HoraFin,
    string? Lugar,
    string? Descripcion,
    string? Inscripcion,
    string? Cupos,
    ImagenExcel? Imagen = null);

/// <summary>Actividad del plan ya validada y lista para guardar.</summary>
public record OfertaValida(
    string Nombre,
    string Categoria,
    string Horario,
    string Lugar,
    string? Descripcion,
    string? Inscripcion,
    int? Cupos);

/// <summary>
/// Plan de bienestar institucional: interpreta y valida lo que la institución escribe en la plantilla
/// de Excel. Acepta formas habituales de escribir días y horas para que llenarla no requiera capacitación.
/// </summary>
public static partial class PlanBienestar
{
    public const int MaxFilas = 300;
    public const int MaxBytesImagen = 2 * 1024 * 1024;

    public static readonly IReadOnlyList<string> CategoriasSugeridas =
    [
        "Deportes",
        "Arte y cultura",
        "Salud y bienestar",
        "Recreación",
        "Acompañamiento académico",
        "Voluntariado",
    ];

    private const string Letras = "LMXJVSD"; // lunes … domingo
    private static readonly string[] NombresDia = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

    private static readonly Dictionary<string, int> Dias = new()
    {
        ["l"] = 0, ["lu"] = 0, ["lun"] = 0, ["lunes"] = 0,
        ["m"] = 1, ["ma"] = 1, ["mar"] = 1, ["martes"] = 1,
        ["x"] = 2, ["mi"] = 2, ["mie"] = 2, ["mier"] = 2, ["miercoles"] = 2,
        ["j"] = 3, ["ju"] = 3, ["jue"] = 3, ["jueves"] = 3,
        ["v"] = 4, ["vi"] = 4, ["vie"] = 4, ["viernes"] = 4,
        ["s"] = 5, ["sa"] = 5, ["sab"] = 5, ["sabado"] = 5,
        ["d"] = 6, ["do"] = 6, ["dom"] = 6, ["domingo"] = 6,
    };

    [GeneratedRegex(@"\s*(?:,|;|/|\by\b|&|\+)\s*")]
    private static partial Regex SeparadorDias();

    [GeneratedRegex(@"^(?<a>[a-z]+)\s*(?:-|–|\ba\b)\s*(?<b>[a-z]+)$")]
    private static partial Regex RangoDias();

    [GeneratedRegex(@"^(?<h>\d{1,2})(?:[:.h](?<m>\d{2}))?\s*(?<ampm>a\.?\s*m\.?|p\.?\s*m\.?)?$")]
    private static partial Regex Hora();

    /// <summary>"Lunes y miércoles", "L-V", "Mar, Jue", "lunes a viernes" → índices 0..6 (lunes = 0).</summary>
    public static IReadOnlyList<int>? ParsearDias(string? texto)
    {
        if (string.IsNullOrWhiteSpace(texto)) return null;
        var t = Asistente.Normalizar(texto).Replace(".", "");
        if (t is "todos los dias" or "diario" or "todos") return [0, 1, 2, 3, 4, 5, 6];
        if (t is "entre semana") return [0, 1, 2, 3, 4];
        if (t is "fin de semana" or "fines de semana") return [5, 6];

        var resultado = new SortedSet<int>();
        foreach (var parte in SeparadorDias().Split(t).Where(p => p.Length > 0))
        {
            var rango = RangoDias().Match(parte);
            if (rango.Success)
            {
                if (!Dias.TryGetValue(rango.Groups["a"].Value, out var a) || !Dias.TryGetValue(rango.Groups["b"].Value, out var b))
                    return null;
                for (var i = a; ; i = (i + 1) % 7)
                {
                    resultado.Add(i);
                    if (i == b) break;
                }
            }
            else if (Dias.TryGetValue(parte.Trim(), out var d)) resultado.Add(d);
            else return null;
        }
        return resultado.Count == 0 ? null : resultado.ToList();
    }

    /// <summary>"16:00", "4:00 pm", "4 p. m.", "7.30", o el número decimal con que Excel guarda una hora.</summary>
    public static TimeOnly? ParsearHora(string? texto)
    {
        if (string.IsNullOrWhiteSpace(texto)) return null;
        var t = texto.Trim().ToLowerInvariant();

        // Excel guarda las horas como fracción del día (0.6666… = 16:00).
        if (double.TryParse(t, NumberStyles.Float, CultureInfo.InvariantCulture, out var fraccion) && fraccion is > 0 and < 1 && t.Contains('.') && t.Length > 4)
            return TimeOnly.FromTimeSpan(TimeSpan.FromMinutes(Math.Round(fraccion * 24 * 60)));

        var m = Hora().Match(t);
        if (!m.Success) return null;
        var h = int.Parse(m.Groups["h"].Value);
        var min = m.Groups["m"].Success ? int.Parse(m.Groups["m"].Value) : 0;
        var ampm = m.Groups["ampm"].Value.Replace(".", "").Replace(" ", "");
        if (ampm == "pm" && h < 12) h += 12;
        if (ampm == "am" && h == 12) h = 0;
        if (h > 23 || min > 59) return null;
        return new TimeOnly(h, min);
    }

    public static (OfertaValida? Oferta, List<string> Errores) Validar(FilaPlan f)
    {
        var errores = new List<string>();
        string? Limpio(string? v, int max) => string.IsNullOrWhiteSpace(v) ? null : v.Trim().Length > max ? v.Trim()[..max] : v.Trim();

        var nombre = Limpio(f.Actividad, 80);
        var categoria = Limpio(f.Categoria, 40);
        var lugar = Limpio(f.Lugar, 80);
        if (nombre is null) errores.Add("Falta el nombre de la actividad.");
        if (categoria is null) errores.Add("Falta la categoría.");
        if (lugar is null) errores.Add("Falta el lugar.");

        var dias = ParsearDias(f.Dias);
        if (dias is null) errores.Add($"No entendí los días «{f.Dias}». Ej.: «Lunes y miércoles» o «L-V».");

        var inicio = ParsearHora(f.HoraInicio);
        var fin = ParsearHora(f.HoraFin);
        if (inicio is null) errores.Add($"Hora de inicio no válida «{f.HoraInicio}». Ej.: 16:00 o 4:00 pm.");
        if (fin is null) errores.Add($"Hora de fin no válida «{f.HoraFin}». Ej.: 18:00 o 6:00 pm.");
        if (inicio is { } i && fin is { } fn && fn <= i) errores.Add("La hora de fin debe ser posterior a la de inicio.");

        int? cupos = null;
        if (!string.IsNullOrWhiteSpace(f.Cupos))
        {
            if (int.TryParse(f.Cupos.Trim(), out var c) && c is > 0 and < 10000) cupos = c;
            else errores.Add($"Los cupos deben ser un número entero «{f.Cupos}».");
        }
        if (f.Imagen?.Datos.Length > MaxBytesImagen) errores.Add("La imagen de la fila supera 2 MB; usa una más liviana.");

        if (errores.Count > 0) return (null, errores);

        var horario = $"{string.Join(',', dias!.Select(d => Letras[d]))} {inicio!.Value:HH\\:mm}-{fin!.Value:HH\\:mm}";
        return (new OfertaValida(nombre!, NormalizarCategoria(categoria!), horario, lugar!,
            Limpio(f.Descripcion, 300), Limpio(f.Inscripcion, 200), cupos), errores);
    }

    /// <summary>Usa la forma exacta de una categoría sugerida si coincide sin tildes ni mayúsculas.</summary>
    public static string NormalizarCategoria(string categoria)
    {
        var n = Asistente.Normalizar(categoria);
        return CategoriasSugeridas.FirstOrDefault(c => Asistente.Normalizar(c) == n) ?? categoria.Trim();
    }

    /// <summary>"L,X 16:00-18:00" → "Lunes y miércoles · 16:00–18:00"; rangos de 3+ días → "Lunes a viernes".</summary>
    public static string TextoHorario(string horario)
    {
        var franjas = Horario.Parsear(horario);
        var indices = franjas.Select(f => ((int)f.Dia + 6) % 7).Distinct().Order().ToList();
        var primera = franjas[0];

        string dias;
        var consecutivos = indices.Count >= 3 && indices.Last() - indices.First() == indices.Count - 1;
        if (indices.Count == 7) dias = "Todos los días";
        else if (consecutivos) dias = $"{NombresDia[indices.First()]} a {NombresDia[indices.Last()].ToLowerInvariant()}";
        else if (indices.Count == 1) dias = NombresDia[indices[0]];
        else
            dias = string.Join(", ", indices.SkipLast(1).Select((d, k) => k == 0 ? NombresDia[d] : NombresDia[d].ToLowerInvariant()))
                + " y " + NombresDia[indices.Last()].ToLowerInvariant();

        return $"{dias} · {primera.Inicio:HH\\:mm}–{primera.Fin:HH\\:mm}";
    }

    /// <summary>¿Hay sesión hoy? (independiente de la hora).</summary>
    public static bool HayHoy(string horario, DateTime horaLocal) =>
        Horario.Parsear(horario).Any(f => f.Dia == horaLocal.DayOfWeek);
}
