using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using QRCoder;
using VibeCheck.Api.Data;
using VibeCheck.Api.Domain;
using VibeCheck.Api.Hubs;
using VibeCheck.Api.Logic;

namespace VibeCheck.Api.Endpoints;

public record NuevoReporte(int ServicioId, TipoReporte Tipo, string? Comentario);
public record MensajeAsistente(string? Mensaje);
public record NuevoEvento(TipoEvento Tipo, int? ServicioId, string? InstitucionCodigo);
public record ActividadDto(int Id, string Titulo, string Descripcion, DateTime Fecha, string Lugar, bool EsDemo, DateTime? FechaFin = null);
public record InstitucionDto(
    string Codigo,
    string Nombre,
    string Tipo,
    bool EsDemo,
    IReadOnlyList<ActividadDto> Actividades,
    IReadOnlyList<ModuloInstitucional> Modulos,
    IReadOnlyList<ServicioDto> Servicios,
    int ActividadesPlan = 0,
    string? ApkUrl = null);
public record OfertaDto(
    int Id,
    string Nombre,
    string Categoria,
    string Horario,
    string HorarioTexto,
    string Lugar,
    string? Descripcion,
    string? Inscripcion,
    int? Cupos,
    bool HayHoy,
    bool EnCurso,
    string? ImagenUrl = null);
public record NuevaSugerencia(string Texto, string? InstitucionCodigo, string? Origen);
public record ReporteDto(int Id, int ServicioId, string Servicio, TipoReporte Tipo, string? Comentario, DateTime CreadoEn, EstadoReporte Estado);

