using Microsoft.EntityFrameworkCore;

namespace VibeCheck.Api.Data;

/// <summary>
/// EnsureCreated no modifica una base ya existente: agrega aquí las columnas nuevas
/// para que las bases SQLite creadas antes sigan funcionando sin borrarlas.
/// </summary>
public static class Esquema
{
    private static readonly (string Tabla, string Columna, string Tipo)[] Columnas =
    [
        ("Ofertas", "Imagen", "BLOB"),
        ("Ofertas", "ImagenTipo", "TEXT"),
        ("Actividades", "FechaFin", "TEXT"),
    ];

    public static void Actualizar(AppDb db)
    {
        if (!db.Database.IsSqlite()) return;
        var conexion = db.Database.GetDbConnection();
        db.Database.OpenConnection();
        try
        {
            foreach (var (tabla, columna, tipo) in Columnas)
            {
                using var consulta = conexion.CreateCommand();
                consulta.CommandText = $"SELECT COUNT(*), COALESCE(SUM(name = '{columna}'), 0) FROM pragma_table_info('{tabla}')";
                using (var r = consulta.ExecuteReader())
                {
                    r.Read();
                    if (r.GetInt64(0) == 0 || r.GetInt64(1) > 0) continue; // la tabla no existe o ya tiene la columna
                }
                using var alterar = conexion.CreateCommand();
                alterar.CommandText = $"ALTER TABLE \"{tabla}\" ADD COLUMN \"{columna}\" {tipo} NULL";
                alterar.ExecuteNonQuery();
            }
        }
        finally { db.Database.CloseConnection(); }
    }
}
