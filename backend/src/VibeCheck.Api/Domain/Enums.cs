namespace VibeCheck.Api.Domain;

/// <summary>Para quién se está buscando orientación.</summary>
public enum ParaQuien
{
    ParaMi,
    UnAmigo,
    Docente,
}

/// <summary>
/// Qué tipo de orientación se busca. Describe la necesidad de información,
/// nunca la gravedad ni el estado de la persona.
/// </summary>
public enum Necesidad
{
    HablarAhora,
    Orientacion,
    Informacion,
    Actividades,
}

public enum Canal
{
    Cualquiera,
    Llamada,
    WhatsApp,
    Presencial,
}

public enum CategoriaServicio
{
    LineaTelefonica,
    CentroEscucha,
    Urgencias,
    BienestarInstitucional,
}

public enum EstadoVigencia
{
    /// <summary>Verificado hace 30 días o menos.</summary>
    Vigente,
    /// <summary>Verificado hace 31 a 90 días: se muestra con advertencia.</summary>
    PorVencer,
    /// <summary>Verificado hace más de 90 días: el teléfono se oculta.</summary>
    Vencido,
    /// <summary>Sin fuente oficial confirmada: el teléfono se oculta.</summary>
    SinVerificar,
}

public enum TipoReporte
{
    NoContesta,
    NumeroEquivocado,
    EnlaceRoto,
    HorarioIncorrecto,
    Otro,
}

public enum EstadoReporte
{
    Pendiente,
    Resuelto,
    Descartado,
}

/// <summary>
/// Herramientas que cada institución puede activar para su espacio. Ninguna registra
/// ni evalúa el estado emocional de la persona; las que guardan algo lo hacen solo en el dispositivo.
/// </summary>
public enum ModuloInstitucional
{
    Respiracion,
    Pomodoro,
    Pendientes,
    CuidarAjo,
}

/// <summary>Eventos anónimos y agregados. Nunca se asocian a una persona.</summary>
public enum TipoEvento
{
    Llamar,
    WhatsApp,
    RutaCompletada,
    GuiaVista,
    QrEscaneado,
    AsistenteConsulta,
}
