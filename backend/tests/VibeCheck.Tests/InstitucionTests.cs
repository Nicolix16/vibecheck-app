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

    [Fact]
    public async Task IN13_VistaPorDefecto_SoloMuestraNumerosAlcaldiaYPublicos_SinInstituciones()
    {
        var serviciosPorDefecto = (await _http.GetFromJsonAsync<List<ServicioDto>>("/api/servicios", Json))!;
        var siemprePorDefecto = (await _http.GetFromJsonAsync<List<ServicioDto>>("/api/siempre-disponibles", Json))!;

        Assert.Contains(serviciosPorDefecto, s => s.Entidad.Contains("Alcaldía de Villavicencio"));
        Assert.Contains(siemprePorDefecto, s => s.Entidad.Contains("Alcaldía de Villavicencio"));
        Assert.DoesNotContain(serviciosPorDefecto, s => s.InstitucionId is not null);
        Assert.DoesNotContain(serviciosPorDefecto, s => s.Categoria == CategoriaServicio.BienestarInstitucional);
        Assert.DoesNotContain(siemprePorDefecto, s => s.InstitucionId is not null);
        Assert.DoesNotContain(siemprePorDefecto, s => s.Categoria == CategoriaServicio.BienestarInstitucional);
    }

    [Fact]
    public async Task IN14_ApkPorInstitucion_DescargaApkUnicoYFirmadoPorCadaInstitucion()
    {
        var respCol = await _http.GetAsync("/api/instituciones/COL-DEMO-01/apk?qr=1");
        var respUni = await _http.GetAsync("/api/instituciones/UNI-DEMO-01/apk?qr=1");
        Assert.Equal(HttpStatusCode.OK, respCol.StatusCode);
        Assert.Equal(HttpStatusCode.OK, respUni.StatusCode);
        Assert.Equal(ApkInstitucional.TipoContenido, respCol.Content.Headers.ContentType?.MediaType);
        Assert.Equal(ApkInstitucional.TipoContenido, respUni.Content.Headers.ContentType?.MediaType);
        Assert.Equal("vibecheck-col-demo-01.apk", respCol.Content.Headers.ContentDisposition?.FileName?.Trim('"'));
        Assert.Equal("vibecheck-uni-demo-01.apk", respUni.Content.Headers.ContentDisposition?.FileName?.Trim('"'));

        var bytesCol = await respCol.Content.ReadAsByteArrayAsync();
        var bytesUni = await respUni.Content.ReadAsByteArrayAsync();
        Assert.NotEqual(bytesCol, bytesUni);

        using var zipCol = new System.IO.Compression.ZipArchive(new MemoryStream(bytesCol), System.IO.Compression.ZipArchiveMode.Read);
        using var zipUni = new System.IO.Compression.ZipArchive(new MemoryStream(bytesUni), System.IO.Compression.ZipArchiveMode.Read);

        Assert.NotNull(zipCol.GetEntry("AndroidManifest.xml"));
        Assert.NotNull(zipCol.GetEntry("classes.dex"));
        Assert.NotNull(zipCol.GetEntry("assets/webapp/index.html"));
        Assert.Contains(zipCol.Entries, e => e.FullName.StartsWith("META-INF/", StringComparison.OrdinalIgnoreCase));

        using var srCol = new StreamReader(zipCol.GetEntry("assets/webapp/institucion.json")!.Open());
        using var srUni = new StreamReader(zipUni.GetEntry("assets/webapp/institucion.json")!.Open());
        var jsonCol = await srCol.ReadToEndAsync();
        var jsonUni = await srUni.ReadToEndAsync();
        Assert.Contains("COL-DEMO-01", jsonCol);
        Assert.Contains("UNI-DEMO-01", jsonUni);
        Assert.DoesNotContain("UNI-DEMO-01", jsonCol);

        using var msManifestCol = new MemoryStream();
        await zipCol.GetEntry("AndroidManifest.xml")!.Open().CopyToAsync(msManifestCol);
        using var msManifestUni = new MemoryStream();
        await zipUni.GetEntry("AndroidManifest.xml")!.Open().CopyToAsync(msManifestUni);
        Assert.NotEqual(msManifestCol.ToArray(), msManifestUni.ToArray());

        Assert.Equal(HttpStatusCode.NotFound, (await _http.GetAsync("/api/instituciones/NO-EXISTE/apk")).StatusCode);
    }

    [Fact]
    public async Task IN15_ActividadesBienestar_SeActualizanEnLineaSinRedescargarApk()
    {
        var admin = await Sesion(AdminColegio, "colegio-demo");
        var nueva = new
        {
            Titulo = "Jornada de pausa activa en línea",
            Descripcion = "Actividad sincronizada por internet",
            Lugar = "Patio central",
            Fecha = new DateTime(2026, 10, 25, 15, 0, 0, DateTimeKind.Utc),
        };
        var resp = await admin.PostAsJsonAsync("/api/inst/actividades", nueva, Json);
        Assert.Equal(HttpStatusCode.Created, resp.StatusCode);

        var espacio = (await _http.GetFromJsonAsync<InstitucionDto>("/api/instituciones/COL-DEMO-01", Json))!;
        Assert.Contains(espacio.Actividades, a => a.Titulo == "Jornada de pausa activa en línea" && a.Lugar == "Patio central");
        Assert.NotNull(espacio.ApkUrl);
        Assert.Contains("/api/instituciones/COL-DEMO-01/apk", espacio.ApkUrl);
    }

    [Fact]
    public async Task IN16_EditarLineaYActividad_ActualizaDatosEnVivo()
    {
        var admin = await Sesion(AdminColegio, "colegio-demo");

        // Crear y luego editar una línea
        var respLinea = await admin.PostAsJsonAsync("/api/inst/servicios", Linea("[Demo] Línea original"), Json);
        Assert.Equal(HttpStatusCode.Created, respLinea.StatusCode);
        var creada = (await respLinea.Content.ReadFromJsonAsync<ServicioDto>(Json))!;

        var editadaReq = new NuevoServicioInstitucional(
            "[Demo] Línea corregida",
            "Descripción corregida",
            "6086612345",
            "3109876543",
            "Bloque C Oficina 102",
            "24/7");
        var respEditLinea = await admin.PutAsJsonAsync($"/api/inst/servicios/{creada.Id}", editadaReq, Json);
        Assert.Equal(HttpStatusCode.OK, respEditLinea.StatusCode);
        var lineaEditada = (await respEditLinea.Content.ReadFromJsonAsync<ServicioDto>(Json))!;
        Assert.Equal("[Demo] Línea corregida", lineaEditada.Nombre);
        Assert.Equal("Descripción corregida", lineaEditada.Descripcion);
        Assert.Equal("6086612345", lineaEditada.Telefono);
        Assert.Equal("573109876543", lineaEditada.WhatsApp);
        Assert.Equal("24/7", lineaEditada.Horario);

        // Crear y luego editar un taller/actividad
        var respAct = await admin.PostAsJsonAsync("/api/inst/actividades", new
        {
            Titulo = "Taller inicial",
            Descripcion = "Descripción inicial",
            Lugar = "Salón 1",
            Fecha = new DateTime(2026, 10, 26, 15, 0, 0, DateTimeKind.Utc),
        }, Json);
        Assert.Equal(HttpStatusCode.Created, respAct.StatusCode);
        var actCreada = (await respAct.Content.ReadFromJsonAsync<ActividadDto>(Json))!;

        var respEditAct = await admin.PutAsJsonAsync($"/api/inst/actividades/{actCreada.Id}", new
        {
            Titulo = "Taller corregido",
            Descripcion = "Descripción actualizada",
            Lugar = "Auditorio Principal",
            Fecha = new DateTime(2026, 10, 27, 15, 0, 0, DateTimeKind.Utc),
        }, Json);
        Assert.Equal(HttpStatusCode.OK, respEditAct.StatusCode);
        var actEditada = (await respEditAct.Content.ReadFromJsonAsync<ActividadDto>(Json))!;
        Assert.Equal("Taller corregido", actEditada.Titulo);
        Assert.Equal("Descripción actualizada", actEditada.Descripcion);
        Assert.Equal("Auditorio Principal", actEditada.Lugar);
    }

    [Fact]
    public async Task IN17_AdminCiudadPorDefecto_GestionaRutasYEventosDeLaCiudad_ConAislamientoEstricto()
    {
        var adminCiudad = await Sesion("alcaldia@villavicencio.gov.co", "alcaldia-demo");
        var panelCiudad = (await adminCiudad.GetFromJsonAsync<InstitucionDto>("/api/inst/panel", Json))!;
        Assert.Equal(PublicEndpoints.CodigoCiudad, panelCiudad.Codigo);
        Assert.NotEmpty(panelCiudad.Actividades);
        Assert.NotEmpty(panelCiudad.Servicios);

        // Crear una nueva ruta de la ciudad desde el administrador por defecto
        var nuevaRutaCiudad = await adminCiudad.PostAsJsonAsync("/api/inst/servicios",
            new NuevoServicioInstitucional("[Demo] Punto Escucha Joven Municipal", "Atención municipal", "6086701122", null, null, "L-V 08:00-17:00"), Json);
        Assert.Equal(HttpStatusCode.Created, nuevaRutaCiudad.StatusCode);
        var rutaCiudad = (await nuevaRutaCiudad.Content.ReadFromJsonAsync<ServicioDto>(Json))!;
        Assert.Null(rutaCiudad.InstitucionId);

        // La vista por defecto (ciudad) y las instituciones educativas ven las rutas de la ciudad,
        // pero cada institución educativa solo ve las de la ciudad + las suyas propias.
        var serviciosCiudad = (await _http.GetFromJsonAsync<List<ServicioDto>>("/api/servicios", Json))!;
        var serviciosColegio = (await _http.GetFromJsonAsync<List<ServicioDto>>("/api/servicios?inst=COL-DEMO-01", Json))!;
        var serviciosUni = (await _http.GetFromJsonAsync<List<ServicioDto>>("/api/servicios?inst=UNI-DEMO-01", Json))!;

        Assert.Contains(serviciosCiudad, s => s.Id == rutaCiudad.Id);
        Assert.DoesNotContain(serviciosCiudad, s => s.InstitucionId is not null);

        Assert.Contains(serviciosColegio, s => s.Id == rutaCiudad.Id);
        Assert.Contains(serviciosColegio, s => s.Nombre.Contains("Colegio Los Llanos"));
        Assert.DoesNotContain(serviciosColegio, s => s.Nombre.Contains("Universidad del Meta"));

        Assert.Contains(serviciosUni, s => s.Id == rutaCiudad.Id);
        Assert.Contains(serviciosUni, s => s.Nombre.Contains("Universidad del Meta"));
        Assert.DoesNotContain(serviciosUni, s => s.Nombre.Contains("Colegio Los Llanos"));

        // Un colegio no puede editar ni borrar las rutas de la ciudad
        var adminColegio = await Sesion(AdminColegio, "colegio-demo");
        Assert.Equal(HttpStatusCode.NotFound,
            (await adminColegio.PutAsJsonAsync($"/api/inst/servicios/{rutaCiudad.Id}", Linea("Intento"), Json)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound,
            (await adminColegio.DeleteAsync($"/api/inst/servicios/{rutaCiudad.Id}")).StatusCode);
    }
}
