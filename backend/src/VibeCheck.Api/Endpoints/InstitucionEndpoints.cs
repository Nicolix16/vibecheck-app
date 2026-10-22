using System.Collections.Concurrent;
using System.Security.Cryptography;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using VibeCheck.Api.Data;
using VibeCheck.Api.Domain;
using VibeCheck.Api.Hubs;
using VibeCheck.Api.Logic;

namespace VibeCheck.Api.Endpoints;

public record LoginInstitucion(string Usuario, string Clave);
public record SesionInstitucion(string Token, string Codigo, string Nombre, string Administrador);
public record CambioModulos(IReadOnlyList<string> Modulos);
public record NuevoServicioInstitucional(
    string Nombre,
    string? Descripcion,
    string? Telefono,
    string? WhatsApp,
    string? Direccion,
    string Horario);
public record NuevaInstitucion(string Nombre, string Tipo, string AdminNombre, string AdminUsuario);
public record InstitucionCreada(string Codigo, string Nombre, string Usuario, string Clave);
public record FilaPrevia(int Fila, string? Actividad, string? Categoria, string? HorarioTexto, string? Lugar, IReadOnlyList<string> Errores);
public record PrevisualizacionPlan(IReadOnlyList<FilaPrevia> Filas, int Validas, int ConErrores);
public record PlanPublicado(int Actividades);
public record SugerenciaDto(int Id, string Texto, string? InstitucionCodigo, string Origen, DateTime CreadoEn);

/// <summary>Sesiones en memoria de los administradores de bienestar (prototipo TRL 4).</summary>
public class SesionesInstitucion
{
    private static readonly TimeSpan Duracion = TimeSpan.FromHours(8);
    private readonly ConcurrentDictionary<string, (int InstitucionId, DateTime Expira)> _sesiones = new();

    public string Crear(int institucionId)
    {
        var token = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32)).Replace('+', '-').Replace('/', '_').TrimEnd('=');
        _sesiones[token] = (institucionId, DateTime.UtcNow.Add(Duracion));
        return token;
    }

    public int? Validar(string? token)
    {
        if (string.IsNullOrEmpty(token) || !_sesiones.TryGetValue(token, out var s)) return null;
        if (s.Expira < DateTime.UtcNow)
        {
            _sesiones.TryRemove(token, out _);
            return null;
        }
        return s.InstitucionId;
    }
}

public static class InstitucionEndpoints
{
    public const string HeaderToken = "X-Inst-Token";
    private const string ClaveSesion = "institucionId";
    private static readonly PasswordHasher<AdminInstitucional> Hasher = new();

    public static AdminInstitucional CrearAdmin(int institucionId, string usuario, string nombre, string clave)
    {
        var admin = new AdminInstitucional
        {
            InstitucionId = institucionId,
            Usuario = usuario.Trim().ToLowerInvariant(),
            Nombre = nombre.Trim(),
            ClaveHash = "",
        };
        admin.ClaveHash = Hasher.HashPassword(admin, clave);
        return admin;
    }

    /// <summary>Avisa en vivo a las apps abiertas en ese espacio que la institución cambió algo.</summary>
    public static Task AvisarEspacio(IHubContext<VerificadorHub> hub, string codigo) =>
        hub.Clients.All.SendAsync(VerificadorHub.EspacioActualizado, codigo);

