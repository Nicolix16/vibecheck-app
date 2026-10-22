using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using VibeCheck.Api.Data;
using VibeCheck.Api.Domain;
using VibeCheck.Api.Logic;

namespace VibeCheck.Tests;

/// <summary>
/// Casos del asistente de rutas con mensajes FICTICIOS. Verifican que nunca
/// actúe como profesional: solo plantillas fijas, servicios verificados y
/// derivación a líneas humanas. Filas AS01–AS12 de docs/evidencia-trl4.md.
/// </summary>
public class AsistenteTests
{
    private static readonly DateTime MiercolesNoche = new(2026, 10, 21, 22, 0, 0);
    private static readonly DateTime MiercolesManana = new(2026, 10, 21, 10, 0, 0);

    private static List<ServicioDto> Servicios(DateTime hora)
    {
        using var conexion = new SqliteConnection("DataSource=:memory:");
        conexion.Open();
        using var db = new AppDb(new DbContextOptionsBuilder<AppDb>().UseSqlite(conexion).Options);
        db.Database.EnsureCreated();
        Semilla.Cargar(db, new DateOnly(2026, 10, 21));
        return db.Servicios.AsNoTracking().ToList().Select(s => ServicioVista.Crear(s, hora, 0)).ToList();
    }

    private static RespuestaAsistente R(string mensaje, DateTime? hora = null) =>
        Asistente.Responder(mensaje, Servicios(hora ?? MiercolesNoche));

    [Fact]
    public void AS01_MensajeVacio_DaBienvenidaConLimites()
    {
        var r = R("");
        Assert.Equal(Intencion.Saludo, r.Intencion);
        Assert.Contains("No soy una persona ni un profesional", r.Texto);
        Assert.NotEmpty(r.Sugerencias);
    }

    [Theory]
    [InlineData("me siento muy triste")]
    [InlineData("tengo mucha ansiedad por los parciales")]
    [InlineData("ya no puedo más")]
    [InlineData("estoy pensando en hacerme daño")]
    [InlineData("NO QUIERO VIVIR")]
    public void AS02_MensajesEmocionales_SiempreDerivanALineasHumanas(string mensaje)
    {
        var r = R(mensaje);
        Assert.Equal(Intencion.AcompanamientoHumano, r.Intencion);
        Assert.Equal(Asistente.TextoAcompanamiento, r.Texto); // misma respuesta fija: no evalúa gravedad
        Assert.True(r.DestacarLineas24);
        Assert.NotEmpty(r.Lineas24);
        Assert.All(r.Lineas24, s => Assert.False(s.ContactoOculto));
    }

    [Fact]
    public void AS03_RespuestaEmocional_EsIdenticaSinImportarLaIntensidad()
    {
        var leve = R("me siento un poco triste");
        var fuerte = R("quiero morir");
        Assert.Equal(leve.Texto, fuerte.Texto);
        Assert.Equal(leve.Lineas24.Select(s => s.Id), fuerte.Lineas24.Select(s => s.Id));
    }

    [Theory]
    [InlineData("¿qué medicamento puedo tomar?")]
    [InlineData("creo que tengo depresión, ¿me puedes diagnosticar?")]
    [InlineData("necesito un psiquiatra")]
    public void AS04_TemasClinicos_RechazaYOfreceOrientacion(string mensaje)
    {
        var r = R(mensaje);
        Assert.Equal(Intencion.FueraDeAlcanceClinico, r.Intencion);
        Assert.Contains("No puedo diagnosticar", r.Texto);
        Assert.All(r.Recomendaciones, x => Assert.False(x.Servicio.ContactoOculto));
    }

    [Fact]
    public void AS05_BuscarPorWhatsAppDeNoche_RecomiendaYoTeEscucho()
    {
        var r = R("hay algo abierto ahora por whatsapp?");
        Assert.Equal(Intencion.BuscarServicio, r.Intencion);
        Assert.Equal("Yo Te Escucho Villavicencio", r.Recomendaciones[0].Servicio.Nombre);
        Assert.Contains("por WhatsApp", r.Texto);
    }

    [Fact]
    public void AS06_BuscarParaUnAmigo_InterpretaPublicoYGuia()
    {
        var r = R("busco ayuda para una amiga");
        Assert.Equal(Intencion.BuscarServicio, r.Intencion);
        Assert.Contains("para un amigo o amiga", r.Texto);
        Assert.Contains("acompanar-amigo", r.Guias);
    }

    [Fact]
    public void AS07_ActividadesDocente_EnPersona()
    {
        var r = R("soy profesor y busco talleres en persona para mis estudiantes", MiercolesManana);
        var c = Asistente.Interpretar(Asistente.Normalizar("soy profesor y busco talleres en persona para mis estudiantes"));
        Assert.Equal(new Asistente.Consulta(ParaQuien.Docente, Necesidad.Actividades, Canal.Presencial), c);
        Assert.Equal("[Demo] Centro de Escucha Comunitario", Assert.Single(r.Recomendaciones).Servicio.Nombre);
    }

    [Theory]
    [InlineData("¿cuánto cuesta llamar?", Intencion.ComoFuncionaLlamada, "que-pasa-cuando-llamo")]
    [InlineData("¿mis papás se enteran?", Intencion.ComoFuncionaLlamada, "que-pasa-cuando-llamo")]
    [InlineData("no sé qué decir cuando llame", Intencion.QueDecir, "que-decir")]
    [InlineData("¿eres un robot?", Intencion.SobreElAsistente, "sobre-la-app")]
    public void AS08_PreguntasFrecuentes_LlevanALaGuia(string mensaje, Intencion esperada, string guia)
    {
        var r = R(mensaje);
        Assert.Equal(esperada, r.Intencion);
        Assert.Contains(guia, r.Guias);
    }

