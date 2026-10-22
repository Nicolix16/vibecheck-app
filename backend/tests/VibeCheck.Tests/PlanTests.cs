using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using ClosedXML.Excel;
using VibeCheck.Api.Endpoints;
using VibeCheck.Api.Logic;

namespace VibeCheck.Tests;

/// <summary>Plan de bienestar institucional cargado desde Excel (datos ficticios).</summary>
public class PlanBienestarTests
{
    [Theory]
    [InlineData("Lunes y miércoles", new[] { 0, 2 })]
    [InlineData("martes, jueves", new[] { 1, 3 })]
    [InlineData("L-V", new[] { 0, 1, 2, 3, 4 })]
    [InlineData("Lunes a viernes", new[] { 0, 1, 2, 3, 4 })]
    [InlineData("Sáb", new[] { 5 })]
    [InlineData("vie - dom", new[] { 4, 5, 6 })]
    [InlineData("Fin de semana", new[] { 5, 6 })]
    [InlineData("L, X y V", new[] { 0, 2, 4 })]
    public void PB01_Dias_EnFormasHabituales(string texto, int[] esperado) =>
        Assert.Equal(esperado, PlanBienestar.ParsearDias(texto));

    [Theory]
    [InlineData("")]
    [InlineData("a veces")]
    [InlineData("Lunes y feriados")]
    public void PB02_Dias_NoReconocidos(string texto) => Assert.Null(PlanBienestar.ParsearDias(texto));

    [Theory]
    [InlineData("16:00", 16, 0)]
    [InlineData("7:30", 7, 30)]
    [InlineData("4:00 pm", 16, 0)]
    [InlineData("4 p. m.", 16, 0)]
    [InlineData("12:00 am", 0, 0)]
    [InlineData("7.30", 7, 30)]
    [InlineData("0.666666666666667", 16, 0)] // hora guardada por Excel como fracción del día
    public void PB03_Horas_EnFormasHabituales(string texto, int h, int m) =>
        Assert.Equal(new TimeOnly(h, m), PlanBienestar.ParsearHora(texto));

    [Theory]
    [InlineData("25:00")]
    [InlineData("tarde")]
    [InlineData("")]
    public void PB04_Horas_Invalidas(string texto) => Assert.Null(PlanBienestar.ParsearHora(texto));

    [Fact]
    public void PB05_FilaValida_GeneraHorarioYCategoriaNormalizada()
    {
        var (o, errores) = PlanBienestar.Validar(new FilaPlan(2, "Natación", "deportes", "Lunes y miércoles", "2:00 pm", "15:30", "Piscina", null, null, "25"));
        Assert.Empty(errores);
        Assert.Equal("Deportes", o!.Categoria);
        Assert.Equal("L,X 14:00-15:30", o.Horario);
        Assert.Equal(25, o.Cupos);
        Assert.Equal("Lunes y miércoles · 14:00–15:30", PlanBienestar.TextoHorario(o.Horario));
    }

    [Fact]
    public void PB06_FilaInvalida_ReportaCadaProblema()
    {
        var (o, errores) = PlanBienestar.Validar(new FilaPlan(5, "", "Deportes", "cuando se pueda", "18:00", "16:00", "", null, null, "muchos"));
        Assert.Null(o);
        Assert.Contains(errores, e => e.Contains("nombre"));
        Assert.Contains(errores, e => e.Contains("lugar"));
        Assert.Contains(errores, e => e.Contains("días"));
        Assert.Contains(errores, e => e.Contains("posterior"));
        Assert.Contains(errores, e => e.Contains("cupos"));
    }

    [Theory]
    [InlineData("L,M,X,J,V 06:00-20:00", "Lunes a viernes · 06:00–20:00")]
    [InlineData("S 08:00-11:00", "Sábado · 08:00–11:00")]
    [InlineData("L,X,V 10:00-11:00", "Lunes, miércoles y viernes · 10:00–11:00")]
    public void PB07_TextoHorario(string horario, string esperado) =>
        Assert.Equal(esperado, PlanBienestar.TextoHorario(horario));

