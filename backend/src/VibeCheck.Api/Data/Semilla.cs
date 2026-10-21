using VibeCheck.Api.Domain;

namespace VibeCheck.Api.Data;

/// <summary>
/// Datos iniciales.
/// - Servicios reales: SOLO los publicados en una fuente oficial con fecha de consulta.
/// - Servicios no confirmados: se cargan sin contacto (SinVerificar) hasta que alguien los verifique.
/// - Servicios e instituciones [Demo]: ficticios, para demostrar el flujo (datos sintéticos, TRL 4).
/// </summary>
public static class Semilla
{
    private const string FuenteMinSalud = "Directorio de salud mental y prevención del suicidio – MinSalud (citado en el Kickoff Hackathon Villavicencio 2026)";
    private static readonly DateOnly ConsultaKickoff = new(2026, 10, 19);

    public static void Cargar(AppDb db, DateOnly hoy)
    {
        if (db.Servicios.Any()) return;

        const string todos = "ParaMi,UnAmigo,Docente";

        db.Servicios.AddRange(
            // ---------- Reales, con fuente y fecha ----------
            new Servicio
            {
                Nombre = "Línea 106 – Salud mental",
                Entidad = "Línea nacional de salud mental",
                Descripcion = "Línea nacional de orientación en salud mental. Atención gratuita 24/7.",
                Categoria = CategoriaServicio.LineaTelefonica,
                Ciudad = "Nacional",
                Telefono = "106",
                Horario = "24/7",
                Necesidades = "HablarAhora,Orientacion,Informacion",
                Publicos = todos,
                FuenteNombre = FuenteMinSalud,
                FechaVerificacion = ConsultaKickoff,
                VerificadoPor = "Equipo VibeCheck",
            },
            new Servicio
            {
                Nombre = "Yo Te Escucho Villavicencio",
                Entidad = "Alcaldía de Villavicencio",
                Descripcion = "Orientación por llamada y WhatsApp para habitantes de Villavicencio. 24/7.",
                Categoria = CategoriaServicio.LineaTelefonica,
                Telefono = "3163907010",
                WhatsApp = "573163907010",
                Horario = "24/7",
                Necesidades = "HablarAhora,Orientacion",
                Publicos = todos,
                FuenteNombre = FuenteMinSalud,
                FechaVerificacion = ConsultaKickoff,
                VerificadoPor = "Equipo VibeCheck",
            },
            new Servicio
            {
                Nombre = "Línea gratuita 01 8000 931 089",
                Entidad = "Directorio MinSalud",
                Descripcion = "Línea gratuita nacional listada en el directorio de salud mental de MinSalud.",
                Categoria = CategoriaServicio.LineaTelefonica,
                Ciudad = "Nacional",
                Telefono = "018000931089",
                Horario = "24/7",
                Necesidades = "HablarAhora,Informacion",
                Publicos = todos,
                FuenteNombre = FuenteMinSalud,
                FechaVerificacion = ConsultaKickoff,
                VerificadoPor = "Equipo VibeCheck",
            },

            // ---------- Reales pero sin confirmar: contacto oculto ----------
            new Servicio
            {
                Nombre = "Línea de emergencias 123",
                Entidad = "Línea única de emergencias",
                Descripcion = "Emergencias. Pendiente de confirmar con fuente oficial y fecha.",
                Categoria = CategoriaServicio.Urgencias,
                Telefono = "123",
                Horario = "24/7",
                Necesidades = "HablarAhora",
                Publicos = todos,
                FuenteNombre = "Pendiente de verificación",
            },
            new Servicio
            {
                Nombre = "Bienestar Institucional – Universidad de los Llanos",
                Entidad = "Universidad de los Llanos",
                Descripcion = "Acompañamiento a la comunidad universitaria. Pendiente de confirmar canales.",
                Categoria = CategoriaServicio.BienestarInstitucional,
                Horario = "L-V 08:00-17:00",
                Necesidades = "Orientacion,Informacion,Actividades",
                Publicos = "ParaMi,Docente",
                FuenteNombre = "Pendiente de verificación",
            },
            new Servicio
            {
                Nombre = "Urgencias – Hospital Departamental de Villavicencio",
                Entidad = "Red pública del Meta",
                Descripcion = "Atención de urgencias. Pendiente de confirmar canales.",
                Categoria = CategoriaServicio.Urgencias,
                Horario = "24/7",
                Necesidades = "HablarAhora",
                Publicos = todos,
                FuenteNombre = "Pendiente de verificación",
            },

            // ---------- Ficticios para demostrar la vigencia ----------
            new Servicio
            {
                Nombre = "[Demo] Centro de Escucha Comunitario",
                Entidad = "Entidad ficticia",
                Descripcion = "Servicio ficticio para pruebas: orientación presencial y actividades.",
                Categoria = CategoriaServicio.CentroEscucha,
                Telefono = "6080000001",
                Direccion = "Calle Ficticia #1-23, Villavicencio",
                Horario = "L-V 08:00-17:00",
                Necesidades = "Orientacion,Actividades",
                Publicos = todos,
                FuenteNombre = "Dato sintético de prueba",
                FechaVerificacion = hoy.AddDays(-10),
                VerificadoPor = "Equipo VibeCheck (prueba)",
                EsDemo = true,
            },
            new Servicio
            {
                Nombre = "[Demo] Bienestar Universitario",
                Entidad = "Universidad ficticia",
                Descripcion = "Servicio ficticio para pruebas: verificado hace más de 30 días.",
                Categoria = CategoriaServicio.BienestarInstitucional,
                Telefono = "6080000002",
                WhatsApp = "570000000002",
                Horario = "L-V 07:00-19:00; S 08:00-12:00",
                Necesidades = "Orientacion,Informacion,Actividades",
                Publicos = "ParaMi,Docente",
                FuenteNombre = "Dato sintético de prueba",
                FechaVerificacion = hoy.AddDays(-50),
                VerificadoPor = "Equipo VibeCheck (prueba)",
                EsDemo = true,
            },
            new Servicio
            {
                Nombre = "[Demo] Línea Juvenil Nocturna",
                Entidad = "Entidad ficticia",
                Descripcion = "Servicio ficticio para pruebas: verificación vencida, su contacto se oculta.",
                Categoria = CategoriaServicio.LineaTelefonica,
                Telefono = "6080000003",
                WhatsApp = "570000000003",
                Horario = "V-D 18:00-02:00",
                Necesidades = "HablarAhora,Orientacion",
                Publicos = todos,
                FuenteNombre = "Dato sintético de prueba",
                FechaVerificacion = hoy.AddDays(-120),
                VerificadoPor = "Equipo VibeCheck (prueba)",
                EsDemo = true,
            });

        var colegio = new Institucion { Codigo = "COL-DEMO-01", Nombre = "[Demo] Colegio Los Llanos", Tipo = "Colegio" };
        var universidad = new Institucion { Codigo = "UNI-DEMO-01", Nombre = "[Demo] Universidad del Meta", Tipo = "Universidad" };
        var manana = hoy.AddDays(1).ToDateTime(new TimeOnly(15, 0));
        colegio.Actividades.Add(new Actividad
        {
            Titulo = "Taller: ¿dónde busco información confiable?",
            Descripcion = "Actividad ficticia: cómo reconocer fuentes oficiales y rutas de apoyo.",
            Fecha = manana,
            Lugar = "Auditorio (ficticio)",
        });
        universidad.Actividades.Add(new Actividad
        {
            Titulo = "Feria de bienestar estudiantil",
            Descripcion = "Actividad ficticia: stands de servicios de bienestar de la institución.",
            Fecha = manana.AddDays(2),
            Lugar = "Plazoleta central (ficticia)",
        });
        db.Instituciones.AddRange(colegio, universidad);

        db.SaveChanges();
    }
}
