using System.IO.Compression;
using System.Xml.Linq;
using ClosedXML.Excel;

namespace VibeCheck.Api.Logic;

/// <summary>Imagen anclada a una fila del Excel del plan.</summary>
public record ImagenExcel(byte[] Datos, string Tipo);

/// <summary>
/// Extrae las imágenes del Excel del plan, una por fila (la primera que encuentre en esa fila).
/// Admite imágenes flotantes («Colocar sobre las celdas») e imágenes dentro de la celda («Colocar en la celda»).
/// </summary>
public static class ImagenesExcel
{
    /// <param name="archivo">El mismo .xlsx (seekable) con el que se abrió el libro.</param>
    public static Dictionary<int, ImagenExcel> PorFila(IXLWorksheet hoja, Stream archivo)
    {
        var resultado = new Dictionary<int, ImagenExcel>();

        foreach (var imagen in hoja.Pictures)
        {
            var fila = imagen.TopLeftCell.Address.RowNumber;
            if (resultado.ContainsKey(fila)) continue;
            using var ms = new MemoryStream();
            imagen.ImageStream.Position = 0;
            imagen.ImageStream.CopyTo(ms);
            if (Crear(ms.ToArray()) is { } img) resultado[fila] = img;
        }

        try
        {
            archivo.Position = 0;
            foreach (var (fila, img) in EnCelda(archivo, hoja.Name))
                resultado.TryAdd(fila, img);
        }
        catch (Exception e) when (e is InvalidDataException or System.Xml.XmlException or IOException)
        {
            // Si la parte de imágenes en celda no se entiende, se conservan las flotantes.
        }
        return resultado;
    }

    /// <summary>
    /// Google Sheets exporta todas las imágenes con el mismo id (cNvPr id="0") y ClosedXML rechaza el libro
    /// por ids repetidos. Devuelve una copia del .xlsx con los ids de los dibujos renumerados.
    /// </summary>
    public static MemoryStream CorregirIdsDibujos(Stream archivo)
    {
        var copia = new MemoryStream();
        archivo.CopyTo(copia);
        try
        {
            using var zip = new ZipArchive(copia, ZipArchiveMode.Update, leaveOpen: true);
            var dibujos = zip.Entries
                .Where(e => e.FullName.StartsWith("xl/drawings/", StringComparison.OrdinalIgnoreCase)
                            && !e.FullName.Contains("/_rels/") && e.FullName.EndsWith(".xml", StringComparison.OrdinalIgnoreCase))
                .ToList();
            var id = 1;
            foreach (var entrada in dibujos)
            {
                XDocument xml;
                using (var s = entrada.Open()) xml = XDocument.Load(s);
                var ids = xml.Descendants().Where(e => e.Name.LocalName == "cNvPr").Select(e => e.Attribute("id")).OfType<XAttribute>().ToList();
                if (ids.Select(a => a.Value).Distinct().Count() == ids.Count && ids.All(a => a.Value != "0")) { id += ids.Count; continue; }
                foreach (var a in ids) a.Value = (id++).ToString();

                var nombre = entrada.FullName;
                entrada.Delete();
                using var w = zip.CreateEntry(nombre).Open();
                xml.Save(w, System.Xml.Linq.SaveOptions.DisableFormatting);
            }
        }
        catch (InvalidDataException)
        {
            // No es un zip: se deja igual para que la lectura reporte que no es un Excel válido.
        }
        copia.Position = 0;
        return copia;
    }

    /// <summary>Reconoce el formato por sus primeros bytes; solo se aceptan los que un navegador muestra.</summary>
    private static ImagenExcel? Crear(byte[] d)
    {
        string? tipo = d switch
        {
            [0x89, 0x50, 0x4E, 0x47, ..] => "image/png",
            [0xFF, 0xD8, 0xFF, ..] => "image/jpeg",
            [0x47, 0x49, 0x46, 0x38, ..] => "image/gif",
            [0x52, 0x49, 0x46, 0x46, _, _, _, _, 0x57, 0x45, 0x42, 0x50, ..] => "image/webp",
            [0x42, 0x4D, ..] => "image/bmp",
            _ => null,
        };
        return tipo is null ? null : new ImagenExcel(d, tipo);
    }