    [Fact]
    public void PB08_Plantilla_SeLeeYSusEjemplosSonValidos()
    {
        var filas = PlanExcel.Leer(new MemoryStream(PlanExcel.GenerarPlantilla()));
        Assert.Equal(3, filas.Count);
        Assert.All(filas, f => Assert.Empty(PlanBienestar.Validar(f).Errores));
    }

    [Fact]
    public void PB09_Excel_ConHorasDeExcelYColumnasEnOtroOrden()
    {
        using var libro = new XLWorkbook();
        var h = libro.AddWorksheet("Plan");
        string[] cab = ["Lugar", "ACTIVIDAD", "Dias", "Hora Inicio", "Hora fin", "Categoria"];
        for (var c = 0; c < cab.Length; c++) h.Cell(1, c + 1).Value = cab[c];
        h.Cell(2, 1).Value = "Coliseo";
        h.Cell(2, 2).Value = "Voleibol";
        h.Cell(2, 3).Value = "Martes y jueves";
        h.Cell(2, 4).Value = new TimeSpan(17, 0, 0); // celda con formato de hora
        h.Cell(2, 5).Value = 0.791666666666667;      // 19:00 como número
        h.Cell(2, 6).Value = "Deportes";
        h.Cell(4, 2).Value = "";                     // filas vacías se ignoran
        using var ms = new MemoryStream();
        libro.SaveAs(ms);
        ms.Position = 0;

        var fila = Assert.Single(PlanExcel.Leer(ms));
        var (o, errores) = PlanBienestar.Validar(fila);
        Assert.Empty(errores);
        Assert.Equal("M,J 17:00-19:00", o!.Horario);
    }

    [Fact]
    public void PB10_Excel_SinColumnasObligatorias_O_NoExcel()
    {
        using var libro = new XLWorkbook();
        libro.AddWorksheet("Plan").Cell(1, 1).Value = "Actividad";
        using var ms = new MemoryStream();
        libro.SaveAs(ms);
        ms.Position = 0;
        var e = Assert.Throws<FormatException>(() => PlanExcel.Leer(ms));
        Assert.Contains("Faltan columnas", e.Message);

        Assert.Throws<FormatException>(() => PlanExcel.Leer(new MemoryStream("no soy excel"u8.ToArray())));
    }
}

