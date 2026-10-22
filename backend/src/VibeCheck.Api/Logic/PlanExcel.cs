using System.Globalization;
using ClosedXML.Excel;

namespace VibeCheck.Api.Logic;

/// <summary>Plantilla de Excel del plan de bienestar: generación y lectura.</summary>
public static class PlanExcel
{
    public const string HojaPlan = "Plan";
    public const string TipoContenido = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

    private static readonly string[] Columnas =
        ["Actividad", "Categoría", "Días", "Hora inicio", "Hora fin", "Lugar", "Descripción", "Inscripción", "Cupos", "Imagen"];

    private static readonly string[] Obligatorias = ["actividad", "categoria", "dias", "hora inicio", "hora fin", "lugar"];

    private static readonly string[][] Ejemplos =
    [
        ["Fútbol", "Deportes", "Martes y jueves", "16:00", "18:00", "Cancha principal", "Entrenamiento abierto a todos los niveles.", "Inscripción en la oficina de Bienestar", "30"],
        ["Yoga", "Salud y bienestar", "Lunes y miércoles", "7:00 am", "8:00 am", "Salón de espejos", "Clase guiada para principiantes.", "", "20"],
        ["Coro institucional", "Arte y cultura", "Viernes", "14:00", "16:00", "Auditorio", "", "Audición el primer viernes del mes", ""],
    ];

    /// <summary>Genera la plantilla con instrucciones, ejemplos y lista desplegable de categorías.</summary>
    public static byte[] GenerarPlantilla()
    {
        using var libro = new XLWorkbook();

        var plan = libro.AddWorksheet(HojaPlan);
        for (var c = 0; c < Columnas.Length; c++)
        {
            var celda = plan.Cell(1, c + 1);
            celda.Value = Columnas[c];
            celda.Style.Font.Bold = true;
            celda.Style.Fill.BackgroundColor = c < 6 ? XLColor.FromHtml("#B8A6E3") : XLColor.FromHtml("#E2D8FA");
        }
        for (var f = 0; f < Ejemplos.Length; f++)
            for (var c = 0; c < Ejemplos[f].Length; c++)
                plan.Cell(f + 2, c + 1).Value = Ejemplos[f][c];

        plan.SheetView.FreezeRows(1);
        plan.Columns(1, 2).Width = 24;
        plan.Column(3).Width = 22;
        plan.Columns(4, 5).Width = 12;
        plan.Column(6).Width = 24;
        plan.Column(7).Width = 40;
        plan.Column(8).Width = 36;
        plan.Column(9).Width = 8;
        plan.Column(10).Width = 22;

        // Lista desplegable de categorías (se permite escribir otra).
        var listas = libro.AddWorksheet("Listas");
        for (var i = 0; i < PlanBienestar.CategoriasSugeridas.Count; i++)
            listas.Cell(i + 1, 1).Value = PlanBienestar.CategoriasSugeridas[i];
        listas.Hide();
        var validacion = plan.Range(2, 2, PlanBienestar.MaxFilas + 1, 2).CreateDataValidation();
        validacion.List(listas.Range(1, 1, PlanBienestar.CategoriasSugeridas.Count, 1));
        validacion.ErrorStyle = XLErrorStyle.Information;
        validacion.ShowErrorMessage = false;

        var ayuda = libro.AddWorksheet("Instrucciones");
        string[] lineas =
        [
            "Plan de bienestar – instrucciones",
            "",
            "1. Escribe una actividad por fila en la hoja «Plan». Las columnas moradas son obligatorias.",
            "2. Días: «Lunes y miércoles», «Martes, jueves», «L-V», «Lunes a viernes» o «Sábado».",
            "3. Horas: 16:00, 4:00 pm o 7:30 am. La hora de fin debe ser posterior a la de inicio.",
            "4. Categoría: elige una de la lista o escribe otra (por ejemplo «Idiomas»).",
            "5. Puedes borrar o reemplazar las filas de ejemplo.",
            "6. No escribas datos personales (nombres de estudiantes, celulares personales).",
            "7. Imagen (opcional): inserta una foto en la fila de la actividad (Insertar → Imágenes, «Colocar en la celda» o sobre la celda). PNG, JPG, GIF o WEBP, hasta 2 MB.",
            "",
            "Al cargar el archivo verás una vista previa con los errores de cada fila antes de publicar.",
            "Publicar reemplaza el plan anterior completo.",
        ];
        for (var i = 0; i < lineas.Length; i++) ayuda.Cell(i + 1, 1).Value = lineas[i];
        ayuda.Cell(1, 1).Style.Font.Bold = true;
        ayuda.Cell(1, 1).Style.Font.FontSize = 14;
        ayuda.Column(1).Width = 100;

        plan.SetTabActive();
        using var ms = new MemoryStream();
        libro.SaveAs(ms);
        return ms.ToArray();
    }