public static class PublicEndpoints
{
    public static void MapPublicEndpoints(this IEndpointRouteBuilder app)
    {
        var api = app.MapGroup("/api").WithTags("Público");

        // ?inst=CODIGO suma las líneas propias de esa institución a las generales.
        api.MapGet("/servicios", async (AppDb db, TimeProvider reloj, bool? abiertoAhora, CategoriaServicio? categoria, string? inst) =>
        {
            var lista = await ServiciosVista(db, reloj, await IdInstitucion(db, inst));
            return lista
                .Where(s => abiertoAhora != true || s.AbiertoAhora)
                .Where(s => categoria is null || s.Categoria == categoria)
                .OrderBy(s => s.ContactoOculto)
                .ThenByDescending(s => s.AbiertoAhora)
                .ThenBy(s => s.EsDemo)
                .ThenBy(s => s.Nombre)
                .ToList();
        });

        api.MapGet("/servicios/{id:int}", async (int id, AppDb db, TimeProvider reloj, string? inst) =>
            (await ServiciosVista(db, reloj, await IdInstitucion(db, inst))).FirstOrDefault(s => s.Id == id) is { } s
                ? Results.Ok(s)
                : Results.NotFound());

        api.MapGet("/siempre-disponibles", async (AppDb db, TimeProvider reloj) =>
            RutaGuiada.Resolver(new RutaRequest(ParaQuien.ParaMi, Necesidad.HablarAhora), await ServiciosVista(db, reloj))
                .SiempreDisponibles);

        api.MapPost("/ruta", async (RutaRequest req, AppDb db, TimeProvider reloj, string? inst) =>
        {
            var resultado = RutaGuiada.Resolver(req, await ServiciosVista(db, reloj, await IdInstitucion(db, inst)));
            db.Eventos.Add(new Evento { Tipo = TipoEvento.RutaCompletada, CreadoEn = reloj.GetUtcNow().UtcDateTime });
            await db.SaveChangesAsync();
            return resultado;
        });

        // El texto del mensaje NO se guarda ni se registra: solo se cuenta la consulta.
        api.MapPost("/asistente", async (MensajeAsistente req, AppDb db, TimeProvider reloj, string? inst) =>
        {
            if ((req.Mensaje?.Length ?? 0) > Asistente.MaxCaracteres)
                return Results.ValidationProblem(new Dictionary<string, string[]>
                {
                    ["mensaje"] = [$"Escribe un mensaje más corto (máximo {Asistente.MaxCaracteres} caracteres)."],
                });

            var respuesta = Asistente.Responder(req.Mensaje, await ServiciosVista(db, reloj, await IdInstitucion(db, inst)));
            db.Eventos.Add(new Evento { Tipo = TipoEvento.AsistenteConsulta, CreadoEn = reloj.GetUtcNow().UtcDateTime });
            await db.SaveChangesAsync();
            return Results.Ok(respuesta);
        });

        api.MapPost("/reportes", async (NuevoReporte req, AppDb db, TimeProvider reloj, IHubContext<VerificadorHub> hub) =>
        {
            if (Privacidad.Validar(req.Comentario) is { } error)
                return Results.ValidationProblem(new Dictionary<string, string[]> { ["comentario"] = [error] });

            var servicio = await db.Servicios.FindAsync(req.ServicioId);
            if (servicio is null) return Results.NotFound();

            var reporte = new Reporte
            {
                ServicioId = servicio.Id,
                Tipo = req.Tipo,
                Comentario = string.IsNullOrWhiteSpace(req.Comentario) ? null : req.Comentario.Trim(),
                CreadoEn = reloj.GetUtcNow().UtcDateTime,
            };
            db.Reportes.Add(reporte);
            await db.SaveChangesAsync();

            var dto = new ReporteDto(reporte.Id, servicio.Id, servicio.Nombre, reporte.Tipo, reporte.Comentario, reporte.CreadoEn, reporte.Estado);
            await hub.Clients.All.SendAsync(VerificadorHub.ReporteCreado, dto);
            return Results.Created($"/api/admin/reportes/{reporte.Id}", dto);
        });

        api.MapPost("/eventos", async (NuevoEvento req, AppDb db, TimeProvider reloj, IHubContext<VerificadorHub> hub) =>
        {
            db.Eventos.Add(new Evento
            {
                Tipo = req.Tipo,
                ServicioId = req.ServicioId,
                InstitucionCodigo = req.InstitucionCodigo?.Trim().ToUpperInvariant(),
                CreadoEn = reloj.GetUtcNow().UtcDateTime,
            });
            await db.SaveChangesAsync();
            await hub.Clients.All.SendAsync(VerificadorHub.MetricasCambiaron);
            return Results.NoContent();
        });

        // Configuración pública del espacio de una institución (se actualiza sola al conectarse a internet).
        api.MapGet("/instituciones/{codigo}", async (string codigo, HttpContext http, AppDb db, TimeProvider reloj, IConfiguration config) =>
        {
            var baseApiUrl = ApkInstitucional.ResolverUrlBaseApi(http.Request, config);
            return await Espacio(db, reloj, codigo, soloFuturas: true, baseApiUrl) is { } dto ? Results.Ok(dto) : Results.NotFound();
        });

        // Plan de bienestar de la institución (oferta permanente: deportes, arte, salud…).
        api.MapGet("/instituciones/{codigo}/plan", async (string codigo, AppDb db, TimeProvider reloj) =>
        {
            var id = await IdInstitucion(db, codigo);
            if (id is null) return Results.NotFound();
            return Results.Ok(await Plan(db, reloj, id.Value));
        });

        api.MapGet("/ofertas/{id:int}/imagen", async (int id, AppDb db) =>
            await db.Ofertas.Where(o => o.Id == id && o.Imagen != null)
                    .Select(o => new { o.Imagen, o.ImagenTipo })
                    .FirstOrDefaultAsync() is { } img
                ? Results.File(img.Imagen!, img.ImagenTipo ?? "application/octet-stream")
                : Results.NotFound());

        api.MapGet("/plan/plantilla", () =>
            Results.File(PlanExcel.GenerarPlantilla(), PlanExcel.TipoContenido, "plantilla-plan-bienestar.xlsx"));

        api.MapPost("/sugerencias", async (NuevaSugerencia req, AppDb db, TimeProvider reloj, IHubContext<VerificadorHub> hub) =>
        {
            if (string.IsNullOrWhiteSpace(req.Texto))
                return Results.ValidationProblem(new Dictionary<string, string[]> { ["texto"] = ["Escribe tu sugerencia."] });
            if (Privacidad.Validar(req.Texto, MaxSugerencia) is { } error)
                return Results.ValidationProblem(new Dictionary<string, string[]> { ["texto"] = [error] });

            var codigo = req.InstitucionCodigo?.Trim().ToUpperInvariant();
            if (codigo is not null && !await db.Instituciones.AnyAsync(i => i.Codigo == codigo)) codigo = null;

            db.Sugerencias.Add(new Sugerencia
            {
                Texto = req.Texto.Trim(),
                InstitucionCodigo = codigo,
                Origen = req.Origen == "institucion" ? "institucion" : "estudiante",
                CreadoEn = reloj.GetUtcNow().UtcDateTime,
            });
            await db.SaveChangesAsync();
            await hub.Clients.All.SendAsync(VerificadorHub.MetricasCambiaron);
            return Results.NoContent();
        });

        // Descarga directa del APK exclusivo de la institución (lo que entrega su código QR en el móvil).
        api.MapGet("/instituciones/{codigo}/apk", async (
            string codigo,
            string? qr,
            HttpContext http,
            AppDb db,
            TimeProvider reloj,
            IConfiguration config,
            IHubContext<VerificadorHub> hub) =>
        {
            var baseApiUrl = ApkInstitucional.ResolverUrlBaseApi(http.Request, config);
            var dto = await Espacio(db, reloj, codigo, soloFuturas: true, baseApiUrl);
            if (dto is null) return Results.NotFound();

            var id = (await IdInstitucion(db, dto.Codigo))!.Value;
            var plan = await Plan(db, reloj, id);
            var servicios = await ServiciosVista(db, reloj, id);

            if (!string.IsNullOrWhiteSpace(qr))
            {
                db.Eventos.Add(new Evento
                {
                    Tipo = TipoEvento.QrEscaneado,
                    InstitucionCodigo = dto.Codigo,
                    CreadoEn = reloj.GetUtcNow().UtcDateTime,
                });
                await db.SaveChangesAsync();
                await hub.Clients.All.SendAsync(VerificadorHub.MetricasCambiaron);
            }

            var apkBytes = ApkInstitucional.GenerarApk(dto, plan, servicios, baseApiUrl);
            return Results.File(apkBytes, ApkInstitucional.TipoContenido, ApkInstitucional.NombreArchivo(dto.Codigo));
        });

        api.MapGet("/instituciones/{codigo}/qr", async (string codigo, string? appUrl, HttpContext http, AppDb db, IConfiguration config) =>
        {
            var normalizado = codigo.Trim().ToUpperInvariant();
            if (!await db.Instituciones.AnyAsync(i => i.Codigo == normalizado))
                return Results.NotFound();

            var baseApiUrl = !string.IsNullOrWhiteSpace(appUrl)
                ? appUrl.TrimEnd('/')
                : ApkInstitucional.ResolverUrlBaseApi(http.Request, config);
            // Cada institución tiene su propio QR que descarga automáticamente el APK exclusivo de esa institución.
            var destino = ApkInstitucional.UrlDescargaApk(baseApiUrl, normalizado, desdeQr: true);
            using var generador = new QRCodeGenerator();
            using var datos = generador.CreateQrCode(destino, QRCodeGenerator.ECCLevel.Q);
            var png = new PngByteQRCode(datos).GetGraphic(12);
            return Results.File(png, "image/png", $"qr-{normalizado.ToLowerInvariant()}.png");
        });
    }