public class PlanApiTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() },
    };

    private readonly HttpClient _http = factory.CreateClient();

    private async Task<HttpClient> Admin(string usuario, string clave)
    {
        var s = (await (await _http.PostAsJsonAsync("/api/inst/login", new LoginInstitucion(usuario, clave), Json))
            .Content.ReadFromJsonAsync<SesionInstitucion>(Json))!;
        var c = factory.CreateClient();
        c.DefaultRequestHeaders.Add(InstitucionEndpoints.HeaderToken, s.Token);
        return c;
    }

    private static MultipartFormDataContent Archivo(byte[] contenido, string nombre = "plan.xlsx")
    {
        var archivo = new ByteArrayContent(contenido);
        archivo.Headers.ContentType = new MediaTypeHeaderValue(PlanExcel.TipoContenido);
        return new MultipartFormDataContent { { archivo, "archivo", nombre } };
    }

    private static byte[] Excel(params string[][] filas)
    {
        using var libro = new XLWorkbook();
        var h = libro.AddWorksheet("Plan");
        string[] cab = ["Actividad", "Categoría", "Días", "Hora inicio", "Hora fin", "Lugar"];
        for (var c = 0; c < cab.Length; c++) h.Cell(1, c + 1).Value = cab[c];
        for (var r = 0; r < filas.Length; r++)
            for (var c = 0; c < filas[r].Length; c++)
                h.Cell(r + 2, c + 1).Value = filas[r][c];
        using var ms = new MemoryStream();
        libro.SaveAs(ms);
        return ms.ToArray();
    }

    private async Task<List<OfertaDto>> Plan(string codigo) =>
        (await _http.GetFromJsonAsync<List<OfertaDto>>($"/api/instituciones/{codigo}/plan", Json))!;

    [Fact]
    public async Task PA01_CadaInstitucionTieneSuPropioPlan()
    {
        var colegio = await Plan("COL-DEMO-01");
        var universidad = await Plan("UNI-DEMO-01");
        Assert.Contains(colegio, o => o.Nombre == "Taekwondo");
        Assert.DoesNotContain(colegio, o => o.Nombre == "Fútbol");
        Assert.Contains(universidad, o => o.Nombre == "Fútbol");
        Assert.DoesNotContain(universidad, o => o.Nombre == "Taekwondo");
        Assert.All(universidad, o => Assert.False(string.IsNullOrWhiteSpace(o.HorarioTexto)));
    }

    [Fact]
    public async Task PA02_PlantillaDescargable()
    {
        var resp = await _http.GetAsync("/api/plan/plantilla");
        Assert.Equal(PlanExcel.TipoContenido, resp.Content.Headers.ContentType?.MediaType);
        Assert.NotEmpty(PlanExcel.Leer(new MemoryStream(await resp.Content.ReadAsByteArrayAsync())));
    }

    [Fact]
    public async Task PA03_ConErrores_SeReportanPorFilaYNoSePublicaNada()
    {
        var admin = await Admin("bienestar@colegio-demo.test", "colegio-demo");
        var antes = await Plan("COL-DEMO-01");
        var excel = Excel(
            ["Boxeo", "Deportes", "Lunes", "16:00", "17:00", "Gimnasio"],
            ["Robótica", "Académico", "cuando haya", "10:00", "9:00", "Laboratorio"]);

        var previa = (await (await admin.PostAsync("/api/inst/plan/previsualizar", Archivo(excel)))
            .Content.ReadFromJsonAsync<PrevisualizacionPlan>(Json))!;
        Assert.Equal(1, previa.Validas);
        Assert.Equal(1, previa.ConErrores);
        Assert.Equal(3, previa.Filas.Single(f => f.Errores.Count > 0).Fila); // fila 3 del Excel

        var publicar = await admin.PostAsync("/api/inst/plan", Archivo(excel));
        Assert.Equal(HttpStatusCode.UnprocessableEntity, publicar.StatusCode);
        Assert.Equal(antes.Count, (await Plan("COL-DEMO-01")).Count);
    }

    [Fact]
    public async Task PA04_PublicarReemplazaElPlanSoloDeEsaInstitucion()
    {
        var admin = await Admin("bienestar@universidad-demo.test", "universidad-demo");
        var colegioAntes = await Plan("COL-DEMO-01");
        var excel = Excel(
            ["Boxeo", "Deportes", "Lunes y miércoles", "16:00", "17:30", "Gimnasio"],
            ["Ultimate frisbee", "Deportes", "Sábado", "9:00 am", "11:00 am", "Cancha 2"]);

        var resp = await admin.PostAsync("/api/inst/plan", Archivo(excel));
        Assert.Equal(HttpStatusCode.OK, resp.StatusCode);
        Assert.Equal(2, (await resp.Content.ReadFromJsonAsync<PlanPublicado>(Json))!.Actividades);

        var plan = await Plan("UNI-DEMO-01");
        Assert.Equal(["Boxeo", "Ultimate frisbee"], plan.Select(o => o.Nombre).Order());
        Assert.Equal(colegioAntes.Count, (await Plan("COL-DEMO-01")).Count);

        var espacio = (await _http.GetFromJsonAsync<InstitucionDto>("/api/instituciones/UNI-DEMO-01", Json))!;
        Assert.Equal(2, espacio.ActividadesPlan);
    }

    [Fact]
    public async Task PA05_SinSesion_O_ArchivoNoExcel_Rechazado()
    {
        var sinSesion = await _http.PostAsync("/api/inst/plan", Archivo(Excel(["A", "B", "Lunes", "8:00", "9:00", "C"])));
        Assert.Equal(HttpStatusCode.Unauthorized, sinSesion.StatusCode);

        var admin = await Admin("bienestar@colegio-demo.test", "colegio-demo");
        var csv = await admin.PostAsync("/api/inst/plan/previsualizar", Archivo("a,b,c"u8.ToArray(), "plan.csv"));
        Assert.Equal(HttpStatusCode.BadRequest, csv.StatusCode);
    }
}