    /// <summary>
    /// Imágenes «en celda» (Excel 365): la celda lleva vm="n" → metadata.xml → rdrichvalue.xml →
    /// richValueRel.xml → xl/media/imagenN.
    /// </summary>
    private static IEnumerable<(int Fila, ImagenExcel Imagen)> EnCelda(Stream archivo, string nombreHoja)
    {
        using var zip = new ZipArchive(archivo, ZipArchiveMode.Read, leaveOpen: true);
        XDocument? Leer(string ruta) => zip.GetEntry(ruta) is { } e ? XDocument.Load(e.Open()) : null;
        static IEnumerable<XElement> Hijos(XContainer? x, string nombre) =>
            x?.Descendants().Where(e => e.Name.LocalName == nombre) ?? [];
        static string? Atributo(XElement e, string nombre) =>
            e.Attributes().FirstOrDefault(a => a.Name.LocalName == nombre)?.Value;

        var valores = Leer("xl/richData/rdrichvalue.xml");
        if (valores is null) yield break;

        // Ruta de la hoja dentro del zip.
        var libro = Leer("xl/workbook.xml");
        var idHoja = Hijos(libro, "sheet").FirstOrDefault(s => Atributo(s, "name") == nombreHoja) is { } sh ? Atributo(sh, "id") : null;
        var destinoHoja = Hijos(Leer("xl/_rels/workbook.xml.rels"), "Relationship")
            .FirstOrDefault(r => Atributo(r, "Id") == idHoja) is { } rel ? Atributo(rel, "Target") : null;
        if (destinoHoja is null || Leer(Resolver("xl", destinoHoja)) is not { } hoja) yield break;

        // vm (1-based) → índice del valor enriquecido.
        var metadata = Leer("xl/metadata.xml");
        var rvb = Hijos(metadata, "futureMetadata").FirstOrDefault(f => Atributo(f, "name") == "XLRICHVALUE") is { } fm
            ? Hijos(fm, "bk").Select(bk => Hijos(bk, "rvb").FirstOrDefault() is { } r ? int.Parse(Atributo(r, "i") ?? "-1") : -1).ToList()
            : [];
        var valueMeta = Hijos(Hijos(metadata, "valueMetadata").FirstOrDefault(), "bk")
            .Select(bk => Hijos(bk, "rc").FirstOrDefault() is { } rc ? int.Parse(Atributo(rc, "v") ?? "-1") : -1).ToList();
        int IndiceValor(int vm) =>
            vm - 1 < valueMeta.Count && valueMeta[vm - 1] is >= 0 and var v && v < rvb.Count ? rvb[v] : vm - 1;

        // Posición de la clave de la imagen en cada estructura.
        var estructuras = Hijos(Leer("xl/richData/rdrichvaluestructure.xml"), "s")
            .Select(s => Hijos(s, "k").ToList().FindIndex(k => Atributo(k, "n") == "_rvRel:LocalImageIdentifier"))
            .ToList();
        var listaValores = Hijos(valores, "rv").ToList();

        var relIds = Hijos(Leer("xl/richData/richValueRel.xml"), "rel").Select(r => Atributo(r, "id")).ToList();
        var destinos = Hijos(Leer("xl/richData/_rels/richValueRel.xml.rels"), "Relationship")
            .ToDictionary(r => Atributo(r, "Id") ?? "", r => Atributo(r, "Target") ?? "");

        foreach (var celda in Hijos(hoja, "c"))
        {
            if (!int.TryParse(Atributo(celda, "vm"), out var vm) || vm < 1) continue;
            var referencia = Atributo(celda, "r") ?? "";
            if (!int.TryParse(new string(referencia.Where(char.IsDigit).ToArray()), out var fila)) continue;

            var iv = IndiceValor(vm);
            if (iv < 0 || iv >= listaValores.Count) continue;
            var rv = listaValores[iv];
            var s = int.TryParse(Atributo(rv, "s"), out var si) && si < estructuras.Count ? estructuras[si] : 0;
            var v = Hijos(rv, "v").ToList();
            if (s < 0 || s >= v.Count || !int.TryParse(v[s].Value, out var ir) || ir >= relIds.Count) continue;
            if (relIds[ir] is not { } id || !destinos.TryGetValue(id, out var destino)) continue;
            if (zip.GetEntry(Resolver("xl/richData", destino)) is not { } entrada) continue;

            using var ms = new MemoryStream();
            using (var e = entrada.Open()) e.CopyTo(ms);
            if (Crear(ms.ToArray()) is { } img) yield return (fila, img);
        }
    }

    /// <summary>Resuelve el destino de una relación (relativo a la carpeta de la parte o absoluto con «/»).</summary>
    private static string Resolver(string carpeta, string destino)
    {
        List<string> partes = destino.StartsWith('/') ? [] : [.. carpeta.Split('/')];
        foreach (var p in destino.TrimStart('/').Split('/'))
        {
            if (p == "..") { if (partes.Count > 0) partes.RemoveAt(partes.Count - 1); }
            else if (p is not ("." or "")) partes.Add(p);
        }
        return string.Join('/', partes);
    }
}
