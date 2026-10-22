namespace VibeCheck.Api.Domain;

public class Servicio
{
    public int Id { get; set; }
    public required string Nombre { get; set; }
    public required string Entidad { get; set; }
    public required string Descripcion { get; set; }
    public CategoriaServicio Categoria { get; set; }
    public string Ciudad { get; set; } = "Villavicencio";

    public string? Telefono { get; set; }
    public string? WhatsApp { get; set; }
    public string? Direccion { get; set; }

    /// <summary>Formato: "24/7" o "L-V 08:00-17:00; S 08:00-12:00". Ver <see cref="Logic.Horario"/>.</summary>
    public required string Horario { get; set; }

    /// <summary>Necesidades que el servicio puede orientar (lista separada por comas de <see cref="Necesidad"/>).</summary>
    public required string Necesidades { get; set; }

    /// <summary>Públicos a los que atiende (lista separada por comas de <see cref="ParaQuien"/>).</summary>
    public required string Publicos { get; set; }

    public required string FuenteNombre { get; set; }
    public string? FuenteUrl { get; set; }
    public DateOnly? FechaVerificacion { get; set; }
    public string? VerificadoPor { get; set; }

    /// <summary>Dato ficticio usado solo para demostrar el flujo de vigencia (TRL 4, datos sintéticos).</summary>
    public bool EsDemo { get; set; }
    public bool Activo { get; set; } = true;

    /// <summary>Si no es null, es una línea propia de esa institución: solo aparece en su espacio.</summary>
    public int? InstitucionId { get; set; }

    public List<Reporte> Reportes { get; set; } = [];
}

public class Reporte
{
    public int Id { get; set; }
    public int ServicioId { get; set; }
    public Servicio? Servicio { get; set; }
    public TipoReporte Tipo { get; set; }
    /// <summary>Comentario opcional, máximo 200 caracteres, sin datos personales.</summary>
    public string? Comentario { get; set; }
    public DateTime CreadoEn { get; set; }
    public EstadoReporte Estado { get; set; } = EstadoReporte.Pendiente;
    public DateTime? ResueltoEn { get; set; }
    public string? NotaResolucion { get; set; }
}

public class Evento
{
    public int Id { get; set; }
    public TipoEvento Tipo { get; set; }
    public int? ServicioId { get; set; }
    public string? InstitucionCodigo { get; set; }
    public DateTime CreadoEn { get; set; }
}

public class Institucion
{
    public int Id { get; set; }
    public required string Codigo { get; set; }
    public required string Nombre { get; set; }
    public required string Tipo { get; set; }
    public bool EsDemo { get; set; } = true;
    public List<Actividad> Actividades { get; set; } = [];

    /// <summary>Módulos activados por la institución (lista separada por comas de <see cref="ModuloInstitucional"/>).</summary>
    public string Modulos { get; set; } = "";
}

/// <summary>
/// Persona del equipo de bienestar que administra el espacio de su institución.
/// Cada institución puede tener varios; cada uno entra con su propio usuario.
/// </summary>
public class AdminInstitucional
{
    public int Id { get; set; }
    public int InstitucionId { get; set; }
    public Institucion? Institucion { get; set; }
    /// <summary>Correo institucional en minúsculas (único).</summary>
    public required string Usuario { get; set; }
    public required string Nombre { get; set; }
    /// <summary>Hash PBKDF2 de la clave. Nunca se guarda la clave.</summary>
    public required string ClaveHash { get; set; }
    public bool Activo { get; set; } = true;
}

/// <summary>
/// Actividad permanente del plan de bienestar de una institución (fútbol, natación, coro…),
/// cargada desde la plantilla de Excel por su administrador.
/// </summary>
public class OfertaBienestar
{
    public int Id { get; set; }
    public int InstitucionId { get; set; }
    public required string Nombre { get; set; }
    public required string Categoria { get; set; }
    /// <summary>Formato de <see cref="Logic.Horario"/>: "L,X 16:00-18:00".</summary>
    public required string Horario { get; set; }
    public required string Lugar { get; set; }
    public string? Descripcion { get; set; }
    public string? Inscripcion { get; set; }
    public int? Cupos { get; set; }
    /// <summary>Orden en que venía en el Excel.</summary>
    public int Orden { get; set; }
    /// <summary>Imagen anclada a la fila de la actividad en el Excel (opcional).</summary>
    public byte[]? Imagen { get; set; }
    public string? ImagenTipo { get; set; }
}

/// <summary>Sugerencia anónima para el equipo de desarrollo (sin datos personales).</summary>
public class Sugerencia
{
    public int Id { get; set; }
    public required string Texto { get; set; }
    public string? InstitucionCodigo { get; set; }
    public required string Origen { get; set; }
    public DateTime CreadoEn { get; set; }
}

public class Actividad
{
    public int Id { get; set; }
    public int InstitucionId { get; set; }
    public Institucion? Institucion { get; set; }
    public required string Titulo { get; set; }
    public required string Descripcion { get; set; }
    public DateTime Fecha { get; set; }
    /// <summary>Hora de finalización (hora de Colombia). Si es null, la actividad dura hasta el final del día.</summary>
    public DateTime? FechaFin { get; set; }
    public required string Lugar { get; set; }
    public bool EsDemo { get; set; } = true;
}