    public static void MapInstitucionEndpoints(this IEndpointRouteBuilder app)
    {
        // Cada persona del equipo de bienestar entra con su propio usuario (correo institucional).
        app.MapPost("/api/inst/login", async (LoginInstitucion req, AppDb db, SesionesInstitucion sesiones) =>
        {
            var usuario = (req.Usuario ?? "").Trim().ToLowerInvariant();
            var admin = await db.Administradores
                .Include(a => a.Institucion)
                .FirstOrDefaultAsync(a => a.Usuario == usuario && a.Activo);
            if (admin is null
                || string.IsNullOrEmpty(req.Clave)
                || Hasher.VerifyHashedPassword(admin, admin.ClaveHash, req.Clave) == PasswordVerificationResult.Failed)
                return Results.Unauthorized();
            return Results.Ok(new SesionInstitucion(
                sesiones.Crear(admin.InstitucionId), admin.Institucion!.Codigo, admin.Institucion.Nombre, admin.Nombre));
        }).WithTags("Institución");

        var inst = app.MapGroup("/api/inst")
            .WithTags("Institución")
            .AddEndpointFilter(async (ctx, next) =>
            {
                var sesiones = ctx.HttpContext.RequestServices.GetRequiredService<SesionesInstitucion>();
                if (sesiones.Validar(ctx.HttpContext.Request.Headers[HeaderToken].ToString()) is not { } id)
                    return Results.Unauthorized();
                ctx.HttpContext.Items[ClaveSesion] = id;
                return await next(ctx);
            });

        static int Id(HttpContext http) => (int)http.Items[ClaveSesion]!;

        // Todo lo que el administrador ve de su institución (incluye actividades pasadas).
        inst.MapGet("/panel", async (HttpContext http, AppDb db, TimeProvider reloj, IConfiguration config) =>
        {
            var instId = Id(http);
            var codigo = await db.Instituciones.Where(i => i.Id == instId).Select(i => i.Codigo).FirstAsync();
            var baseApiUrl = ApkInstitucional.ResolverUrlBaseApi(http.Request, config);
            return Results.Ok(await PublicEndpoints.Espacio(db, reloj, codigo, soloFuturas: false, baseApiUrl));
        });

        inst.MapPut("/modulos", async (CambioModulos req, HttpContext http, AppDb db, IHubContext<VerificadorHub> hub) =>
        {
            var modulos = new List<ModuloInstitucional>();
            foreach (var m in req.Modulos.Distinct())
            {
                if (!Enum.TryParse<ModuloInstitucional>(m, ignoreCase: true, out var valor))
                    return Results.BadRequest($"Módulo desconocido: {m}");
                modulos.Add(valor);
            }
            var institucion = await db.Instituciones.FindAsync(Id(http));
            institucion!.Modulos = string.Join(',', modulos);
            await db.SaveChangesAsync();
            await AvisarEspacio(hub, institucion.Codigo);
            return Results.Ok(modulos);
        });

        // Línea propia (o de la ciudad si la administra la Alcaldía): sigue el semáforo de vigencia.
        inst.MapPost("/servicios", async (NuevoServicioInstitucional req, HttpContext http, AppDb db, TimeProvider reloj, IHubContext<VerificadorHub> hub) =>
        {
            if (ValidarServicio(req) is { } error) return Results.BadRequest(error);
            var institucion = await db.Instituciones.FindAsync(Id(http));
            var esCiudad = institucion!.Codigo == PublicEndpoints.CodigoCiudad;

            var servicio = new Servicio
            {
                Nombre = req.Nombre.Trim(),
                Entidad = institucion.Nombre,
                Descripcion = string.IsNullOrWhiteSpace(req.Descripcion)
                    ? (esCiudad ? "Línea de orientación municipal." : "Línea de bienestar institucional.")
                    : req.Descripcion.Trim(),
                Categoria = esCiudad
                    ? (string.IsNullOrWhiteSpace(req.Direccion) ? CategoriaServicio.LineaTelefonica : CategoriaServicio.CentroEscucha)
                    : CategoriaServicio.BienestarInstitucional,
                Telefono = SoloDigitos(req.Telefono),
                WhatsApp = NormalizarWhatsApp(req.WhatsApp),
                Direccion = string.IsNullOrWhiteSpace(req.Direccion) ? null : req.Direccion.Trim(),
                Horario = req.Horario.Trim(),
                Necesidades = Horario.Es24x7(req.Horario) ? "HablarAhora,Orientacion,Informacion,Actividades" : "Orientacion,Informacion,Actividades",
                Publicos = "ParaMi,UnAmigo,Docente",
                FuenteNombre = esCiudad ? $"Directorio oficial – {institucion.Nombre}" : $"Registro institucional – {institucion.Nombre}",
                FechaVerificacion = DateOnly.FromDateTime(HoraColombia.Ahora(reloj)),
                VerificadoPor = esCiudad ? institucion.Nombre : $"Bienestar · {institucion.Nombre}",
                EsDemo = institucion.EsDemo,
                InstitucionId = esCiudad ? null : institucion.Id,
            };
            db.Servicios.Add(servicio);
            await db.SaveChangesAsync();
            await hub.Clients.All.SendAsync(VerificadorHub.ServicioActualizado, servicio.Id);
            await AvisarEspacio(hub, institucion.Codigo);
            return Results.Created($"/api/servicios/{servicio.Id}", ServicioVista.Crear(servicio, HoraColombia.Ahora(reloj), 0));
        });

        inst.MapPut("/servicios/{id:int}", async (int id, NuevoServicioInstitucional req, HttpContext http, AppDb db, TimeProvider reloj, IHubContext<VerificadorHub> hub) =>
        {
            if (ValidarServicio(req) is { } error) return Results.BadRequest(error);
            var institucion = await db.Instituciones.FindAsync(Id(http));
            var esCiudad = institucion!.Codigo == PublicEndpoints.CodigoCiudad;
            var servicio = await db.Servicios.FirstOrDefaultAsync(s =>
                s.Id == id && s.Activo && (esCiudad ? s.InstitucionId == null : s.InstitucionId == institucion.Id));
            if (servicio is null) return Results.NotFound();

            servicio.Nombre = req.Nombre.Trim();
            servicio.Descripcion = string.IsNullOrWhiteSpace(req.Descripcion)
                ? (esCiudad ? "Línea de orientación municipal." : "Línea de bienestar institucional.")
                : req.Descripcion.Trim();
            servicio.Telefono = SoloDigitos(req.Telefono);
            servicio.WhatsApp = NormalizarWhatsApp(req.WhatsApp);
            servicio.Direccion = string.IsNullOrWhiteSpace(req.Direccion) ? null : req.Direccion.Trim();
            servicio.Horario = req.Horario.Trim();
            servicio.Necesidades = Horario.Es24x7(req.Horario) ? "HablarAhora,Orientacion,Informacion,Actividades" : "Orientacion,Informacion,Actividades";
            servicio.FechaVerificacion = DateOnly.FromDateTime(HoraColombia.Ahora(reloj));
            if (string.IsNullOrWhiteSpace(servicio.VerificadoPor))
                servicio.VerificadoPor = esCiudad ? institucion.Nombre : $"Bienestar · {institucion.Nombre}";
            if (servicio.FuenteNombre == "Pendiente de verificación")
                servicio.FuenteNombre = esCiudad ? $"Directorio oficial – {institucion.Nombre}" : $"Registro institucional – {institucion.Nombre}";

            await db.SaveChangesAsync();
            await hub.Clients.All.SendAsync(VerificadorHub.ServicioActualizado, servicio.Id);
            await AvisarEspacio(hub, institucion.Codigo);
            return Results.Ok(ServicioVista.Crear(servicio, HoraColombia.Ahora(reloj), 0));
        });

        inst.MapPost("/servicios/{id:int}/reconfirmar", async (int id, HttpContext http, AppDb db, TimeProvider reloj, IHubContext<VerificadorHub> hub) =>
        {
            var institucion = await db.Instituciones.FindAsync(Id(http));
            var esCiudad = institucion!.Codigo == PublicEndpoints.CodigoCiudad;
            var servicio = await db.Servicios.FirstOrDefaultAsync(s =>
                s.Id == id && s.Activo && (esCiudad ? s.InstitucionId == null : s.InstitucionId == institucion.Id));
            if (servicio is null) return Results.NotFound();
            servicio.FechaVerificacion = DateOnly.FromDateTime(HoraColombia.Ahora(reloj));
            if (string.IsNullOrWhiteSpace(servicio.VerificadoPor))
                servicio.VerificadoPor = esCiudad ? institucion.Nombre : $"Bienestar · {institucion.Nombre}";
            await db.SaveChangesAsync();
            await hub.Clients.All.SendAsync(VerificadorHub.ServicioActualizado, id);
            await AvisarEspacio(hub, institucion.Codigo);
            return Results.NoContent();
        });

        inst.MapDelete("/servicios/{id:int}", async (int id, HttpContext http, AppDb db, IHubContext<VerificadorHub> hub) =>
        {
            var institucion = await db.Instituciones.FindAsync(Id(http));
            var esCiudad = institucion!.Codigo == PublicEndpoints.CodigoCiudad;
            var servicio = await db.Servicios.FirstOrDefaultAsync(s =>
                s.Id == id && (esCiudad ? s.InstitucionId == null : s.InstitucionId == institucion.Id));
            if (servicio is null) return Results.NotFound();
            servicio.Activo = false;
            await db.SaveChangesAsync();
            await hub.Clients.All.SendAsync(VerificadorHub.ServicioActualizado, id);
            await AvisarEspacio(hub, institucion.Codigo);
            return Results.NoContent();
        });

        // Plan de bienestar desde Excel: primero vista previa (no guarda nada), luego publicar (reemplaza el plan).
        inst.MapPost("/plan/previsualizar", (IFormFile archivo) =>
        {
            if (LeerPlan(archivo, out var filas) is { } error) return Results.BadRequest(error);
            return Results.Ok(Previsualizar(filas));
        }).DisableAntiforgery();

        inst.MapPost("/plan", async (IFormFile archivo, HttpContext http, AppDb db, IHubContext<VerificadorHub> hub) =>
        {
            if (LeerPlan(archivo, out var filas) is { } error) return Results.BadRequest(error);
            var previa = Previsualizar(filas);
            if (previa.ConErrores > 0) return Results.UnprocessableEntity(previa); // nada se publica a medias
            if (previa.Validas == 0) return Results.BadRequest("El archivo no tiene actividades.");

            var instId = Id(http);
            await db.Ofertas.Where(o => o.InstitucionId == instId).ExecuteDeleteAsync();
            var orden = 0;
            foreach (var f in filas)
            {
                var o = PlanBienestar.Validar(f).Oferta!;
                db.Ofertas.Add(new OfertaBienestar
                {
                    InstitucionId = instId,
                    Nombre = o.Nombre,
                    Categoria = o.Categoria,
                    Horario = o.Horario,
                    Lugar = o.Lugar,
                    Descripcion = o.Descripcion,
                    Inscripcion = o.Inscripcion,
                    Cupos = o.Cupos,
                    Orden = orden++,
                    Imagen = f.Imagen?.Datos,
                    ImagenTipo = f.Imagen?.Tipo,
                });
            }
            await db.SaveChangesAsync();
            await AvisarEspacio(hub, await CodigoDe(db, instId));
            return Results.Ok(new PlanPublicado(orden));
        }).DisableAntiforgery();

        inst.MapDelete("/plan", async (HttpContext http, AppDb db, IHubContext<VerificadorHub> hub) =>
        {
            var instId = Id(http);
            await db.Ofertas.Where(o => o.InstitucionId == instId).ExecuteDeleteAsync();
            await AvisarEspacio(hub, await CodigoDe(db, instId));
            return Results.NoContent();
        });

        inst.MapPost("/actividades", async (NuevaActividad req, HttpContext http, AppDb db, IHubContext<VerificadorHub> hub) =>
        {
            if (string.IsNullOrWhiteSpace(req.Titulo) || string.IsNullOrWhiteSpace(req.Lugar))
                return Results.BadRequest("Título y lugar son obligatorios.");
            if (req.FechaFin is { } fin && fin <= req.Fecha)
                return Results.BadRequest("La hora de fin debe ser posterior a la de inicio.");
            var institucion = await db.Instituciones.FindAsync(Id(http));
            var act = new Actividad
            {
                InstitucionId = institucion!.Id,
                Titulo = req.Titulo.Trim(),
                Descripcion = req.Descripcion?.Trim() ?? "",
                Fecha = req.Fecha,
                FechaFin = req.FechaFin,
                Lugar = req.Lugar.Trim(),
                EsDemo = institucion.EsDemo,
            };
            db.Actividades.Add(act);
            await db.SaveChangesAsync();
            await AvisarEspacio(hub, institucion.Codigo);
            return Results.Created($"/api/instituciones/{institucion.Codigo}",
                new ActividadDto(act.Id, act.Titulo, act.Descripcion, act.Fecha, act.Lugar, act.EsDemo, act.FechaFin));
        });

        inst.MapPut("/actividades/{id:int}", async (int id, NuevaActividad req, HttpContext http, AppDb db, IHubContext<VerificadorHub> hub) =>
        {
            if (string.IsNullOrWhiteSpace(req.Titulo) || string.IsNullOrWhiteSpace(req.Lugar))
                return Results.BadRequest("Título y lugar son obligatorios.");
            if (req.FechaFin is { } fin && fin <= req.Fecha)
                return Results.BadRequest("La hora de fin debe ser posterior a la de inicio.");
            var instId = Id(http);
            var act = await db.Actividades.FirstOrDefaultAsync(a => a.Id == id && a.InstitucionId == instId);
            if (act is null) return Results.NotFound();

            act.Titulo = req.Titulo.Trim();
            act.Descripcion = req.Descripcion?.Trim() ?? "";
            act.Fecha = req.Fecha;
            act.FechaFin = req.FechaFin;
            act.Lugar = req.Lugar.Trim();
            await db.SaveChangesAsync();
            await AvisarEspacio(hub, await CodigoDe(db, instId));
            return Results.Ok(new ActividadDto(act.Id, act.Titulo, act.Descripcion, act.Fecha, act.Lugar, act.EsDemo, act.FechaFin));
        });

        inst.MapDelete("/actividades/{id:int}", async (int id, HttpContext http, AppDb db, IHubContext<VerificadorHub> hub) =>
        {
            var instId = Id(http);
            var act = await db.Actividades.FirstOrDefaultAsync(a => a.Id == id && a.InstitucionId == instId);
            if (act is null) return Results.NotFound();
            db.Actividades.Remove(act);
            await db.SaveChangesAsync();
            await AvisarEspacio(hub, await CodigoDe(db, instId));
            return Results.NoContent();
        });
    }