    public const int MaxSugerencia = 500;
    public const string CodigoCiudad = "CIUDAD";

    public static async Task<List<OfertaDto>> Plan(AppDb db, TimeProvider reloj, int institucionId)
    {
        var ahora = HoraColombia.Ahora(reloj);
        // Sin traer los bytes de las imágenes: solo se indica dónde pedirlas.
        var ofertas = await db.Ofertas.Where(o => o.InstitucionId == institucionId)
            .Select(o => new { o.Id, o.Nombre, o.Categoria, o.Horario, o.Lugar, o.Descripcion, o.Inscripcion, o.Cupos, o.Orden, ConImagen = o.Imagen != null })
            .ToListAsync();
        return ofertas
            .OrderBy(o => o.Categoria)
            .ThenBy(o => o.Orden)
            .Select(o => new OfertaDto(o.Id, o.Nombre, o.Categoria, o.Horario, PlanBienestar.TextoHorario(o.Horario), o.Lugar,
                o.Descripcion, o.Inscripcion, o.Cupos, PlanBienestar.HayHoy(o.Horario, ahora), Horario.EstaAbierto(o.Horario, ahora),
                o.ConImagen ? $"/api/ofertas/{o.Id}/imagen" : null))
            .ToList();
    }

    public static async Task<int?> IdInstitucion(AppDb db, string? codigo) =>
        string.IsNullOrWhiteSpace(codigo)
            ? null
            : await db.Instituciones.Where(i => i.Codigo == codigo.Trim().ToUpper()).Select(i => (int?)i.Id).FirstOrDefaultAsync();

