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
public record ActividadDto(int Id, string Titulo, string Descripcion, DateTime Fecha, string Lugar, bool EsDemo);
public record InstitucionDto(
    string Codigo,
    string Nombre,
    string Tipo,
    bool EsDemo,
    IReadOnlyList<ActividadDto> Actividades,
    IReadOnlyList<ModuloInstitucional> Modulos,
    IReadOnlyList<ServicioDto> Servicios,
    int ActividadesPlan = 0);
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
    bool EnCurso);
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

        api.MapGet("/servicios/{id:int}", async (int id, AppDb db, TimeProvider reloj) =>
            (await ServiciosVista(db, reloj)).FirstOrDefault(s => s.Id == id) is { } s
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

        // Configuración pública del espacio de una institución (lo que abre su QR).
        api.MapGet("/instituciones/{codigo}", async (string codigo, AppDb db, TimeProvider reloj) =>
            await Espacio(db, reloj, codigo) is { } dto ? Results.Ok(dto) : Results.NotFound());

        // Plan de bienestar de la institución (oferta permanente: deportes, arte, salud…).
        api.MapGet("/instituciones/{codigo}/plan", async (string codigo, AppDb db, TimeProvider reloj) =>
        {
            var id = await IdInstitucion(db, codigo);
            if (id is null) return Results.NotFound();
            return Results.Ok(await Plan(db, reloj, id.Value));
        });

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

        api.MapGet("/instituciones/{codigo}/qr", async (string codigo, string? appUrl, AppDb db, IConfiguration config) =>
        {
            if (!await db.Instituciones.AnyAsync(i => i.Codigo == codigo.ToUpper()))
                return Results.NotFound();

            var baseUrl = (appUrl ?? config["App:PublicUrl"] ?? "http://localhost:8081").TrimEnd('/');
            // El QR abre la app ya configurada con el espacio de la institución (sin login).
            var destino = $"{baseUrl}/espacio?inst={Uri.EscapeDataString(codigo.ToUpper())}&qr=1";
            using var generador = new QRCodeGenerator();
            using var datos = generador.CreateQrCode(destino, QRCodeGenerator.ECCLevel.Q);
            var png = new PngByteQRCode(datos).GetGraphic(12);
            return Results.File(png, "image/png");
        });
    }

    public const int MaxSugerencia = 500;

    public static async Task<List<OfertaDto>> Plan(AppDb db, TimeProvider reloj, int institucionId)
    {
        var ahora = HoraColombia.Ahora(reloj);
        var ofertas = await db.Ofertas.Where(o => o.InstitucionId == institucionId).AsNoTracking().ToListAsync();
        return ofertas
            .OrderBy(o => o.Categoria)
            .ThenBy(o => o.Orden)
            .Select(o => new OfertaDto(o.Id, o.Nombre, o.Categoria, o.Horario, PlanBienestar.TextoHorario(o.Horario), o.Lugar,
                o.Descripcion, o.Inscripcion, o.Cupos, PlanBienestar.HayHoy(o.Horario, ahora), Horario.EstaAbierto(o.Horario, ahora)))
            .ToList();
    }

    public static async Task<int?> IdInstitucion(AppDb db, string? codigo) =>
        string.IsNullOrWhiteSpace(codigo)
            ? null
            : await db.Instituciones.Where(i => i.Codigo == codigo.Trim().ToUpper()).Select(i => (int?)i.Id).FirstOrDefaultAsync();

    public static async Task<InstitucionDto?> Espacio(AppDb db, TimeProvider reloj, string codigo, bool soloFuturas = true)
    {
        var hoy = HoraColombia.Ahora(reloj).Date;
        var inst = await db.Instituciones
            .Include(i => i.Actividades)
            .FirstOrDefaultAsync(i => i.Codigo == codigo.Trim().ToUpper());
        if (inst is null) return null;

        var actividades = inst.Actividades
            .Where(a => !soloFuturas || a.Fecha >= hoy)
            .OrderBy(a => a.Fecha)
            .Select(a => new ActividadDto(a.Id, a.Titulo, a.Descripcion, a.Fecha, a.Lugar, a.EsDemo))
            .ToList();
        var servicios = (await ServiciosVista(db, reloj, inst.Id))
            .Where(s => s.InstitucionId == inst.Id)
            .OrderBy(s => s.ContactoOculto)
            .ThenBy(s => s.Nombre)
            .ToList();
        var plan = await db.Ofertas.CountAsync(o => o.InstitucionId == inst.Id);
        return new InstitucionDto(inst.Codigo, inst.Nombre, inst.Tipo, inst.EsDemo, actividades, ModulosDe(inst), servicios, plan);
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
            .Where(s => s.Activo && (todas || s.InstitucionId == null || s.InstitucionId == institucionId))
            .AsNoTracking()
            .ToListAsync();
        return servicios
            .Select(s => ServicioVista.Crear(s, ahora, pendientes.GetValueOrDefault(s.Id)))
            .ToList();
    }
}
