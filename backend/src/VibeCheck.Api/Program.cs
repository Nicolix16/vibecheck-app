using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using VibeCheck.Api.Data;
using VibeCheck.Api.Endpoints;
using VibeCheck.Api.Hubs;
using VibeCheck.Api.Logic;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<AppDb>(o =>
    o.UseSqlite(builder.Configuration.GetConnectionString("Db")
        ?? $"Data Source={Path.Combine(builder.Environment.ContentRootPath, "vibecheck.db")}"));
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddSingleton<SesionesInstitucion>();

builder.Services.ConfigureHttpJsonOptions(o =>
    o.SerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services.AddSignalR()
    .AddJsonProtocol(o => o.PayloadSerializerOptions.Converters.Add(new JsonStringEnumConverter()));

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(o => o.SwaggerDoc("v1", new() { Title = "VibeCheck Rutas API", Version = "v1" }));

// La app Expo (web y móvil) consume la API desde otro origen.
builder.Services.AddCors(o => o.AddDefaultPolicy(p => p
    .SetIsOriginAllowed(_ => true)
    .AllowAnyHeader()
    .AllowAnyMethod()
    .AllowCredentials()));

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDb>();
    db.Database.EnsureCreated();
    Esquema.Actualizar(db);
    Semilla.Cargar(db, DateOnly.FromDateTime(HoraColombia.Ahora(app.Services.GetRequiredService<TimeProvider>())));
}

app.UseCors();
app.UseSwagger();
app.UseSwaggerUI();

app.MapGet("/", () => Results.Redirect("/swagger")).ExcludeFromDescription();
app.MapGet("/health", () => Results.Ok(new { estado = "ok" }));
app.MapPublicEndpoints();
app.MapAdminEndpoints();
app.MapInstitucionEndpoints();
app.MapHub<VerificadorHub>(VerificadorHub.Ruta);

app.Run();

public partial class Program;