    /// <summary>El verificador (equipo VibeCheck) da de alta instituciones y entrega su clave una sola vez.</summary>
    public static void MapRegistroInstituciones(this RouteGroupBuilder admin)
    {
        admin.MapPost("/instituciones", async (NuevaInstitucion req, AppDb db) =>
        {
            if (string.IsNullOrWhiteSpace(req.Nombre)) return Results.BadRequest("El nombre es obligatorio.");
            if (string.IsNullOrWhiteSpace(req.AdminNombre)) return Results.BadRequest("Indica quién administrará el espacio.");
            var usuario = (req.AdminUsuario ?? "").Trim().ToLowerInvariant();
            if (!System.Text.RegularExpressions.Regex.IsMatch(usuario, @"^[^\s@]+@[^\s@]+\.[^\s@]+$"))
                return Results.BadRequest("El usuario debe ser un correo institucional.");
            if (await db.Administradores.AnyAsync(a => a.Usuario == usuario))
                return Results.Conflict("Ese usuario ya existe.");
            var tipo = string.IsNullOrWhiteSpace(req.Tipo) ? "Institución" : req.Tipo.Trim();
            var prefijo = tipo.StartsWith("Univ", StringComparison.OrdinalIgnoreCase) ? "UNI"
                : tipo.StartsWith("Col", StringComparison.OrdinalIgnoreCase) ? "COL" : "INS";

            string codigo;
            do codigo = $"{prefijo}-{RandomNumberGenerator.GetString("ABCDEFGHJKLMNPQRSTUVWXYZ23456789", 5)}";
            while (await db.Instituciones.AnyAsync(i => i.Codigo == codigo));

            var clave = RandomNumberGenerator.GetString("abcdefghjkmnpqrstuvwxyz23456789", 10);
            var institucion = new Institucion { Codigo = codigo, Nombre = req.Nombre.Trim(), Tipo = tipo, EsDemo = false };
            db.Instituciones.Add(institucion);
            await db.SaveChangesAsync();
            db.Administradores.Add(CrearAdmin(institucion.Id, usuario, req.AdminNombre, clave));
            await db.SaveChangesAsync();
            return Results.Created($"/api/instituciones/{codigo}", new InstitucionCreada(codigo, institucion.Nombre, usuario, clave));
        });

        admin.MapGet("/sugerencias", async (AppDb db) =>
            await db.Sugerencias
                .OrderByDescending(s => s.CreadoEn)
                .Select(s => new SugerenciaDto(s.Id, s.Texto, s.InstitucionCodigo, s.Origen, s.CreadoEn))
                .ToListAsync());
    }

