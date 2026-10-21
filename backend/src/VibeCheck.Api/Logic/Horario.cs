namespace VibeCheck.Api.Logic;

/// <summary>
/// Interpreta horarios escritos de forma compacta y responde si un servicio
/// está abierto en un instante dado (hora de Colombia).
///
/// Formato: "24/7" o franjas separadas por ';', por ejemplo
/// "L-V 08:00-17:00; S 08:00-12:00". Días: L M X J V S D.
/// Se aceptan rangos (L-V) y listas (L,X,V). Una franja cuyo fin es menor
/// que su inicio cruza la medianoche (V 20:00-02:00).
/// </summary>
public static class Horario
{
    private static readonly char[] Dias = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

    public record Franja(DayOfWeek Dia, TimeOnly Inicio, TimeOnly Fin);

    public static bool Es24x7(string horario) =>
        horario.Trim().Equals("24/7", StringComparison.OrdinalIgnoreCase);

    public static IReadOnlyList<Franja> Parsear(string horario)
    {
        if (string.IsNullOrWhiteSpace(horario))
            throw new FormatException("El horario está vacío.");

        if (Es24x7(horario))
            return Enum.GetValues<DayOfWeek>()
                .Select(d => new Franja(d, TimeOnly.MinValue, TimeOnly.MaxValue))
                .ToList();

        var franjas = new List<Franja>();
        foreach (var parte in horario.Split(';', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
        {
            var tokens = parte.Split(' ', StringSplitOptions.RemoveEmptyEntries);
            if (tokens.Length != 2)
                throw new FormatException($"Franja inválida: '{parte}'.");

            var horas = tokens[1].Split('-');
            if (horas.Length != 2
                || !TimeOnly.TryParseExact(horas[0], "HH:mm", out var inicio)
                || !TimeOnly.TryParseExact(horas[1], "HH:mm", out var fin))
                throw new FormatException($"Horas inválidas en: '{parte}'.");

            foreach (var dia in ParsearDias(tokens[0]))
                franjas.Add(new Franja(dia, inicio, fin));
        }
        return franjas;
    }

    public static bool EstaAbierto(string horario, DateTime horaLocal)
    {
        if (Es24x7(horario)) return true;

        var hora = TimeOnly.FromDateTime(horaLocal);
        var hoy = horaLocal.DayOfWeek;
        var ayer = (DayOfWeek)(((int)hoy + 6) % 7);

        foreach (var f in Parsear(horario))
        {
            var cruzaMedianoche = f.Fin < f.Inicio;
            if (!cruzaMedianoche && f.Dia == hoy && hora >= f.Inicio && hora < f.Fin)
                return true;
            if (cruzaMedianoche && f.Dia == hoy && hora >= f.Inicio)
                return true;
            if (cruzaMedianoche && f.Dia == ayer && hora < f.Fin)
                return true;
        }
        return false;
    }

    private static IEnumerable<DayOfWeek> ParsearDias(string texto)
    {
        foreach (var grupo in texto.Split(','))
        {
            var rango = grupo.Split('-');
            var desde = IndiceDia(rango[0]);
            var hasta = rango.Length == 2 ? IndiceDia(rango[1]) : desde;
            for (var i = desde; ; i = (i + 1) % 7)
            {
                yield return ADayOfWeek(i);
                if (i == hasta) break;
            }
        }
    }

    private static int IndiceDia(string letra)
    {
        var i = letra.Length == 1 ? Array.IndexOf(Dias, char.ToUpperInvariant(letra[0])) : -1;
        if (i < 0) throw new FormatException($"Día inválido: '{letra}'. Use L M X J V S D.");
        return i;
    }

    // Índice 0 = lunes ... 6 = domingo.
    private static DayOfWeek ADayOfWeek(int indice) => (DayOfWeek)((indice + 1) % 7);
}