    /// <summary>Lee la hoja «Plan» (o la primera). Lanza FormatException si el archivo no tiene las columnas esperadas.</summary>
    public static List<FilaPlan> Leer(Stream archivo)
    {
        // Copia en memoria (seekable) y compatible con los Excel exportados desde Google Sheets.
        archivo = ImagenesExcel.CorregirIdsDibujos(archivo);

        XLWorkbook libro;
        try { libro = new XLWorkbook(archivo); }
        catch (Exception) { throw new FormatException("El archivo no es un Excel válido (.xlsx). Descarga la plantilla y vuelve a intentarlo."); }

        using (libro)
        {
            var hoja = libro.Worksheets.FirstOrDefault(h => h.Name.Equals(HojaPlan, StringComparison.OrdinalIgnoreCase))
                       ?? libro.Worksheets.First();

            // Encabezados → columna (sin importar orden, tildes ni mayúsculas).
            var columnas = new Dictionary<string, int>();
            foreach (var celda in hoja.Row(1).CellsUsed())
                columnas.TryAdd(Asistente.Normalizar(celda.GetString()), celda.Address.ColumnNumber);
            var faltan = Obligatorias.Where(o => !columnas.ContainsKey(o)).ToList();
            if (faltan.Count > 0)
                throw new FormatException($"Faltan columnas en la hoja «{hoja.Name}»: {string.Join(", ", faltan)}. Usa la plantilla.");

            var imagenes = ImagenesExcel.PorFila(hoja, archivo);
            var filas = new List<FilaPlan>();
            var ultima = hoja.LastRowUsed()?.RowNumber() ?? 1;
            for (var r = 2; r <= ultima; r++)
            {
                string? Valor(string col, bool esHora = false) =>
                    columnas.TryGetValue(col, out var c) ? Texto(hoja.Cell(r, c), esHora) : null;

                var fila = new FilaPlan(r, Valor("actividad"), Valor("categoria"), Valor("dias"),
                    Valor("hora inicio", true), Valor("hora fin", true), Valor("lugar"),
                    Valor("descripcion"), Valor("inscripcion"), Valor("cupos"), imagenes.GetValueOrDefault(r));

                if (new[] { fila.Actividad, fila.Categoria, fila.Dias, fila.HoraInicio, fila.HoraFin, fila.Lugar }
                    .All(string.IsNullOrWhiteSpace)) continue; // fila vacía

                filas.Add(fila);
                if (filas.Count > PlanBienestar.MaxFilas)
                    throw new FormatException($"El plan admite hasta {PlanBienestar.MaxFilas} actividades.");
            }
            return filas;
        }
    }

    /// <summary>Convierte la celda a texto; las horas de Excel (fecha/hora o número) salen como "HH:mm".</summary>
    private static string? Texto(IXLCell celda, bool esHora)
    {
        if (celda.IsEmpty()) return null;
        var v = celda.Value;
        if (esHora)
        {
            if (v.IsDateTime) return v.GetDateTime().ToString("HH:mm", CultureInfo.InvariantCulture);
            if (v.IsTimeSpan) return TimeOnly.FromTimeSpan(v.GetTimeSpan()).ToString("HH:mm", CultureInfo.InvariantCulture);
            if (v.IsNumber && v.GetNumber() is > 0 and < 1)
                return TimeOnly.FromTimeSpan(TimeSpan.FromMinutes(Math.Round(v.GetNumber() * 24 * 60))).ToString("HH:mm", CultureInfo.InvariantCulture);
        }
        if (v.IsNumber) return v.GetNumber().ToString(CultureInfo.InvariantCulture);
        return celda.GetFormattedString().Trim();
    }
}