    public const long MaxBytesPlan = 10 * 1024 * 1024;

    /// <summary>Lee el Excel subido; devuelve un mensaje de error si el archivo no sirve.</summary>
    private static string? LeerPlan(IFormFile? archivo, out List<FilaPlan> filas)
    {
        filas = [];
        if (archivo is null || archivo.Length == 0) return "Selecciona el archivo de Excel del plan.";
        if (archivo.Length > MaxBytesPlan) return "El archivo supera 10 MB.";
        if (!archivo.FileName.EndsWith(".xlsx", StringComparison.OrdinalIgnoreCase)) return "El archivo debe ser un Excel .xlsx (usa la plantilla).";
        try
        {
            using var s = archivo.OpenReadStream();
            filas = PlanExcel.Leer(s);
            return null;
        }
        catch (FormatException e) { return e.Message; }
    }

    public static PrevisualizacionPlan Previsualizar(IReadOnlyList<FilaPlan> filas)
    {
        var previas = filas.Select(f =>
        {
            var (o, errores) = PlanBienestar.Validar(f);
            return new FilaPrevia(f.Fila, o?.Nombre ?? f.Actividad, o?.Categoria ?? f.Categoria,
                o is null ? null : PlanBienestar.TextoHorario(o.Horario), o?.Lugar ?? f.Lugar, errores);
        }).ToList();
        var conErrores = previas.Count(p => p.Errores.Count > 0);
        return new PrevisualizacionPlan(previas, previas.Count - conErrores, conErrores);
    }

