using System.Text.RegularExpressions;

namespace VibeCheck.Api.Logic;

/// <summary>
/// Salvaguarda "cero datos personales": los textos libres (comentarios de reporte)
/// no pueden contener correos, teléfonos ni números de documento.
/// </summary>
public static partial class Privacidad
{
    public const int MaxComentario = 200;

    [GeneratedRegex(@"[^\s@]+@[^\s@]+\.[^\s@]+")]
    private static partial Regex Correo();

    // 7 o más dígitos seguidos (permitiendo espacios, puntos o guiones): teléfonos y documentos.
    [GeneratedRegex(@"\d(?:[\s.\-]?\d){6,}")]
    private static partial Regex NumeroLargo();

    public static string? Validar(string? comentario, int maximo = MaxComentario)
    {
        if (string.IsNullOrWhiteSpace(comentario)) return null;
        if (comentario.Length > maximo)
            return $"El texto no puede superar {maximo} caracteres.";
        if (ContieneDatosPersonales(comentario))
            return "Por tu privacidad, no incluyas correos, teléfonos ni números de documento.";
        return null;
    }

    public static bool ContieneDatosPersonales(string texto) =>
        Correo().IsMatch(texto) || NumeroLargo().IsMatch(texto);
}
