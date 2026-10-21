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

    public static string? Validar(string? comentario)
    {
        if (string.IsNullOrWhiteSpace(comentario)) return null;
        if (comentario.Length > MaxComentario)
            return $"El comentario no puede superar {MaxComentario} caracteres.";
        if (Correo().IsMatch(comentario) || NumeroLargo().IsMatch(comentario))
            return "Por tu privacidad, no incluyas correos, teléfonos ni números de documento en el comentario.";
        return null;
    }
}
