using Microsoft.EntityFrameworkCore;
using VibeCheck.Api.Domain;

namespace VibeCheck.Api.Data;

public class AppDb(DbContextOptions<AppDb> options) : DbContext(options)
{
    public DbSet<Servicio> Servicios => Set<Servicio>();
    public DbSet<Reporte> Reportes => Set<Reporte>();
    public DbSet<Evento> Eventos => Set<Evento>();
    public DbSet<Institucion> Instituciones => Set<Institucion>();
    public DbSet<Actividad> Actividades => Set<Actividad>();
    public DbSet<Sugerencia> Sugerencias => Set<Sugerencia>();
    public DbSet<AdminInstitucional> Administradores => Set<AdminInstitucional>();
    public DbSet<OfertaBienestar> Ofertas => Set<OfertaBienestar>();

    protected override void ConfigureConventions(ModelConfigurationBuilder builder)
    {
        // Enums legibles en la base de datos.
        builder.Properties<Enum>().HaveConversion<string>();
    }

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<Reporte>().Property(r => r.Comentario).HasMaxLength(200);
        b.Entity<Institucion>().HasIndex(i => i.Codigo).IsUnique();
        b.Entity<Sugerencia>().Property(s => s.Texto).HasMaxLength(500);
        b.Entity<AdminInstitucional>().HasIndex(a => a.Usuario).IsUnique();
    }
}
