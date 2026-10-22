using System.IO.Compression;
using System.Text;
using System.Xml.Linq;
using ClosedXML.Excel;
using VibeCheck.Api.Logic;

namespace VibeCheck.Tests;

/// <summary>Imágenes del Excel del plan y vigencia de las actividades puntuales (datos ficticios).</summary>
public class ActividadesTests
{
    // PNG de 1×1 px.
    private static readonly byte[] Png = Convert.FromBase64String(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==");

    private static XLWorkbook LibroConFilas()
    {
        var libro = new XLWorkbook();
        var h = libro.AddWorksheet("Plan");
        string[] cab = ["Actividad", "Categoría", "Días", "Hora inicio", "Hora fin", "Lugar", "Imagen"];
        for (var c = 0; c < cab.Length; c++) h.Cell(1, c + 1).Value = cab[c];
        string[][] filas =
        [
            ["Fútbol", "Deportes", "L,X,V", "16:00", "18:00", "Cancha"],
            ["Yoga", "Salud y bienestar", "Lunes", "19:00", "20:00", "Sala 1"],
        ];
        for (var f = 0; f < filas.Length; f++)
            for (var c = 0; c < filas[f].Length; c++) h.Cell(f + 2, c + 1).Value = filas[f][c];
        return libro;
    }

    [Fact]
    public void AC01_Excel_ImagenFlotante_QuedaEnSuFila()
    {
        using var libro = LibroConFilas();
        libro.Worksheet("Plan").AddPicture(new MemoryStream(Png)).MoveTo(libro.Worksheet("Plan").Cell(3, 7));
        using var ms = new MemoryStream();
        libro.SaveAs(ms);
        ms.Position = 0;

        var filas = PlanExcel.Leer(ms);
        Assert.Null(filas.Single(f => f.Actividad == "Fútbol").Imagen);
        var yoga = filas.Single(f => f.Actividad == "Yoga").Imagen;
        Assert.NotNull(yoga);
        Assert.Equal("image/png", yoga.Tipo);
        Assert.Equal(Png, yoga.Datos);
    }

    [Fact]
    public void AC02_Excel_ImagenEnCelda_DeExcel365()
    {
        using var libro = LibroConFilas();
        using var ms = new MemoryStream();
        libro.SaveAs(ms);

        // Se agrega a mano la estructura que Excel 365 escribe con «Colocar en la celda».
        using (var zip = new ZipArchive(ms, ZipArchiveMode.Update, leaveOpen: true))
        {
            void Escribir(string ruta, string xml)
            {
                zip.GetEntry(ruta)?.Delete();
                using var w = new StreamWriter(zip.CreateEntry(ruta).Open(), new UTF8Encoding(false));
                w.Write(xml);
            }
            string Leer(string ruta)
            {
                using var r = new StreamReader(zip.GetEntry(ruta)!.Open());
                return r.ReadToEnd();
            }

            var hoja = XDocument.Parse(Leer("xl/worksheets/sheet1.xml"));
            var ns = hoja.Root!.Name.Namespace;
            hoja.Descendants(ns + "row").Single(r => (string?)r.Attribute("r") == "2")
                .Add(new XElement(ns + "c", new XAttribute("r", "G2"), new XAttribute("t", "e"), new XAttribute("vm", "1"),
                    new XElement(ns + "v", "#VALUE!")));
            Escribir("xl/worksheets/sheet1.xml", hoja.ToString(System.Xml.Linq.SaveOptions.DisableFormatting));
            Escribir("xl/metadata.xml",
                """<metadata xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:xlrd="http://schemas.microsoft.com/office/spreadsheetml/2017/richdata"><metadataTypes count="1"><metadataType name="XLRICHVALUE"/></metadataTypes><futureMetadata name="XLRICHVALUE" count="1"><bk><extLst><ext uri="{3e2802c4-a4d2-4d8b-9148-e3be6c30e623}"><xlrd:rvb i="0"/></ext></extLst></bk></futureMetadata><valueMetadata count="1"><bk><rc t="1" v="0"/></bk></valueMetadata></metadata>""");
            Escribir("xl/richData/rdrichvalue.xml",
                """<rvData xmlns="http://schemas.microsoft.com/office/spreadsheetml/2017/richdata" count="1"><rv s="0"><v>0</v><v>5</v></rv></rvData>""");
            Escribir("xl/richData/rdrichvaluestructure.xml",
                """<rvStructures xmlns="http://schemas.microsoft.com/office/spreadsheetml/2017/richdata" count="1"><s t="_localImage"><k n="_rvRel:LocalImageIdentifier" t="i"/><k n="CalcOrigin" t="i"/></s></rvStructures>""");
            Escribir("xl/richData/richValueRel.xml",
                """<richValueRels xmlns="http://schemas.microsoft.com/office/spreadsheetml/2022/richvaluerel" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><rel r:id="rId1"/></richValueRels>""");
            Escribir("xl/richData/_rels/richValueRel.xml.rels",
                """<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image1.png"/></Relationships>""");
            using (var e = zip.CreateEntry("xl/media/image1.png").Open()) e.Write(Png);
        }
        ms.Position = 0;

        var filas = PlanExcel.Leer(ms);
        var futbol = filas.Single(f => f.Actividad == "Fútbol").Imagen;
        Assert.NotNull(futbol);
        Assert.Equal(Png, futbol.Datos);
        Assert.Null(filas.Single(f => f.Actividad == "Yoga").Imagen);
    }

    [Fact]
    public void AC04_Excel_DeGoogleSheets_ConIdsDeImagenRepetidos()
    {
        using var libro = LibroConFilas();
        var h = libro.Worksheet("Plan");
        h.AddPicture(new MemoryStream(Png)).MoveTo(h.Cell(2, 7));
        h.AddPicture(new MemoryStream(Png)).MoveTo(h.Cell(3, 7));
        using var ms = new MemoryStream();
        libro.SaveAs(ms);

        // Google Sheets escribe id="0" en todas las imágenes.
        using (var zip = new ZipArchive(ms, ZipArchiveMode.Update, leaveOpen: true))
        {
            var entrada = zip.Entries.Single(e => e.FullName.StartsWith("xl/drawings/") && e.FullName.EndsWith(".xml") && !e.FullName.Contains("_rels"));
            XDocument xml;
            using (var s = entrada.Open()) xml = XDocument.Load(s);
            foreach (var c in xml.Descendants().Where(e => e.Name.LocalName == "cNvPr")) c.SetAttributeValue("id", "0");
            var nombre = entrada.FullName;
            entrada.Delete();
            using var w = zip.CreateEntry(nombre).Open();
            xml.Save(w);
        }
        ms.Position = 0;

        var filas = PlanExcel.Leer(ms);
        Assert.All(filas, f => Assert.NotNull(f.Imagen));
    }

    [Fact]
    public void AC03_ActividadSeOculta10MinutosDespuesDeTerminar()
    {
        var inicio = new DateTime(2026, 10, 22, 15, 0, 0);
        var fin = new DateTime(2026, 10, 22, 17, 0, 0);
        Assert.True(VigenciaActividad.Visible(inicio, fin, fin.AddMinutes(9)));
        Assert.False(VigenciaActividad.Visible(inicio, fin, fin.AddMinutes(10)));
        // Sin hora de fin se mantiene todo el día.
        Assert.True(VigenciaActividad.Visible(inicio, null, new DateTime(2026, 10, 22, 23, 59, 0)));
        Assert.False(VigenciaActividad.Visible(inicio, null, new DateTime(2026, 10, 23, 0, 10, 0)));
    }
}
