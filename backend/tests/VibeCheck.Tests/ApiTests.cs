using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Time.Testing;
using VibeCheck.Api.Domain;
using VibeCheck.Api.Endpoints;
using VibeCheck.Api.Logic;

namespace VibeCheck.Tests;

public class ApiFactory : WebApplicationFactory<Program>
{
    public const string ClaveAdmin = "clave-de-prueba";
    private readonly string _db = Path.Combine(Path.GetTempPath(), $"vibecheck-test-{Guid.NewGuid():N}.db");

    // Miércoles 21 oct 2026, 10:00 hora Colombia (15:00 UTC).
    public FakeTimeProvider Reloj { get; } = new(new DateTimeOffset(2026, 10, 21, 15, 0, 0, TimeSpan.Zero));

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseSetting("ConnectionStrings:Db", $"Data Source={_db}");
        builder.UseSetting("Admin:Clave", ClaveAdmin);
        builder.ConfigureServices(s => s.Replace(ServiceDescriptor.Singleton<TimeProvider>(Reloj)));
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        Microsoft.Data.Sqlite.SqliteConnection.ClearAllPools();
        File.Delete(_db);
    }
}

public class ApiTests : IClassFixture<ApiFactory>
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() },
    };

    private readonly ApiFactory _factory;
    private readonly HttpClient _http;

    public ApiTests(ApiFactory factory)
    {
        _factory = factory;
        _http = factory.CreateClient();
    }

    private HttpClient Admin()
    {
        var c = _factory.CreateClient();
        c.DefaultRequestHeaders.Add(AdminEndpoints.HeaderClave, ApiFactory.ClaveAdmin);
        return c;
    }

    private async Task<List<ServicioDto>> Servicios() =>
        (await _http.GetFromJsonAsync<List<ServicioDto>>("/api/servicios", Json))!;

    [Fact]
    public async Task Directorio_NingunServicioNoVerificadoExponeContacto()
    {
        var servicios = await Servicios();
        Assert.All(servicios.Where(s => !Vigencia.MostrarContacto(s.EstadoVigencia)), s =>
        {
            Assert.Null(s.Telefono);
            Assert.Null(s.WhatsApp);
        });
        Assert.All(servicios.Where(s => !s.ContactoOculto), s =>
        {
            Assert.NotNull(s.FechaVerificacion);
            Assert.False(string.IsNullOrWhiteSpace(s.FuenteNombre));
        });
    }

    [Fact]
    public async Task Ruta_DevuelveRecomendacionesExplicadas()
    {
        var resp = await _http.PostAsJsonAsync("/api/ruta",
            new RutaRequest(ParaQuien.ParaMi, Necesidad.HablarAhora, Canal.WhatsApp), Json);
        resp.EnsureSuccessStatusCode();
        var r = (await resp.Content.ReadFromJsonAsync<RutaResultado>(Json))!;

        Assert.NotEmpty(r.Recomendaciones);
        Assert.All(r.Recomendaciones, x => Assert.NotEmpty(x.Motivos));
    }

    [Fact]
    public async Task Reporte_ConDatosPersonales_EsRechazado()
    {
        var id = (await Servicios()).First(s => !s.ContactoOculto).Id;
        var resp = await _http.PostAsJsonAsync("/api/reportes",
            new NuevoReporte(id, TipoReporte.NoContesta, "llámenme al 3001234567"), Json);
        Assert.Equal(HttpStatusCode.BadRequest, resp.StatusCode);
    }

    [Fact]
    public async Task Admin_SinClave_NoAutorizado()
    {
        var resp = await _http.GetAsync("/api/admin/reportes");
        Assert.Equal(HttpStatusCode.Unauthorized, resp.StatusCode);
    }

    [Fact]
    public async Task FlujoCompleto_Reportar_Verificar_Resolver()
    {
        var admin = Admin();
        var vencido = (await Servicios()).Single(s => s.Nombre == "[Demo] Línea Juvenil Nocturna");
        Assert.True(vencido.ContactoOculto);

        // 1. Un usuario reporta (sin datos personales).
        var creado = await _http.PostAsJsonAsync("/api/reportes",
            new NuevoReporte(vencido.Id, TipoReporte.NoContesta, "Nadie contesta en el horario publicado"), Json);
        Assert.Equal(HttpStatusCode.Created, creado.StatusCode);
        Assert.Equal(1, (await Servicios()).Single(s => s.Id == vencido.Id).ReportesPendientes);

        // 2. El verificador lo ve en su bandeja.
        var pendientes = await admin.GetFromJsonAsync<List<ReporteDto>>("/api/admin/reportes?estado=Pendiente", Json);
        Assert.Contains(pendientes!, r => r.ServicioId == vencido.Id);

        // 3. Verificación sin fuente es rechazada.
        var sinFuente = await admin.PostAsJsonAsync($"/api/admin/servicios/{vencido.Id}/verificar",
            new Verificacion("Verificador", "", null, null, null, null), Json);
        Assert.Equal(HttpStatusCode.BadRequest, sinFuente.StatusCode);

        // 4. Re-verifica con fuente: queda vigente, contacto visible y reportes resueltos.
        var ok = await admin.PostAsJsonAsync($"/api/admin/servicios/{vencido.Id}/verificar",
            new Verificacion("Verificador", "Llamada de confirmación a la entidad (ficticia)", null, null, null, null), Json);
        ok.EnsureSuccessStatusCode();
        var actualizado = (await ok.Content.ReadFromJsonAsync<ServicioDto>(Json))!;
        Assert.Equal(EstadoVigencia.Vigente, actualizado.EstadoVigencia);
        Assert.False(actualizado.ContactoOculto);
        Assert.NotNull(actualizado.Telefono);
        Assert.Equal(0, actualizado.ReportesPendientes);
    }

    [Fact]
    public async Task Metricas_CuentanEventosAnonimos()
    {
        var admin = Admin();
        var antes = (await admin.GetFromJsonAsync<Metricas>("/api/admin/metricas", Json))!;
        await _http.PostAsJsonAsync("/api/eventos", new NuevoEvento(TipoEvento.Llamar, 1, null), Json);
        await _http.PostAsJsonAsync("/api/eventos", new NuevoEvento(TipoEvento.QrEscaneado, null, "col-demo-01"), Json);
        var despues = (await admin.GetFromJsonAsync<Metricas>("/api/admin/metricas", Json))!;

        Assert.Equal(antes.Llamadas + 1, despues.Llamadas);
        Assert.Equal(antes.QrEscaneados + 1, despues.QrEscaneados);
    }

    [Fact]
    public async Task Institucion_ActividadesYQr()
    {
        var inst = await _http.GetFromJsonAsync<InstitucionDto>("/api/instituciones/col-demo-01", Json);
        Assert.NotEmpty(inst!.Actividades);

        var qr = await _http.GetAsync("/api/instituciones/COL-DEMO-01/qr?appUrl=http://demo.local");
        Assert.Equal("image/png", qr.Content.Headers.ContentType?.MediaType);
        Assert.Equal(HttpStatusCode.NotFound, (await _http.GetAsync("/api/instituciones/NO-EXISTE")).StatusCode);
    }
}

public class AsistenteApiTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() },
    };

    [Fact]
    public async Task Asistente_RespondeYNoAceptaMensajesLargos()
    {
        var http = factory.CreateClient();
        var ok = await http.PostAsJsonAsync("/api/asistente", new MensajeAsistente("busco algo por whatsapp"), Json);
        ok.EnsureSuccessStatusCode();
        var r = (await ok.Content.ReadFromJsonAsync<RespuestaAsistente>(Json))!;
        Assert.Equal(Intencion.BuscarServicio, r.Intencion);

        var largo = await http.PostAsJsonAsync("/api/asistente", new MensajeAsistente(new string('a', 501)), Json);
        Assert.Equal(HttpStatusCode.BadRequest, largo.StatusCode);
    }
}