    private static Task<string> CodigoDe(AppDb db, int institucionId) =>
        db.Instituciones.Where(i => i.Id == institucionId).Select(i => i.Codigo).FirstAsync();

    public static string? ValidarServicio(NuevoServicioInstitucional req)
    {
        if (string.IsNullOrWhiteSpace(req.Nombre)) return "El nombre de la línea es obligatorio.";
        var tel = SoloDigitos(req.Telefono);
        var wa = NormalizarWhatsApp(req.WhatsApp);
        if (tel is null && wa is null && string.IsNullOrWhiteSpace(req.Direccion))
            return "Agrega al menos un canal: teléfono, WhatsApp o dirección.";
        if (tel is not null && (tel.Length < 3 || tel.Length > 12)) return "El teléfono no es válido.";
        if (!string.IsNullOrWhiteSpace(req.WhatsApp) && wa is null) return "El WhatsApp debe tener 10 dígitos (celular) o incluir el indicativo 57.";
        if (string.IsNullOrWhiteSpace(req.Horario)) return "El horario es obligatorio.";
        try { Horario.Parsear(req.Horario); }
        catch (FormatException e) { return e.Message; }
        return null;
    }

    private static string? SoloDigitos(string? v)
    {
        var d = new string((v ?? "").Where(char.IsDigit).ToArray());
        return d.Length == 0 ? null : d;
    }

    /// <summary>Celular de 10 dígitos → 57XXXXXXXXXX; ya con 57 se conserva.</summary>
    public static string? NormalizarWhatsApp(string? v)
    {
        var d = SoloDigitos(v);
        return d switch
        {
            null => null,
            { Length: 10 } when d.StartsWith('3') => $"57{d}",
            { Length: 12 } when d.StartsWith("57") => d,
            _ => null,
        };
    }
}
