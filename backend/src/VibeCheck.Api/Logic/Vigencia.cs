using VibeCheck.Api.Domain;

namespace VibeCheck.Api.Logic;

/// <summary>
/// Regla de vigencia: ningún teléfono se muestra como vigente sin fuente
/// oficial y fecha de verificación reciente.
/// </summary>
public static class Vigencia
{
    public const int DiasVigente = 30;
    public const int DiasPorVencer = 90;

    public static EstadoVigencia Calcular(DateOnly? fechaVerificacion, DateOnly hoy)
    {
        if (fechaVerificacion is null) return EstadoVigencia.SinVerificar;

        var dias = hoy.DayNumber - fechaVerificacion.Value.DayNumber;
        return dias switch
        {
            < 0 => EstadoVigencia.SinVerificar, // fecha futura: dato inconsistente
            <= DiasVigente => EstadoVigencia.Vigente,
            <= DiasPorVencer => EstadoVigencia.PorVencer,
            _ => EstadoVigencia.Vencido,
        };
    }

    /// <summary>Solo se exponen datos de contacto de servicios vigentes o por vencer.</summary>
    public static bool MostrarContacto(EstadoVigencia estado) =>
        estado is EstadoVigencia.Vigente or EstadoVigencia.PorVencer;

    public static int? DiasDesdeVerificacion(DateOnly? fecha, DateOnly hoy) =>
        fecha is null ? null : hoy.DayNumber - fecha.Value.DayNumber;
}
