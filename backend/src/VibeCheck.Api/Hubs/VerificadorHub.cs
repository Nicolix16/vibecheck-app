using Microsoft.AspNetCore.SignalR;

namespace VibeCheck.Api.Hubs;

/// <summary>Canal en tiempo real para el panel del verificador.</summary>
public class VerificadorHub : Hub
{
    public const string Ruta = "/hubs/verificador";
    public const string ReporteCreado = "ReporteCreado";
    public const string ServicioActualizado = "ServicioActualizado";
    public const string MetricasCambiaron = "MetricasCambiaron";
    /// <summary>Lleva el código de la institución cuyo espacio cambió (configuración pública, sin datos personales).</summary>
    public const string EspacioActualizado = "EspacioActualizado";
}
