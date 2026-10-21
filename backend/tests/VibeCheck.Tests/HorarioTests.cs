using VibeCheck.Api.Logic;

namespace VibeCheck.Tests;

public class HorarioTests
{
    // 21 oct 2026 es miércoles.
    private static DateTime Mie(int h, int m = 0) => new(2026, 10, 21, h, m, 0);
    private static DateTime Sab(int h) => new(2026, 10, 24, h, 0, 0);
    private static DateTime Dom(int h) => new(2026, 10, 25, h, 0, 0);
    private static DateTime Lun(int h) => new(2026, 10, 26, h, 0, 0);

    [Fact]
    public void Linea24x7_SiempreAbierta()
    {
        Assert.True(Horario.EstaAbierto("24/7", Mie(3)));
        Assert.True(Horario.EstaAbierto("24/7", Dom(23)));
    }

    [Theory]
    [InlineData(10, 0, true)]
    [InlineData(8, 0, true)]     // inicio incluido
    [InlineData(16, 59, true)]
    [InlineData(17, 0, false)]   // fin excluido
    [InlineData(7, 59, false)]
    [InlineData(22, 0, false)]
    public void LunesAViernes_DiaHabil(int h, int m, bool esperado) =>
        Assert.Equal(esperado, Horario.EstaAbierto("L-V 08:00-17:00", Mie(h, m)));

    [Fact]
    public void LunesAViernes_CerradoFinDeSemana()
    {
        Assert.False(Horario.EstaAbierto("L-V 08:00-17:00", Sab(10)));
        Assert.False(Horario.EstaAbierto("L-V 08:00-17:00", Dom(10)));
    }

    [Fact]
    public void VariasFranjas_SabadoMedioDia()
    {
        const string h = "L-V 07:00-19:00; S 08:00-12:00";
        Assert.True(Horario.EstaAbierto(h, Sab(9)));
        Assert.False(Horario.EstaAbierto(h, Sab(13)));
        Assert.False(Horario.EstaAbierto(h, Dom(9)));
    }

    [Fact]
    public void FranjaQueCruzaMedianoche()
    {
        const string h = "V-D 18:00-02:00";
        Assert.True(Horario.EstaAbierto(h, Sab(1)));   // viene del viernes
        Assert.True(Horario.EstaAbierto(h, Lun(1)));   // viene del domingo
        Assert.False(Horario.EstaAbierto(h, Lun(3)));
        Assert.False(Horario.EstaAbierto(h, Mie(20))); // miércoles no atiende
    }

    [Fact]
    public void ListaDeDias()
    {
        Assert.True(Horario.EstaAbierto("L,X,V 09:00-12:00", Mie(10)));
        Assert.False(Horario.EstaAbierto("L,M,J 09:00-12:00", Mie(10)));
    }

    [Theory]
    [InlineData("")]
    [InlineData("Lunes 8-5")]
    [InlineData("L-V 8:00-17")]
    [InlineData("Z 08:00-12:00")]
    public void FormatoInvalido_Lanza(string h) =>
        Assert.Throws<FormatException>(() => Horario.Parsear(h));
}
