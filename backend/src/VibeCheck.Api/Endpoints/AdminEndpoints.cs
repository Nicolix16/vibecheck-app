using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using VibeCheck.Api.Data;
using VibeCheck.Api.Domain;
using VibeCheck.Api.Hubs;
using VibeCheck.Api.Logic;

namespace VibeCheck.Api.Endpoints;

public record Verificacion(
    string VerificadoPor,
    string FuenteNombre,
    string? FuenteUrl,
    string? Telefono,
    string? WhatsApp,
    string? Horario,
    bool ResolverReportes = true);

public record Resolucion(EstadoReporte Estado, string? Nota);
public record NuevaActividad(string Titulo, string Descripcion, DateTime Fecha, string Lugar, DateTime? FechaFin = null);
public record ServicioMetrica(int ServicioId, string Nombre, int Llamadas, int WhatsApps);
public record Metricas(
    int Dias,
    int RutasCompletadas,
    int Llamadas,
    int WhatsApps,
    int GuiasVistas,
    int QrEscaneados,
    int ConsultasAsistente,
    int ReportesPendientes,
    IReadOnlyDictionary<EstadoVigencia, int> ServiciosPorVigencia,
    IReadOnlyList<ServicioMetrica> TopServicios);

public static class AdminEndpoints
{
    public const string HeaderClave = "X-Admin-Key";

