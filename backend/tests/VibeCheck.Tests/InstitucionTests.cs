using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using VibeCheck.Api.Domain;
using VibeCheck.Api.Endpoints;
using VibeCheck.Api.Logic;

namespace VibeCheck.Tests;

/// <summary>
/// Espacios institucionales: cada colegio o universidad configura sus módulos y líneas
/// propias; el QR abre la app con esa configuración. Datos y claves ficticios.
/// </summary>
public class InstitucionTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() },
    };

    private const string AdminColegio = "bienestar@colegio-demo.test";
    private const string AdminUniversidad = "bienestar@universidad-demo.test";

    private readonly HttpClient _http = factory.CreateClient();

    private async Task<HttpClient> Sesion(string usuario, string clave)
    {
        var resp = await _http.PostAsJsonAsync("/api/inst/login", new LoginInstitucion(usuario, clave), Json);
        resp.EnsureSuccessStatusCode();
        var sesion = (await resp.Content.ReadFromJsonAsync<SesionInstitucion>(Json))!;
        var c = factory.CreateClient();
        c.DefaultRequestHeaders.Add(InstitucionEndpoints.HeaderToken, sesion.Token);
        return c;
    }

    private HttpClient Verificador()
    {
        var c = factory.CreateClient();
        c.DefaultRequestHeaders.Add(AdminEndpoints.HeaderClave, ApiFactory.ClaveAdmin);
        return c;
    }

    private static NuevoServicioInstitucional Linea(string nombre) =>
        new(nombre, "Orientación para estudiantes (ficticia)", "6080000099", "3000000099", null, "L-V 08:00-17:00");

    [Fact]
    public async Task IN01_Login_ClaveIncorrecta_NoAutoriza()
    {
        var resp = await _http.PostAsJsonAsync("/api/inst/login", new LoginInstitucion(AdminColegio, "otra"), Json);
        Assert.Equal(HttpStatusCode.Unauthorized, resp.StatusCode);
    }

    [Fact]
    public async Task IN02_Panel_SinSesion_NoAutoriza()
    {
        Assert.Equal(HttpStatusCode.Unauthorized, (await _http.GetAsync("/api/inst/panel")).StatusCode);
    }

    [Fact]
    public async Task IN03_Modulos_SeGuardanYLosVeElEstudianteSinLogin()
    {
        var admin = await Sesion(AdminColegio, "colegio-demo");
        var ok = await admin.PutAsJsonAsync("/api/inst/modulos", new CambioModulos(["Respiracion", "Pomodoro"]), Json);
        ok.EnsureSuccessStatusCode();

        // El QR abre el espacio público: sin login.
        var espacio = (await _http.GetFromJsonAsync<InstitucionDto>("/api/instituciones/col-demo-01", Json))!;
        Assert.Equal([ModuloInstitucional.Respiracion, ModuloInstitucional.Pomodoro], espacio.Modulos);

        var malo = await admin.PutAsJsonAsync("/api/inst/modulos", new CambioModulos(["RegistroDeAnimo"]), Json);
        Assert.Equal(HttpStatusCode.BadRequest, malo.StatusCode);
    }

    [Fact]
    public async Task IN04_LineaInstitucional_TieneFuenteYFechaYSoloApareceEnSuEspacio()
    {
        var admin = await Sesion(AdminUniversidad, "universidad-demo");
        var resp = await admin.PostAsJsonAsync("/api/inst/servicios", Linea("[Demo] Línea de prueba IN04"), Json);
        Assert.Equal(HttpStatusCode.Created, resp.StatusCode);
        var creada = (await resp.Content.ReadFromJsonAsync<ServicioDto>(Json))!;

        Assert.StartsWith("Registro institucional", creada.FuenteNombre);
        Assert.NotNull(creada.FechaVerificacion);
        Assert.Equal(EstadoVigencia.Vigente, creada.EstadoVigencia);
        Assert.Equal("573000000099", creada.WhatsApp);

        var conInst = await _http.GetFromJsonAsync<List<ServicioDto>>("/api/servicios?inst=UNI-DEMO-01", Json);
        var general = await _http.GetFromJsonAsync<List<ServicioDto>>("/api/servicios", Json);
        var otraInst = await _http.GetFromJsonAsync<List<ServicioDto>>("/api/servicios?inst=COL-DEMO-01", Json);
        Assert.Contains(conInst!, s => s.Id == creada.Id);
        Assert.DoesNotContain(general!, s => s.Id == creada.Id);
        Assert.DoesNotContain(otraInst!, s => s.Id == creada.Id);
    }

    [Theory]
    [InlineData("", "6080000099", "L-V 08:00-17:00")]   // sin nombre
    [InlineData("Línea", null, "L-V 08:00-17:00")]       // sin ningún canal
    [InlineData("Línea", "6080000099", "lunes a viernes")] // horario inválido
    public async Task IN05_LineaInstitucional_DatosInvalidos_Rechazados(string nombre, string? tel, string horario)
    {
        var admin = await Sesion(AdminUniversidad, "universidad-demo");
        var resp = await admin.PostAsJsonAsync("/api/inst/servicios",
            new NuevoServicioInstitucional(nombre, null, tel, null, null, horario), Json);
        Assert.Equal(HttpStatusCode.BadRequest, resp.StatusCode);
    }

    [Fact]
    public async Task IN06_UnaInstitucionNoPuedeTocarLineasDeOtra()
    {
        var uni = await Sesion(AdminUniversidad, "universidad-demo");
        var creada = (await (await uni.PostAsJsonAsync("/api/inst/servicios", Linea("[Demo] Línea IN06"), Json))
            .Content.ReadFromJsonAsync<ServicioDto>(Json))!;

        var colegio = await Sesion(AdminColegio, "colegio-demo");
        Assert.Equal(HttpStatusCode.NotFound, (await colegio.DeleteAsync($"/api/inst/servicios/{creada.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await uni.DeleteAsync($"/api/inst/servicios/{creada.Id}")).StatusCode);

        var espacio = (await _http.GetFromJsonAsync<InstitucionDto>("/api/instituciones/UNI-DEMO-01", Json))!;
        Assert.DoesNotContain(espacio.Servicios, s => s.Id == creada.Id);
    }

    [Fact]
    public async Task IN07_VerificadorRegistraInstitucion_YSuAdminPuedeEntrar()
    {
        var resp = await Verificador().PostAsJsonAsync("/api/admin/instituciones", new NuevaInstitucion("Colegio Ficticio Nuevo", "Colegio", "Rectoría (prueba)", "Bienestar@Nuevo-Demo.test"), Json);
        Assert.Equal(HttpStatusCode.Created, resp.StatusCode);
        var nueva = (await resp.Content.ReadFromJsonAsync<InstitucionCreada>(Json))!;
        Assert.StartsWith("COL-", nueva.Codigo);
        Assert.True(nueva.Clave.Length >= 10);

        Assert.Equal("bienestar@nuevo-demo.test", nueva.Usuario);
        var admin = await Sesion(nueva.Usuario, nueva.Clave);
        var panel = (await admin.GetFromJsonAsync<InstitucionDto>("/api/inst/panel", Json))!;
        Assert.Equal("Colegio Ficticio Nuevo", panel.Nombre);
        Assert.Empty(panel.Modulos);

        // Sin clave de verificador no se pueden registrar instituciones.
        var sinClave = await _http.PostAsJsonAsync("/api/admin/instituciones", new NuevaInstitucion("X", "Colegio", "Y", "y@x.test"), Json);
        Assert.Equal(HttpStatusCode.Unauthorized, sinClave.StatusCode);
    }

    [Fact]
    public async Task IN08_Sugerencias_SinDatosPersonales_YLasVenLosDesarrolladores()
    {
        var conTelefono = await _http.PostAsJsonAsync("/api/sugerencias",
            new NuevaSugerencia("Escríbanme al 3001234567", "COL-DEMO-01", "estudiante"), Json);
        Assert.Equal(HttpStatusCode.BadRequest, conTelefono.StatusCode);

        var ok = await _http.PostAsJsonAsync("/api/sugerencias",
            new NuevaSugerencia("Sería útil un recordatorio de pausas activas", "COL-DEMO-01", "estudiante"), Json);
        Assert.Equal(HttpStatusCode.NoContent, ok.StatusCode);

        var lista = await Verificador().GetFromJsonAsync<List<SugerenciaDto>>("/api/admin/sugerencias", Json);
        Assert.Contains(lista!, s => s.Texto.Contains("pausas activas") && s.InstitucionCodigo == "COL-DEMO-01");
    }

    [Theory]
    [InlineData("3001234567", "573001234567")]
    [InlineData("300 123 4567", "573001234567")]
    [InlineData("573001234567", "573001234567")]
    [InlineData("12345", null)]
    [InlineData(null, null)]
    public void IN09_NormalizarWhatsApp(string? entrada, string? esperado) =>
        Assert.Equal(esperado, InstitucionEndpoints.NormalizarWhatsApp(entrada));

    [Fact]
    public async Task IN10_CadaAdministradorEntraSoloASuInstitucion()
    {
        foreach (var (usuario, clave, nombre) in new[]
                 {
                     (AdminColegio, "colegio-demo", "[Demo] Colegio Los Llanos"),
                     (AdminUniversidad, "universidad-demo", "[Demo] Universidad del Meta"),
                 })
        {
            var resp = await _http.PostAsJsonAsync("/api/inst/login", new LoginInstitucion(usuario, clave), Json);
            var sesion = (await resp.Content.ReadFromJsonAsync<SesionInstitucion>(Json))!;
            Assert.Equal(nombre, sesion.Nombre);
            Assert.False(string.IsNullOrWhiteSpace(sesion.Administrador));
        }

        // La clave de un administrador no sirve para el usuario del otro.
        var cruzada = await _http.PostAsJsonAsync("/api/inst/login", new LoginInstitucion(AdminUniversidad, "colegio-demo"), Json);
        Assert.Equal(HttpStatusCode.Unauthorized, cruzada.StatusCode);
    }

    [Fact]
    public async Task IN11_UsuarioSinDistinguirMayusculas()
    {
        var resp = await _http.PostAsJsonAsync("/api/inst/login", new LoginInstitucion("  Bienestar@Colegio-Demo.TEST ", "colegio-demo"), Json);
        Assert.Equal(HttpStatusCode.OK, resp.StatusCode);
    }

    [Fact]
    public async Task IN12_RegistroRechazaUsuarioDuplicadoOInvalido()
    {
        var duplicado = await Verificador().PostAsJsonAsync("/api/admin/instituciones",
            new NuevaInstitucion("Otra", "Colegio", "Alguien", AdminColegio), Json);
        Assert.Equal(HttpStatusCode.Conflict, duplicado.StatusCode);

        var invalido = await Verificador().PostAsJsonAsync("/api/admin/instituciones",
            new NuevaInstitucion("Otra", "Colegio", "Alguien", "no-es-correo"), Json);
        Assert.Equal(HttpStatusCode.BadRequest, invalido.StatusCode);
    }
}
