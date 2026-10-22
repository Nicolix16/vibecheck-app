using System.Collections.Concurrent;
using System.Diagnostics;
using System.IO.Compression;
using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using VibeCheck.Api.Endpoints;

namespace VibeCheck.Api.Logic;

/// <summary>
/// Empaqueta y firma un APK de Android exclusivo para cada institución.
/// Cada institución recibe su propio identificador de paquete (<c>co.vibecheck.i.p...</c>),
/// su propio nombre de aplicación y su configuración inicial (<c>assets/webapp/institucion.json</c>)
/// con la URL del backend para sincronizar próximas actividades automáticamente al conectarse a internet.
/// </summary>
public static class ApkInstitucional
{
    public const string TipoContenido = "application/vnd.android.package-archive";
    private const string MarcadorPaquete = "p000000000000000"; // 16 caracteres
    private const string MarcadorEtiqueta = "I000000000000000"; // 16 caracteres

    private static readonly JsonSerializerOptions JsonWeb = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() },
    };

    private static readonly ConcurrentDictionary<string, byte[]> CacheApk = new();

    public static string NombreArchivo(string codigo)
    {
        var limpio = new string(codigo.Trim().ToLowerInvariant().Select(c => char.IsLetterOrDigit(c) ? c : '-').ToArray()).Trim('-');
        return $"vibecheck-{(string.IsNullOrEmpty(limpio) ? "institucion" : limpio)}.apk";
    }

    /// <summary>
    /// Calcula el segmento de 16 caracteres del paquete Android único para el código de la institución.
    /// Solo usa letras minúsculas y dígitos (sin guiones bajos al final) para máxima compatibilidad en Android/MIUI.
    /// </summary>
    public static string SegmentoPaquete(string codigo)
    {
        var limpio = new string(codigo.Trim().ToLowerInvariant().Where(char.IsLetterOrDigit).ToArray());
        var baseSeg = "p" + limpio;
        if (baseSeg.Length <= 16)
            return baseSeg.PadRight(16, '0');

        var hash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(codigo.Trim().ToUpperInvariant()))).ToLowerInvariant()[..6];
        return (baseSeg[..10] + hash).PadRight(16, '0');
    }

    public static string EtiquetaManifest(string codigo)
    {
        var limpio = codigo.Trim().ToUpperInvariant();
        return limpio.Length >= 16 ? limpio[..16] : limpio.PadRight(16, ' ');
    }

    /// <summary>
    /// Resuelve la URL base del backend alcanzable desde un teléfono móvil en la red local.
    /// Si la petición entra por <c>localhost</c> o <c>127.0.0.1</c>, la reemplaza por la IP LAN activa del equipo.
    /// </summary>
    public static string ResolverUrlBaseApi(HttpRequest? request, IConfiguration config)
    {
        var configurada = config["App:PublicApiUrl"];
        if (!string.IsNullOrWhiteSpace(configurada))
            return configurada.TrimEnd('/');

        var scheme = request?.Scheme is { Length: > 0 } s ? s : "http";
        var host = request?.Host.Host is { Length: > 0 } h ? h : "localhost";
        var port = request?.Host.Port;

        if (EsLoopback(host))
        {
            var ipLan = DetectarIpLan();
            if (ipLan is not null)
                host = ipLan;
            port ??= 5080;
        }

        return port.HasValue ? $"{scheme}://{host}:{port.Value}" : $"{scheme}://{host}";
    }

    public static string UrlDescargaApk(string baseApiUrl, string codigo, bool desdeQr = false) =>
        $"{baseApiUrl.TrimEnd('/')}/api/instituciones/{Uri.EscapeDataString(codigo.Trim().ToUpperInvariant())}/apk{(desdeQr ? "?qr=1" : "")}";

    public static byte[] GenerarApk(
        InstitucionDto institucion,
        IReadOnlyList<OfertaDto> plan,
        IReadOnlyList<ServicioDto> serviciosCombinados,
        string apiUrl)
    {
        var payloadObj = new
        {
            codigo = institucion.Codigo,
            apiUrl,
            institucion,
            plan,
            servicios = serviciosCombinados,
            generadoEn = DateTime.UtcNow.ToString("O"),
        };
        var dirRecursos = ResolverDirectorioRecursos();
        var rutaPlantilla = Path.Combine(dirRecursos, "plantilla-institucion.apk");

        if (!File.Exists(rutaPlantilla))
            throw new FileNotFoundException("No se encontró la plantilla base de APK institucional.", rutaPlantilla);

        var marcaPlantilla = File.GetLastWriteTimeUtc(rutaPlantilla).Ticks;
        var jsonSinFecha = JsonSerializer.Serialize(new { marcaPlantilla, institucion.Codigo, apiUrl, institucion, plan, servicios = serviciosCombinados }, JsonWeb);
        var claveCache = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(jsonSinFecha)));

        if (CacheApk.TryGetValue(claveCache, out var enCache))
            return enCache;

        var jsonBytes = JsonSerializer.SerializeToUtf8Bytes(payloadObj, JsonWeb);

        var bytesSinFirmar = ConstruirApkPersonalizado(rutaPlantilla, institucion.Codigo, jsonBytes);
        var bytesFirmados = FirmarApk(bytesSinFirmar, dirRecursos);

        CacheApk[claveCache] = bytesFirmados;
        return bytesFirmados;
    }

    private static byte[] ConstruirApkPersonalizado(string rutaPlantilla, string codigo, byte[] institucionJson)
    {
        using var salida = new MemoryStream();
        using (var zipEntrada = ZipFile.OpenRead(rutaPlantilla))
        using (var zipSalida = new ZipArchive(salida, ZipArchiveMode.Create, leaveOpen: true))
        {
            foreach (var entrada in zipEntrada.Entries)
            {
                if (entrada.FullName.StartsWith("META-INF/", StringComparison.OrdinalIgnoreCase) ||
                    entrada.FullName.Equals("assets/webapp/institucion.json", StringComparison.OrdinalIgnoreCase))
                {
                    continue;
                }

                var sinComprimir = entrada.FullName.Equals("resources.arsc", StringComparison.OrdinalIgnoreCase) ||
                                   entrada.FullName.EndsWith(".png", StringComparison.OrdinalIgnoreCase);

                var nueva = zipSalida.CreateEntry(
                    entrada.FullName,
                    sinComprimir ? CompressionLevel.NoCompression : CompressionLevel.Optimal);

                using var origen = entrada.Open();
                using var destino = nueva.Open();

                if (entrada.FullName.Equals("AndroidManifest.xml", StringComparison.OrdinalIgnoreCase))
                {
                    using var ms = new MemoryStream();
                    origen.CopyTo(ms);
                    var parcheado = ParchearManifest(ms.ToArray(), codigo);
                    destino.Write(parcheado, 0, parcheado.Length);
                }
                else
                {
                    origen.CopyTo(destino);
                }
            }

            var entradaConfig = zipSalida.CreateEntry("assets/webapp/institucion.json", CompressionLevel.Optimal);
            using (var s = entradaConfig.Open())
            {
                s.Write(institucionJson, 0, institucionJson.Length);
            }
        }

        return salida.ToArray();
    }

    private static byte[] ParchearManifest(byte[] manifest, string codigo)
    {
        var resultado = (byte[])manifest.Clone();
        ReemplazarBytes(
            resultado,
            Encoding.Unicode.GetBytes(MarcadorPaquete),
            Encoding.Unicode.GetBytes(SegmentoPaquete(codigo)));
        ReemplazarBytes(
            resultado,
            Encoding.Unicode.GetBytes(MarcadorEtiqueta),
            Encoding.Unicode.GetBytes(EtiquetaManifest(codigo)));
        return resultado;
    }

    private static void ReemplazarBytes(byte[] buffer, byte[] buscar, byte[] reemplazo)
    {
        if (buscar.Length != reemplazo.Length)
            throw new ArgumentException("El reemplazo binario debe tener la misma longitud.");

        for (var i = 0; i <= buffer.Length - buscar.Length; i++)
        {
            var coincide = true;
            for (var j = 0; j < buscar.Length; j++)
            {
                if (buffer[i + j] != buscar[j])
                {
                    coincide = false;
                    break;
                }
            }

            if (coincide)
            {
                Buffer.BlockCopy(reemplazo, 0, buffer, i, reemplazo.Length);
                i += buscar.Length - 1;
            }
        }
    }

    private static byte[] FirmarApk(byte[] apkSinFirmar, string dirRecursos)
    {
        var rutaSigner = Path.Combine(dirRecursos, "apksigner.jar");
        var rutaKeystore = Path.Combine(dirRecursos, "vibecheck.keystore");
        var rutaZipalign = Path.Combine(dirRecursos, "zipalign");
        var rutaLib64 = Path.Combine(dirRecursos, "lib64");

        if (!File.Exists(rutaSigner) || !File.Exists(rutaKeystore))
            return apkSinFirmar;

        var tempDir = Path.Combine(Path.GetTempPath(), "vc-apk-" + Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(tempDir);
        try
        {
            var entrada = Path.Combine(tempDir, "unsigned.apk");
            var alineado = Path.Combine(tempDir, "aligned.apk");
            var firmado = Path.Combine(tempDir, "signed.apk");
            File.WriteAllBytes(entrada, apkSinFirmar);

            var origenFirma = entrada;
            if (File.Exists(rutaZipalign) && EjecutarProceso(rutaZipalign, ["-f", "-p", "4", entrada, alineado], rutaLib64))
                origenFirma = alineado;

            var ok = EjecutarProceso("java", [
                "-jar", rutaSigner,
                "sign",
                "--ks", rutaKeystore,
                "--ks-pass", "pass:vibecheck123",
                "--key-pass", "pass:vibecheck123",
                "--min-sdk-version", "21",
                "--v1-signing-enabled", "true",
                "--v2-signing-enabled", "true",
                "--v3-signing-enabled", "true",
                "--out", firmado,
                origenFirma
            ], rutaLib64);

            return ok && File.Exists(firmado) ? File.ReadAllBytes(firmado) : File.ReadAllBytes(origenFirma);
        }
        finally
        {
            try { Directory.Delete(tempDir, recursive: true); } catch { /* ignorar limpieza temporal */ }
        }
    }

    private static bool EjecutarProceso(string comando, string[] argumentos, string? ldLibraryPath = null)
    {
        try
        {
            var psi = new ProcessStartInfo(comando)
            {
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                UseShellExecute = false,
                CreateNoWindow = true,
            };
            if (!string.IsNullOrEmpty(ldLibraryPath) && Directory.Exists(ldLibraryPath))
            {
                var actual = Environment.GetEnvironmentVariable("LD_LIBRARY_PATH");
                psi.Environment["LD_LIBRARY_PATH"] = string.IsNullOrEmpty(actual) ? ldLibraryPath : $"{ldLibraryPath}:{actual}";
            }
            foreach (var arg in argumentos) psi.ArgumentList.Add(arg);
            using var p = Process.Start(psi);
            if (p is null) return false;
            p.WaitForExit(15_000);
            return p.ExitCode == 0;
        }
        catch
        {
            return false;
        }
    }

    private static string ResolverDirectorioRecursos()
    {
        string[] candidatos =
        [
            Path.Combine(AppContext.BaseDirectory, "Recursos"),
            Path.Combine(Directory.GetCurrentDirectory(), "Recursos"),
            Path.Combine(Directory.GetCurrentDirectory(), "src", "VibeCheck.Api", "Recursos"),
        ];
        return candidatos.FirstOrDefault(Directory.Exists) ?? candidatos[0];
    }

    private static bool EsLoopback(string host) =>
        host.Equals("localhost", StringComparison.OrdinalIgnoreCase) ||
        host.Equals("127.0.0.1", StringComparison.OrdinalIgnoreCase) ||
        host.Equals("::1", StringComparison.OrdinalIgnoreCase) ||
        host.Equals("[::1]", StringComparison.OrdinalIgnoreCase);

    private static string? DetectarIpLan()
    {
        try
        {
            foreach (var ni in NetworkInterface.GetAllNetworkInterfaces())
            {
                if (ni.OperationalStatus != OperationalStatus.Up ||
                    ni.NetworkInterfaceType == NetworkInterfaceType.Loopback)
                    continue;

                var nombre = ni.Name.ToLowerInvariant();
                if (nombre.StartsWith("docker") || nombre.StartsWith("br-") || nombre.StartsWith("veth") || nombre.StartsWith("virbr"))
                    continue;

                foreach (var ua in ni.GetIPProperties().UnicastAddresses)
                {
                    if (ua.Address.AddressFamily == AddressFamily.InterNetwork && !IPAddress.IsLoopback(ua.Address))
                        return ua.Address.ToString();
                }
            }
        }
        catch
        {
            // Ignorar si el entorno restringe enumerar interfaces de red.
        }
        return null;
    }
}