    public static void MapAdminEndpoints(this IEndpointRouteBuilder app)
    {
        var admin = app.MapGroup("/api/admin")
            .WithTags("Verificador")
            .AddEndpointFilter(async (ctx, next) =>
            {
                var esperada = ctx.HttpContext.RequestServices.GetRequiredService<IConfiguration>()["Admin:Clave"];
                var recibida = ctx.HttpContext.Request.Headers[HeaderClave].ToString();
                if (string.IsNullOrEmpty(esperada) || recibida != esperada)
                    return Results.Unauthorized();
                return await next(ctx);
            });

        admin.MapRegistroInstituciones();

        admin.MapGet("/reportes", async (AppDb db, EstadoReporte? estado) =>
            await db.Reportes
                .Where(r => estado == null || r.Estado == estado)
                .OrderByDescending(r => r.CreadoEn)
                .Select(r => new ReporteDto(r.Id, r.ServicioId, r.Servicio!.Nombre, r.Tipo, r.Comentario, r.CreadoEn, r.Estado))
                .ToListAsync());

        admin.MapPost("/reportes/{id:int}/resolver", async (int id, Resolucion req, AppDb db, TimeProvider reloj, IHubContext<VerificadorHub> hub) =>
        {
            var reporte = await db.Reportes.FindAsync(id);
            if (reporte is null) return Results.NotFound();
            if (req.Estado == EstadoReporte.Pendiente) return Results.BadRequest("Use Resuelto o Descartado.");

            reporte.Estado = req.Estado;
            reporte.NotaResolucion = req.Nota;
            reporte.ResueltoEn = reloj.GetUtcNow().UtcDateTime;
            await db.SaveChangesAsync();
            await hub.Clients.All.SendAsync(VerificadorHub.ServicioActualizado, reporte.ServicioId);
            return Results.NoContent();
        });

        // Servicios que necesitan atención: vencidos, sin verificar, por vencer o con reportes.
        admin.MapGet("/servicios/pendientes", async (AppDb db, TimeProvider reloj) =>
            (await PublicEndpoints.ServiciosVista(db, reloj, todas: true))
                .Where(s => s.EstadoVigencia != EstadoVigencia.Vigente || s.ReportesPendientes > 0)
                .OrderByDescending(s => s.ReportesPendientes)
                .ThenByDescending(s => s.EstadoVigencia)
                .ToList());

        admin.MapPost("/servicios/{id:int}/verificar", async (int id, Verificacion req, AppDb db, TimeProvider reloj, IHubContext<VerificadorHub> hub) =>
        {
            if (string.IsNullOrWhiteSpace(req.VerificadoPor) || string.IsNullOrWhiteSpace(req.FuenteNombre))
                return Results.BadRequest("Toda verificación requiere responsable y fuente oficial.");
            if (req.Horario is not null)
            {
                try { Horario.Parsear(req.Horario); }
                catch (FormatException e) { return Results.BadRequest(e.Message); }
            }

            var servicio = await db.Servicios.FindAsync(id);
            if (servicio is null) return Results.NotFound();

            var ahoraUtc = reloj.GetUtcNow().UtcDateTime;
            servicio.FechaVerificacion = DateOnly.FromDateTime(HoraColombia.Ahora(reloj));
            servicio.VerificadoPor = req.VerificadoPor.Trim();
            servicio.FuenteNombre = req.FuenteNombre.Trim();
            servicio.FuenteUrl = req.FuenteUrl ?? servicio.FuenteUrl;
            servicio.Telefono = req.Telefono ?? servicio.Telefono;
            servicio.WhatsApp = req.WhatsApp ?? servicio.WhatsApp;
            servicio.Horario = req.Horario ?? servicio.Horario;

            if (req.ResolverReportes)
            {
                await db.Reportes
                    .Where(r => r.ServicioId == id && r.Estado == EstadoReporte.Pendiente)
                    .ExecuteUpdateAsync(u => u
                        .SetProperty(r => r.Estado, EstadoReporte.Resuelto)
                        .SetProperty(r => r.ResueltoEn, ahoraUtc)
                        .SetProperty(r => r.NotaResolucion, "Resuelto al re-verificar el servicio"));
            }
            await db.SaveChangesAsync();
            await hub.Clients.All.SendAsync(VerificadorHub.ServicioActualizado, id);
            return Results.Ok((await PublicEndpoints.ServiciosVista(db, reloj, todas: true)).First(s => s.Id == id));
        });

        admin.MapGet("/metricas", async (AppDb db, TimeProvider reloj, int? dias) =>
        {
            var d = Math.Clamp(dias ?? 7, 1, 90);
            var desde = reloj.GetUtcNow().UtcDateTime.AddDays(-d);
            var eventos = await db.Eventos.Where(e => e.CreadoEn >= desde).AsNoTracking().ToListAsync();
            var servicios = await PublicEndpoints.ServiciosVista(db, reloj);
            int Contar(TipoEvento t) => eventos.Count(e => e.Tipo == t);

            var top = eventos
                .Where(e => e.ServicioId != null && e.Tipo is TipoEvento.Llamar or TipoEvento.WhatsApp)
                .GroupBy(e => e.ServicioId!.Value)
                .Select(g => new ServicioMetrica(
                    g.Key,
                    servicios.FirstOrDefault(s => s.Id == g.Key)?.Nombre ?? $"Servicio {g.Key}",
                    g.Count(e => e.Tipo == TipoEvento.Llamar),
                    g.Count(e => e.Tipo == TipoEvento.WhatsApp)))
                .OrderByDescending(m => m.Llamadas + m.WhatsApps)
                .Take(5)
                .ToList();

            return new Metricas(
                d,
                Contar(TipoEvento.RutaCompletada),
                Contar(TipoEvento.Llamar),
                Contar(TipoEvento.WhatsApp),
                Contar(TipoEvento.GuiaVista),
                Contar(TipoEvento.QrEscaneado),
                Contar(TipoEvento.AsistenteConsulta),
                await db.Reportes.CountAsync(r => r.Estado == EstadoReporte.Pendiente),
                Enum.GetValues<EstadoVigencia>().ToDictionary(e => e, e => servicios.Count(s => s.EstadoVigencia == e)),
                top);
        });

        admin.MapPost("/instituciones/{codigo}/actividades", async (string codigo, NuevaActividad req, AppDb db) =>
        {
            var inst = await db.Instituciones.FirstOrDefaultAsync(i => i.Codigo == codigo.ToUpper());
            if (inst is null) return Results.NotFound();
            if (string.IsNullOrWhiteSpace(req.Titulo) || string.IsNullOrWhiteSpace(req.Lugar))
                return Results.BadRequest("Título y lugar son obligatorios.");

            var act = new Actividad
            {
                InstitucionId = inst.Id,
                Titulo = req.Titulo.Trim(),
                Descripcion = req.Descripcion.Trim(),
                Fecha = req.Fecha,
                FechaFin = req.FechaFin,
                Lugar = req.Lugar.Trim(),
            };
            db.Actividades.Add(act);
            await db.SaveChangesAsync();
            return Results.Created($"/api/instituciones/{inst.Codigo}",
                new ActividadDto(act.Id, act.Titulo, act.Descripcion, act.Fecha, act.Lugar, act.EsDemo, act.FechaFin));
        });
    }
}