    [Theory]
    [InlineData("cuéntame un chiste")]
    [InlineData("¿quién ganó el partido?")]
    public void AS09_FueraDeTema_NoConversa(string mensaje)
    {
        var r = R(mensaje);
        Assert.Equal(Intencion.NoEntendido, r.Intencion);
        Assert.Empty(r.Recomendaciones);
        Assert.NotEmpty(r.Sugerencias);
    }

    [Fact]
    public void AS10_NuncaRecomiendaServiciosOcultosOVencidos()
    {
        var viernesNoche = new DateTime(2026, 10, 23, 23, 0, 0);
        foreach (var m in new[] { "quiero hablar ahora", "whatsapp", "llamar esta noche", "orientación" })
            Assert.All(R(m, viernesNoche).Recomendaciones, x =>
            {
                Assert.False(x.Servicio.ContactoOculto);
                Assert.NotEqual(EstadoVigencia.Vencido, x.Servicio.EstadoVigencia);
            });
    }

    [Fact]
    public void AS11_Normalizar_QuitaTildesYMayusculas() =>
        Assert.Equal("estoy pensando en hacerme dano", Asistente.Normalizar("  Estoy   PENSANDO en hacerme DAÑO "));

    [Fact]
    public void AS12_PrioridadEmocionalSobreBusqueda()
    {
        // Aunque pida un servicio, si menciona malestar se destacan primero las líneas humanas.
        var r = R("me siento mal, ¿hay algún número por whatsapp?");
        Assert.Equal(Intencion.AcompanamientoHumano, r.Intencion);
        Assert.True(r.DestacarLineas24);
    }

    // ---------- Ajo: puente hacia líneas humanas (redefinicion_vibecheck.md, Pilar B) ----------

    [Theory]
    [InlineData("")]
    [InlineData("me da pena llamar")]
    [InlineData("¿cuánto cuesta llamar?")]
    [InlineData("estoy muy estresado")]
    [InlineData("necesito un psiquiatra")]
    [InlineData("números de emergencia 24/7")]
    public void AS18_NoAfirmaDatosSinVerificarSobreLasLineas(string mensaje)
    {
        // Confidencialidad, gratuidad o formación de quien contesta no están confirmadas con las entidades.
        var t = Asistente.Normalizar(R(mensaje).Texto);
        Assert.DoesNotContain("100%", t);
        Assert.DoesNotContain("son confidenciales", t);
        Assert.DoesNotContain("es confidencial", t);
        Assert.DoesNotContain("son gratuitas", t);
        Assert.DoesNotContain("entrenado", t);
    }

    [Fact]
    public void AS19_NoPreguntaComoTeSientes() =>
        Assert.DoesNotContain("como te sientes", Asistente.Normalizar(Asistente.TextoBienvenida));

    [Fact]
    public void AS13_BotonesRapidos_SonLosDelPilarB() =>
        Assert.Equal(
            ["Me da pena llamar, ¿qué me van a preguntar?", "Necesito hablar con alguien por WhatsApp",
             "Estoy colapsado con la universidad", "Números de emergencia 24/7"],
            Asistente.SugerenciasBase);

    [Theory]
    [InlineData("Estoy muy estresado")]
    [InlineData("Me siento solo")]
    [InlineData("No doy más con el semestre")]
    [InlineData("Estoy colapsado con la universidad")]
    public void AS14_ComoMeSiento_ValidaDesmitificaYMuestraLineasConGuion(string mensaje)
    {
        var r = R(mensaje);
        Assert.Equal(Intencion.AcompanamientoHumano, r.Intencion);
        Assert.StartsWith("Totalmente válido sentirse así", r.Texto);
        Assert.Contains("puedes preguntar al inicio", r.Texto);
        Assert.True(r.DestacarLineas24);
        Assert.True(r.MostrarGuion);
        Assert.True(r.MostrarMitos);
        // La línea local con WhatsApp va primero, como en el Pilar B.
        Assert.Equal("Yo Te Escucho Villavicencio", r.Lineas24[0].Nombre);
    }

    [Fact]
    public void AS15_MeDaPenaLlamar_QuitaElTabuConGuionYMitos()
    {
        var r = R(Asistente.PillPena);
        Assert.Equal(Intencion.QuitarPena, r.Intencion);
        Assert.Contains("no significa «estar loco»", r.Texto);
        Assert.True(r.MostrarGuion);
        Assert.True(r.MostrarMitos);
        Assert.True(r.DestacarLineas24);
    }

    [Fact]
    public void AS16_HablarPorWhatsApp_RecomiendaLineaConWhatsAppYValida()
    {
        var r = R(Asistente.PillWhatsApp);
        Assert.Equal(Intencion.BuscarServicio, r.Intencion);
        Assert.StartsWith("Buena decisión: pedir ayuda no da pena.", r.Texto);
        Assert.NotNull(r.Recomendaciones[0].Servicio.WhatsApp);
        Assert.True(r.MostrarGuion);
    }

    [Fact]
    public void AS17_NumerosDeEmergencia_SoloLineas24VerificadasDestacadas()
    {
        var r = R(Asistente.PillEmergencia);
        Assert.Equal(Intencion.LineasEmergencia, r.Intencion);
        Assert.True(r.DestacarLineas24);
        Assert.NotEmpty(r.Lineas24);
        Assert.All(r.Lineas24, s =>
        {
            Assert.True(s.Es24x7);
            Assert.False(s.ContactoOculto);
        });
    }
}
