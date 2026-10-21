using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using VibeCheck.Api.Data;
using VibeCheck.Api.Domain;
using VibeCheck.Api.Logic;

namespace VibeCheck.Tests;

/// <summary>
/// Casos de prueba con personas FICTICIAS sobre los datos semilla.
/// Cada caso corresponde a una fila de docs/evidencia-trl4.md.
/// </summary>
public class RutaGuiadaTests
{
    // 21 oct 2026 = miércoles; 25 oct = domingo; 23 oct = viernes.
    private static readonly DateTime MiercolesNoche = new(2026, 10, 21, 22, 0, 0);
    private static readonly DateTime MiercolesManana = new(2026, 10, 21, 10, 0, 0);
    private static readonly DateTime DomingoManana = new(2026, 10, 25, 10, 0, 0);
    private static readonly DateTime ViernesNoche = new(2026, 10, 23, 23, 0, 0);

    private static List<ServicioDto> Servicios(DateTime horaLocal, Dictionary<string, int>? reportesPorNombre = null)
    {
        using var conexion = new SqliteConnection("DataSource=:memory:");
        conexion.Open();
        using var db = new AppDb(new DbContextOptionsBuilder<AppDb>().UseSqlite(conexion).Options);
        db.Database.EnsureCreated();
        // La semilla se carga con "hoy" = 21 oct para que las fechas demo sean estables.
        Semilla.Cargar(db, new DateOnly(2026, 10, 21));
        return db.Servicios.AsNoTracking().ToList()
            .Select(s => ServicioVista.Crear(s, horaLocal, reportesPorNombre?.GetValueOrDefault(s.Nombre) ?? 0))
            .ToList();
    }

    private static List<string> Nombres(RutaResultado r) => r.Recomendaciones.Select(x => x.Servicio.Nombre).ToList();

    [Fact]
    public void CP01_Laura_ParaMi_HablarAhora_WhatsApp_DeNoche_RecomiendaYoTeEscucho()
    {
        var r = RutaGuiada.Resolver(new(ParaQuien.ParaMi, Necesidad.HablarAhora, Canal.WhatsApp), Servicios(MiercolesNoche));

        Assert.Equal("Yo Te Escucho Villavicencio", r.Recomendaciones[0].Servicio.Nombre);
        Assert.All(r.Recomendaciones, x => Assert.False(string.IsNullOrEmpty(x.Servicio.WhatsApp)));
        Assert.Contains("Atiende por WhatsApp", r.Recomendaciones[0].Motivos);
        Assert.Contains("que-decir", r.Guias);
    }

    [Fact]
    public void CP02_Andres_ParaUnAmigo_HablarAhora_Llamada_IncluyeGuiaDeAcompanamiento()
    {
        var r = RutaGuiada.Resolver(new(ParaQuien.UnAmigo, Necesidad.HablarAhora, Canal.Llamada), Servicios(MiercolesNoche));

        Assert.Equal(3, r.Recomendaciones.Count);
        Assert.All(r.Recomendaciones, x => Assert.True(x.Servicio.AbiertoAhora));
        Assert.All(r.Recomendaciones, x => Assert.False(string.IsNullOrEmpty(x.Servicio.Telefono)));
        Assert.Contains("acompanar-amigo", r.Guias);
    }

    [Fact]
    public void CP03_Docente_Actividades_Presencial_RecomiendaCentroConDireccion()
    {
        var r = RutaGuiada.Resolver(new(ParaQuien.Docente, Necesidad.Actividades, Canal.Presencial), Servicios(MiercolesManana));

        var primero = Assert.Single(r.Recomendaciones);
        Assert.Equal("[Demo] Centro de Escucha Comunitario", primero.Servicio.Nombre);
        Assert.NotNull(primero.Servicio.Direccion);
        Assert.Contains("docentes", r.Guias);
    }

    [Fact]
    public void CP04_ParaMi_Informacion_Domingo_PrimeroLosAbiertos()
    {
        var r = RutaGuiada.Resolver(new(ParaQuien.ParaMi, Necesidad.Informacion), Servicios(DomingoManana));

        Assert.True(r.Recomendaciones[0].Servicio.AbiertoAhora);
        Assert.True(r.Recomendaciones[1].Servicio.AbiertoAhora);
        var cerrado = r.Recomendaciones.Last();
        Assert.False(cerrado.Servicio.AbiertoAhora);
        Assert.Contains(cerrado.Motivos, m => m.StartsWith("Horario:"));
    }

