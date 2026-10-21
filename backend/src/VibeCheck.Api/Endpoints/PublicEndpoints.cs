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
public record InstitucionDto(string Codigo, string Nombre, string Tipo, bool EsDemo, IReadOnlyList<ActividadDto> Actividades);
public record ReporteDto(int Id, int ServicioId, string Servicio, TipoReporte Tipo, string? Comentario, DateTime CreadoEn, EstadoReporte Estado);

public static class PublicEndpoints
{
    public static void MapPublicEndpoints(this IEndpointRouteBuilder app)
    {
        var api = app.MapGroup("/api").WithTags("Público");

        api.MapGet("/servicios", async (AppDb db, TimeProvider reloj, bool? abiertoAhora, CategoriaServicio? categoria) =>
        {
            var lista = await ServiciosVista(db, reloj);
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

        api.MapPost("/ruta", async (RutaRequest req, AppDb db, TimeProvider reloj) =>
        {
            var resultado = RutaGuiada.Resolver(req, await ServiciosVista(db, reloj));
            db.Eventos.Add(new Evento { Tipo = TipoEvento.RutaCompletada, CreadoEn = reloj.GetUtcNow().UtcDateTime });
            await db.SaveChangesAsync();
            return resultado;
        });

        // El texto del mensaje NO se guarda ni se registra: solo se cuenta la consulta.
        api.MapPost("/asistente", async (MensajeAsistente req, AppDb db, TimeProvider reloj) =>
        {
            if ((req.Mensaje?.Length ?? 0) > Asistente.MaxCaracteres)
                return Results.ValidationProblem(new Dictionary<string, string[]>
                {
                    ["mensaje"] = [$"Escribe un mensaje más corto (máximo {Asistente.MaxCaracteres} caracteres)."],
                });

            var respuesta = Asistente.Responder(req.Mensaje, await ServiciosVista(db, reloj));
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

        api.MapGet("/instituciones/{codigo}", async (string codigo, AppDb db, TimeProvider reloj) =>
        {
            var ahora = HoraColombia.Ahora(reloj).Date;
            var inst = await db.Instituciones
                .Include(i => i.Actividades)
                .FirstOrDefaultAsync(i => i.Codigo == codigo.ToUpper());
            if (inst is null) return Results.NotFound();

            var actividades = inst.Actividades
                .Where(a => a.Fecha >= ahora)
                .OrderBy(a => a.Fecha)
                .Select(a => new ActividadDto(a.Id, a.Titulo, a.Descripcion, a.Fecha, a.Lugar, a.EsDemo))
                .ToList();
            return Results.Ok(new InstitucionDto(inst.Codigo, inst.Nombre, inst.Tipo, inst.EsDemo, actividades));
        });

        api.MapGet("/instituciones/{codigo}/qr", async (string codigo, string? appUrl, AppDb db, IConfiguration config) =>
        {
            if (!await db.Instituciones.AnyAsync(i => i.Codigo == codigo.ToUpper()))
                return Results.NotFound();

            var baseUrl = (appUrl ?? config["App:PublicUrl"] ?? "http://localhost:8081").TrimEnd('/');
            var destino = $"{baseUrl}/colegio?inst={Uri.EscapeDataString(codigo.ToUpper())}&qr=1";
            using var generador = new QRCodeGenerator();
            using var datos = generador.CreateQrCode(destino, QRCodeGenerator.ECCLevel.Q);
            var png = new PngByteQRCode(datos).GetGraphic(12);
            return Results.File(png, "image/png");
        });
    }

    public static async Task<List<ServicioDto>> ServiciosVista(AppDb db, TimeProvider reloj)
    {
        var ahora = HoraColombia.Ahora(reloj);
        var pendientes = await db.Reportes
            .Where(r => r.Estado == EstadoReporte.Pendiente)
            .GroupBy(r => r.ServicioId)
            .Select(g => new { g.Key, Total = g.Count() })
            .ToDictionaryAsync(x => x.Key, x => x.Total);

        var servicios = await db.Servicios.Where(s => s.Activo).AsNoTracking().ToListAsync();
        return servicios
            .Select(s => ServicioVista.Crear(s, ahora, pendientes.GetValueOrDefault(s.Id)))
            .ToList();
    }
}
