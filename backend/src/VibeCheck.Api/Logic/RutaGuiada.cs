using VibeCheck.Api.Domain;

namespace VibeCheck.Api.Logic;

public record RutaRequest(ParaQuien Para, Necesidad Necesidad, Canal Canal = Canal.Cualquiera);

public record Recomendacion(ServicioDto Servicio, IReadOnlyList<string> Motivos);

public record RutaResultado(
    IReadOnlyList<Recomendacion> Recomendaciones,
    IReadOnlyList<ServicioDto> SiempreDisponibles,
    IReadOnlyList<string> Guias,
    string? Aviso);

/// <summary>
/// Flujo guiado de 3 preguntas. Es determinista y explicable: ordena servicios
/// según la necesidad de información expresada, nunca evalúa a la persona.
/// </summary>
public static class RutaGuiada
{
    public const int MaxRecomendaciones = 3;

    public static RutaResultado Resolver(RutaRequest req, IReadOnlyList<ServicioDto> servicios)
    {
        var siempre = servicios
            .Where(s => s.Es24x7 && !s.ContactoOculto && !s.EsDemo
                        && s.Categoria is CategoriaServicio.LineaTelefonica or CategoriaServicio.Urgencias)
            .OrderBy(s => s.Categoria == CategoriaServicio.Urgencias)
            .ThenBy(s => s.Nombre)
            .ToList();

        var candidatos = servicios
            .Where(s => !s.ContactoOculto
                        && s.Necesidades.Contains(req.Necesidad)
                        && s.Publicos.Contains(req.Para))
            .ToList();

        if (req.Necesidad == Necesidad.HablarAhora)
            candidatos = candidatos.Where(s => s.AbiertoAhora).ToList();

        string? aviso = null;
        if (req.Canal != Canal.Cualquiera)
        {
            var porCanal = candidatos.Where(s => AtiendePor(s, req.Canal)).ToList();
            if (porCanal.Count > 0)
                candidatos = porCanal;
            else if (candidatos.Count > 0)
                aviso = $"No encontramos opciones por {NombreCanal(req.Canal)} para esta necesidad; te mostramos otras formas de contacto.";
        }

        var recomendaciones = candidatos
            .OrderByDescending(s => s.AbiertoAhora)
            .ThenBy(s => s.EstadoVigencia)          // Vigente antes que PorVencer
            .ThenBy(s => s.ReportesPendientes)
            .ThenBy(s => s.EsDemo)
            .ThenBy(s => s.Nombre)
            .Take(MaxRecomendaciones)
            .Select(s => new Recomendacion(s, Motivos(s, req)))
            .ToList();

        if (recomendaciones.Count == 0)
            aviso = "No encontramos un servicio verificado que coincida en este momento. Las líneas de abajo atienden 24/7.";

        return new RutaResultado(recomendaciones, siempre, Guias(req), aviso);
    }

    public static bool AtiendePor(ServicioDto s, Canal canal) => canal switch
    {
        Canal.Llamada => !string.IsNullOrEmpty(s.Telefono),
        Canal.WhatsApp => !string.IsNullOrEmpty(s.WhatsApp),
        Canal.Presencial => !string.IsNullOrEmpty(s.Direccion),
        _ => true,
    };

    private static List<string> Motivos(ServicioDto s, RutaRequest req)
    {
        var motivos = new List<string>();
        if (s.Es24x7) motivos.Add("Atiende 24 horas, todos los días");
        else if (s.AbiertoAhora) motivos.Add("Está abierto ahora");
        else motivos.Add($"Horario: {s.Horario}");

        if (req.Canal != Canal.Cualquiera && AtiendePor(s, req.Canal))
            motivos.Add($"Atiende por {NombreCanal(req.Canal)}");

        var cuando = s.DiasDesdeVerificacion switch
        {
            0 => "hoy",
            1 => "ayer",
            var d => $"hace {d} días",
        };
        motivos.Add(s.EsDemo
            ? $"Verificado {cuando} (dato de prueba, no es un servicio real)"
            : $"Verificado {cuando} con fuente oficial");

        if (s.ReportesPendientes > 0)
            motivos.Add("Tiene reportes en revisión: si no contesta, prueba otra opción");
        return motivos;
    }

    private static List<string> Guias(RutaRequest req)
    {
        var guias = new List<string>();
        if (req.Necesidad == Necesidad.HablarAhora)
        {
            guias.Add("que-pasa-cuando-llamo");
            guias.Add("que-decir");
        }
        if (req.Para == ParaQuien.UnAmigo) guias.Add("acompanar-amigo");
        if (req.Para == ParaQuien.Docente) guias.Add("docentes");
        if (req.Necesidad == Necesidad.Actividades) guias.Add("actividades");
        if (guias.Count == 0) guias.Add("que-pasa-cuando-llamo");
        return guias;
    }

    private static string NombreCanal(Canal c) => c switch
    {
        Canal.Llamada => "llamada",
        Canal.WhatsApp => "WhatsApp",
        Canal.Presencial => "atención presencial",
        _ => "cualquier canal",
    };
}