    [Fact]
    public void CP05_ServicioVencido_NuncaSeRecomienda_AunqueEsteAbierto()
    {
        var servicios = Servicios(ViernesNoche);
        var nocturna = servicios.Single(s => s.Nombre == "[Demo] Línea Juvenil Nocturna");
        Assert.True(nocturna.AbiertoAhora);
        Assert.Equal(EstadoVigencia.Vencido, nocturna.EstadoVigencia);

        var r = RutaGuiada.Resolver(new(ParaQuien.ParaMi, Necesidad.HablarAhora), servicios);
        Assert.DoesNotContain("[Demo] Línea Juvenil Nocturna", Nombres(r));
    }

    [Fact]
    public void CP06_ServiciosSinVerificar_OcultanTelefonoYWhatsApp()
    {
        var servicios = Servicios(MiercolesManana);
        var ocultos = servicios.Where(s => s.EstadoVigencia is EstadoVigencia.SinVerificar or EstadoVigencia.Vencido).ToList();

        Assert.NotEmpty(ocultos);
        Assert.All(ocultos, s =>
        {
            Assert.True(s.ContactoOculto);
            Assert.Null(s.Telefono);
            Assert.Null(s.WhatsApp);
            Assert.Null(s.Direccion);
        });
    }

    [Fact]
    public void CP07_HablarAhora_Presencial_DeNoche_AvisaYOfreceOtrosCanales()
    {
        var r = RutaGuiada.Resolver(new(ParaQuien.ParaMi, Necesidad.HablarAhora, Canal.Presencial), Servicios(MiercolesNoche));

        Assert.NotNull(r.Aviso);
        Assert.Contains("atención presencial", r.Aviso);
        Assert.NotEmpty(r.Recomendaciones);
    }

    [Fact]
    public void CP08_ServicioConReportesPendientes_BajaDePrioridadYLoAdvierte()
    {
        var reportes = new Dictionary<string, int> { ["Línea 106 – Salud mental"] = 2 };
        var r = RutaGuiada.Resolver(new(ParaQuien.ParaMi, Necesidad.HablarAhora, Canal.Llamada), Servicios(MiercolesNoche, reportes));

        var ultimo = r.Recomendaciones.Last();
        Assert.Equal("Línea 106 – Salud mental", ultimo.Servicio.Nombre);
        Assert.Contains(ultimo.Motivos, m => m.Contains("reportes en revisión"));
    }

    [Fact]
    public void CP09_SiempreDisponibles_SoloLineasReales24x7Verificadas()
    {
        var r = RutaGuiada.Resolver(new(ParaQuien.ParaMi, Necesidad.Informacion), Servicios(MiercolesManana));

        Assert.NotEmpty(r.SiempreDisponibles);
        Assert.All(r.SiempreDisponibles, s =>
        {
            Assert.True(s.Es24x7);
            Assert.False(s.EsDemo);
            Assert.False(s.ContactoOculto);
        });
        Assert.Contains(r.SiempreDisponibles, s => s.Telefono == "106");
        Assert.Contains(r.SiempreDisponibles, s => s.Telefono == "3163907010");
    }

    [Fact]
    public void CP10_SinCoincidencias_DevuelveAvisoYLineasSiempreDisponibles()
    {
        // Solo servicios ocultos: no hay nada recomendable.
        var soloOcultos = Servicios(MiercolesNoche).Where(s => s.ContactoOculto).ToList();
        var r = RutaGuiada.Resolver(new(ParaQuien.ParaMi, Necesidad.Orientacion), soloOcultos);

        Assert.Empty(r.Recomendaciones);
        Assert.NotNull(r.Aviso);
    }

    [Fact]
    public void CP11_RutaEsDeterminista()
    {
        var req = new RutaRequest(ParaQuien.UnAmigo, Necesidad.Orientacion, Canal.Cualquiera);
        var a = Nombres(RutaGuiada.Resolver(req, Servicios(MiercolesManana)));
        var b = Nombres(RutaGuiada.Resolver(req, Servicios(MiercolesManana)));
        Assert.Equal(a, b);
    }

    [Fact]
    public void CP12_ServiciosDePrueba_NoDicenTenerFuenteOficial()
    {
        var r = RutaGuiada.Resolver(new(ParaQuien.Docente, Necesidad.Actividades), Servicios(MiercolesManana));
        var demos = r.Recomendaciones.Where(x => x.Servicio.EsDemo).ToList();
        Assert.NotEmpty(demos);
        Assert.All(demos, x =>
        {
            Assert.DoesNotContain(x.Motivos, m => m.Contains("fuente oficial"));
            Assert.Contains(x.Motivos, m => m.Contains("dato de prueba"));
        });
    }
}
