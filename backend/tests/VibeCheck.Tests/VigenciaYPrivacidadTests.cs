using VibeCheck.Api.Domain;
using VibeCheck.Api.Logic;

namespace VibeCheck.Tests;

public class VigenciaTests
{
    private static readonly DateOnly Hoy = new(2026, 10, 21);

    [Theory]
    [InlineData(0, EstadoVigencia.Vigente)]
    [InlineData(30, EstadoVigencia.Vigente)]
    [InlineData(31, EstadoVigencia.PorVencer)]
    [InlineData(90, EstadoVigencia.PorVencer)]
    [InlineData(91, EstadoVigencia.Vencido)]
    [InlineData(400, EstadoVigencia.Vencido)]
    [InlineData(-1, EstadoVigencia.SinVerificar)] // fecha futura = dato inconsistente
    public void SemaforoPorDias(int diasAtras, EstadoVigencia esperado) =>
        Assert.Equal(esperado, Vigencia.Calcular(Hoy.AddDays(-diasAtras), Hoy));

    [Fact]
    public void SinFecha_SinVerificar() =>
        Assert.Equal(EstadoVigencia.SinVerificar, Vigencia.Calcular(null, Hoy));

    [Theory]
    [InlineData(EstadoVigencia.Vigente, true)]
    [InlineData(EstadoVigencia.PorVencer, true)]
    [InlineData(EstadoVigencia.Vencido, false)]
    [InlineData(EstadoVigencia.SinVerificar, false)]
    public void SoloSeMuestraContactoVerificado(EstadoVigencia estado, bool mostrar) =>
        Assert.Equal(mostrar, Vigencia.MostrarContacto(estado));
}

public class PrivacidadTests
{
    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("No contestan después de las 10 pm")]
    [InlineData("El horario publicado es distinto")]
    public void ComentariosPermitidos(string? c) => Assert.Null(Privacidad.Validar(c));

    [Theory]
    [InlineData("escríbanme a laura@correo.com")]
    [InlineData("mi número es 316 390 7010")]
    [InlineData("cédula 1.121.234.567")]
    [InlineData("llamen al 3001234567")]
    public void ComentariosConDatosPersonales_Rechazados(string c) =>
        Assert.NotNull(Privacidad.Validar(c));

    [Fact]
    public void ComentarioMuyLargo_Rechazado() =>
        Assert.NotNull(Privacidad.Validar(new string('a', Privacidad.MaxComentario + 1)));
}
