using VibeCheck.Api.Domain;

namespace VibeCheck.Api.Logic;

/// <summary>Lo que la app ve de un servicio. El contacto se oculta si no está verificado.</summary>
public record ServicioDto(
    int Id,
    string Nombre,
    string Entidad,
    string Descripcion,
    CategoriaServicio Categoria,
    string Ciudad,
    string? Telefono,
    string? WhatsApp,
    string? Direccion,
    string Horario,
    bool Es24x7,
    bool AbiertoAhora,
    EstadoVigencia EstadoVigencia,
    bool ContactoOculto,
    DateOnly? FechaVerificacion,
    int? DiasDesdeVerificacion,
    string? VerificadoPor,
    string FuenteNombre,
    string? FuenteUrl,
    int ReportesPendientes,
    bool EsDemo,
    IReadOnlyList<Necesidad> Necesidades,
    IReadOnlyList<ParaQuien> Publicos,
    int? InstitucionId = null);

public static class ServicioVista
{
    public static ServicioDto Crear(Servicio s, DateTime horaLocal, int reportesPendientes)
    {
        var hoy = DateOnly.FromDateTime(horaLocal);
        var estado = Vigencia.Calcular(s.FechaVerificacion, hoy);
        var mostrar = Vigencia.MostrarContacto(estado);

        return new ServicioDto(
            s.Id,
            s.Nombre,
            s.Entidad,
            s.Descripcion,
            s.Categoria,
            s.Ciudad,
            mostrar ? s.Telefono : null,
            mostrar ? s.WhatsApp : null,
            mostrar ? s.Direccion : null,
            s.Horario,
            Horario.Es24x7(s.Horario),
            Horario.EstaAbierto(s.Horario, horaLocal),
            estado,
            !mostrar,
            s.FechaVerificacion,
            Vigencia.DiasDesdeVerificacion(s.FechaVerificacion, hoy),
            s.VerificadoPor,
            s.FuenteNombre,
            s.FuenteUrl,
            reportesPendientes,
            s.EsDemo,
            ParsearLista<Necesidad>(s.Necesidades),
            ParsearLista<ParaQuien>(s.Publicos),
            s.InstitucionId);
    }

    public static IReadOnlyList<T> ParsearLista<T>(string csv) where T : struct, Enum =>
        csv.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Select(v => Enum.Parse<T>(v, ignoreCase: true))
            .ToList();
}

/// <summary>Hora oficial de Colombia (UTC-5, sin horario de verano).</summary>
public static class HoraColombia
{
    private static readonly TimeZoneInfo Zona = Resolver();

    public static DateTime Ahora(TimeProvider reloj) =>
        TimeZoneInfo.ConvertTime(reloj.GetUtcNow(), Zona).DateTime;

    private static TimeZoneInfo Resolver()
    {
        try { return TimeZoneInfo.FindSystemTimeZoneById("America/Bogota"); }
        catch (TimeZoneNotFoundException)
        {
            return TimeZoneInfo.CreateCustomTimeZone("COT", TimeSpan.FromHours(-5), "Colombia", "Colombia");
        }
    }
}
