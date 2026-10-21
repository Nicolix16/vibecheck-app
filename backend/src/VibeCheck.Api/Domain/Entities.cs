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
}

public class Actividad
{
    public int Id { get; set; }
    public int InstitucionId { get; set; }
    public Institucion? Institucion { get; set; }
    public required string Titulo { get; set; }
    public required string Descripcion { get; set; }
    public DateTime Fecha { get; set; }
    public required string Lugar { get; set; }
    public bool EsDemo { get; set; } = true;
}
