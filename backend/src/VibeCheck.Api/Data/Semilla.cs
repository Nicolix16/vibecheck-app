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
                Descripcion = "Línea nacional de orientación en salud mental. Atención 24/7.",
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
                Nombre = "Urgencias – Hospital Departamental de Villavicencio",
                Entidad = "Red pública del Meta",
                Descripcion = "Atención de urgencias. Pendiente de confirmar canales.",
                Categoria = CategoriaServicio.Urgencias,
                Horario = "24/7",
                Necesidades = "HablarAhora",
                Publicos = todos,
                FuenteNombre = "Pendiente de verificación",
            },

            // ---------- Ficticios para demostrar la vigencia (solo servicios públicos/municipales, nunca institucionales en la vista por defecto) ----------
            new Servicio
            {
                Nombre = "[Demo] Centro de Escucha Comunitario",
                Entidad = "Alcaldía de Villavicencio (demo)",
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
                Nombre = "[Demo] Línea de Orientación Municipal",
                Entidad = "Alcaldía de Villavicencio (demo)",
                Descripcion = "Servicio ficticio para pruebas: verificado hace más de 30 días.",
                Categoria = CategoriaServicio.LineaTelefonica,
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

        // Espacio por defecto de la ciudad (Alcaldía de Villavicencio) e instituciones educativas de demostración.
        var ciudad = new Institucion
        {
            Codigo = Endpoints.PublicEndpoints.CodigoCiudad,
            Nombre = "Alcaldía de Villavicencio",
            Tipo = "Ciudad",
            Modulos = "Respiracion,Pendientes,CuidarAjo",
            EsDemo = false,
        };
        var colegio = new Institucion
        {
            Codigo = "COL-DEMO-01",
            Nombre = "[Demo] Colegio Los Llanos",
            Tipo = "Colegio",
            Modulos = "Respiracion,Pendientes,CuidarAjo",
        };
        var universidad = new Institucion
        {
            Codigo = "UNI-DEMO-01",
            Nombre = "[Demo] Universidad del Meta",
            Tipo = "Universidad",
            Modulos = "Respiracion,Pomodoro,Pendientes",
        };

        var manana = hoy.AddDays(1).ToDateTime(new TimeOnly(15, 0));
        ciudad.Actividades.Add(new Actividad
        {
            Titulo = "Taller municipal: primeros auxilios emocionales",
            Descripcion = "Jornada abierta para jóvenes sobre escucha activa y rutas de apoyo de la ciudad.",
            Fecha = manana,
            Lugar = "Biblioteca Germán Arciniegas",
            EsDemo = true,
        });
        ciudad.Actividades.Add(new Actividad
        {
            Titulo = "Jornada de bienestar joven al parque",
            Descripcion = "Actividades culturales, deportivas y puntos de orientación de la Alcaldía.",
            Fecha = manana.AddDays(3),
            Lugar = "Parque Los Fundadores",
            EsDemo = true,
        });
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
        db.Instituciones.AddRange(ciudad, colegio, universidad);
        db.SaveChanges();

        db.Administradores.AddRange(
            Endpoints.InstitucionEndpoints.CrearAdmin(ciudad.Id, "alcaldia@villavicencio.gov.co", "Secretaría de Salud y Juventud · Villavicencio", "alcaldia-demo"),
            Endpoints.InstitucionEndpoints.CrearAdmin(colegio.Id, "bienestar@colegio-demo.test", "Coordinación de Bienestar (demo)", "colegio-demo"),
            Endpoints.InstitucionEndpoints.CrearAdmin(universidad.Id, "bienestar@universidad-demo.test", "Oficina de Bienestar (demo)", "universidad-demo"));

        // Planes de bienestar: oferta de la ciudad y de cada institución educativa.
        void Plan(Institucion inst, params (string Nombre, string Categoria, string Horario, string Lugar, string? Inscripcion)[] ofertas)
        {
            var orden = 0;
            foreach (var o in ofertas)
                db.Ofertas.Add(new OfertaBienestar
                {
                    InstitucionId = inst.Id,
                    Nombre = o.Nombre,
                    Categoria = o.Categoria,
                    Horario = o.Horario,
                    Lugar = o.Lugar,
                    Inscripcion = o.Inscripcion,
                    Orden = orden++,
                });
        }
        Plan(ciudad,
            ("Actividad física al aire libre", "Deportes", "M,J 17:00-18:30", "Parque Los Fundadores", "Entrada libre"),
            ("Taller de música y joropo", "Arte y cultura", "V 15:00-17:00", "CORCUMVI", "Inscripción gratuita"),
            ("Círculo de escucha joven", "Salud y bienestar", "X 16:00-17:30", "Casa de la Juventud", "Entrada libre"),
            ("Club de lectura municipal", "Recreación", "S 10:00-12:00", "Biblioteca Germán Arciniegas", null));
        Plan(colegio,
            ("Natación", "Deportes", "L,X 14:00-15:30", "Piscina (ficticia)", "Con el profesor de educación física"),
            ("Taekwondo", "Deportes", "M,J 15:00-16:30", "Gimnasio cubierto (ficticio)", null),
            ("Danza folclórica llanera", "Arte y cultura", "V 14:00-16:00", "Salón de danzas (ficticio)", null),
            ("Pintura y dibujo", "Arte y cultura", "X 15:00-17:00", "Aula de artes (ficticia)", null),
            ("Banda marcial", "Arte y cultura", "S 08:00-11:00", "Patio central (ficticio)", "Audición previa"),
            ("Ajedrez", "Recreación", "M,J 12:30-13:30", "Biblioteca (ficticia)", null));
        Plan(universidad,
            ("Fútbol", "Deportes", "M,J 16:00-18:00", "Cancha principal (ficticia)", "Inscripción en Bienestar"),
            ("Voleibol", "Deportes", "L,X 17:00-19:00", "Coliseo (ficticio)", null),
            ("Gimnasio", "Deportes", "L,M,X,J,V 06:00-20:00", "Gimnasio universitario (ficticio)", "Presenta el carné"),
            ("Yoga", "Salud y bienestar", "L,X 07:00-08:00", "Salón de espejos (ficticio)", null),
            ("Coro universitario", "Arte y cultura", "V 14:00-16:00", "Auditorio (ficticio)", "Audición el primer viernes del mes"),
            ("Teatro", "Arte y cultura", "M,J 18:00-20:00", "Teatro al aire libre (ficticio)", null),
            ("Tutorías de cálculo", "Acompañamiento académico", "L,M,X,J 10:00-12:00", "Bloque B, sala 3 (ficticia)", null),
            ("Club de lectura", "Recreación", "X 12:00-13:00", "Biblioteca (ficticia)", null));
        db.SaveChanges();

        // Líneas propias de cada institución ficticia: solo aparecen en su propio espacio (nunca en la vista por defecto).
        db.Servicios.AddRange(
            new Servicio
            {
                Nombre = "[Demo] Orientación Escolar – Colegio Los Llanos",
                Entidad = colegio.Nombre,
                Descripcion = "Línea ficticia de orientación escolar, registrada por su coordinador de bienestar.",
                Categoria = CategoriaServicio.BienestarInstitucional,
                Telefono = "6080000005",
                WhatsApp = "573000000005",
                Horario = "L-V 07:00-15:00",
                Necesidades = "Orientacion,Actividades",
                Publicos = "ParaMi,UnAmigo,Docente",
                FuenteNombre = $"Registro institucional – {colegio.Nombre}",
                FechaVerificacion = hoy.AddDays(-2),
                VerificadoPor = $"Bienestar · {colegio.Nombre}",
                EsDemo = true,
                InstitucionId = colegio.Id,
            },
            new Servicio
            {
                Nombre = "[Demo] Bienestar – Universidad del Meta",
                Entidad = universidad.Nombre,
                Descripcion = "Línea ficticia de bienestar institucional, registrada por su administrador.",
                Categoria = CategoriaServicio.BienestarInstitucional,
                Telefono = "6080000004",
                WhatsApp = "570000000004",
                Horario = "L-V 07:00-19:00",
                Necesidades = "Orientacion,Informacion,Actividades",
                Publicos = "ParaMi,UnAmigo,Docente",
                FuenteNombre = $"Registro institucional – {universidad.Nombre}",
                FechaVerificacion = hoy.AddDays(-3),
                VerificadoPor = $"Bienestar · {universidad.Nombre}",
                EsDemo = true,
                InstitucionId = universidad.Id,
            });
        db.SaveChanges();
    }
}