    public static async Task<InstitucionDto?> Espacio(
        AppDb db,
        TimeProvider reloj,
        string codigo,
        bool soloFuturas = true,
        string? baseApiUrl = null)
    {
        var ahora = HoraColombia.Ahora(reloj);
        var inst = await db.Instituciones
            .Include(i => i.Actividades)
            .FirstOrDefaultAsync(i => i.Codigo == codigo.Trim().ToUpper());
        if (inst is null) return null;

        var esCiudad = inst.Codigo == CodigoCiudad;
        var actividades = inst.Actividades
            .Where(a => !soloFuturas || VigenciaActividad.Visible(a.Fecha, a.FechaFin, ahora))
            .OrderBy(a => a.Fecha)
            .Select(a => new ActividadDto(a.Id, a.Titulo, a.Descripcion, a.Fecha, a.Lugar, a.EsDemo, a.FechaFin))
            .ToList();
        var servicios = (await ServiciosVista(db, reloj, esCiudad ? null : inst.Id))
            .Where(s => esCiudad ? s.InstitucionId == null : s.InstitucionId == inst.Id)
            .OrderBy(s => s.ContactoOculto)
            .ThenBy(s => s.Nombre)
            .ToList();
        var plan = await db.Ofertas.CountAsync(o => o.InstitucionId == inst.Id);
        var apkUrl = baseApiUrl is null ? null : ApkInstitucional.UrlDescargaApk(baseApiUrl, inst.Codigo, desdeQr: true);
        return new InstitucionDto(inst.Codigo, inst.Nombre, inst.Tipo, inst.EsDemo, actividades, ModulosDe(inst), servicios, plan, apkUrl);
    }

    public static IReadOnlyList<ModuloInstitucional> ModulosDe(Institucion inst) =>
        ServicioVista.ParsearLista<ModuloInstitucional>(inst.Modulos);

    /// <param name="institucionId">Incluye además las líneas propias de esa institución.</param>
    /// <param name="todas">Incluye las líneas de todas las instituciones (panel del verificador).</param>
    public static async Task<List<ServicioDto>> ServiciosVista(AppDb db, TimeProvider reloj, int? institucionId = null, bool todas = false)
    {
        var ahora = HoraColombia.Ahora(reloj);
        var pendientes = await db.Reportes
            .Where(r => r.Estado == EstadoReporte.Pendiente)
            .GroupBy(r => r.ServicioId)
            .Select(g => new { g.Key, Total = g.Count() })
            .ToDictionaryAsync(x => x.Key, x => x.Total);

        var servicios = await db.Servicios
            .Where(s => s.Activo && (todas
                || (s.InstitucionId == null && s.Categoria != CategoriaServicio.BienestarInstitucional)
                || (institucionId != null && s.InstitucionId == institucionId)))
            .AsNoTracking()
            .ToListAsync();
        return servicios
            .Select(s => ServicioVista.Crear(s, ahora, pendientes.GetValueOrDefault(s.Id)))
            .ToList();
    }
}
