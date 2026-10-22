namespace VibeCheck.Api.Logic;

/// <summary>Cuándo deja de mostrarse una actividad puntual a los estudiantes.</summary>
public static class VigenciaActividad
{
    /// <summary>La tarjeta se oculta este tiempo después de la hora de fin.</summary>
    public static readonly TimeSpan Margen = TimeSpan.FromMinutes(10);

    /// <summary>Sin hora de fin, la actividad dura hasta el final de su día.</summary>
    public static DateTime Fin(DateTime inicio, DateTime? fin) => fin ?? inicio.Date.AddDays(1);

    /// <param name="ahora">Hora de Colombia.</param>
    public static bool Visible(DateTime inicio, DateTime? fin, DateTime ahora) => ahora < Fin(inicio, fin) + Margen;
}
