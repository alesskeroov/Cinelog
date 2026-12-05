using System.Globalization;

namespace Cinelog.Application.Common;

/// <summary>
/// Film məlumatının (TMDB) dili — sorğunun UI dilindən (Accept-Language) gəlir.
/// TMDB-də Azərbaycan dilində tərcümə demək olar yoxdur (ad orijinal dildə — məs. yaponca — qayıdır),
/// ona görə az və en üçün ingilis dili, ru üçün rus dili. Bazaya yazılan başlıqlar həmişə ingilis dilindədir.
/// </summary>
public static class ContentLanguage
{
    public const string Default = "en-US";

    /// <summary>TMDB "language" parametri: "ru-RU" və ya "en-US".</summary>
    public static string Tmdb => CultureInfo.CurrentUICulture.TwoLetterISOLanguageName == "ru" ? "ru-RU" : Default;

    /// <summary>Bazadakı (ingiliscə) məlumat bu dildə də doğrudurmu — əlavə tərcümə lazım deyil.</summary>
    public static bool IsDefault => Tmdb == Default;

    /// <summary>
    /// Bu blok daxilində TMDB ingiliscə soruşulur (bazaya yazmaq üçün). Dispose — əvvəlki dil qayıdır.
    /// CurrentUICulture AsyncLocal kimi axır, ona görə yalnız bu axına təsir edir.
    /// </summary>
    public static IDisposable UseDefault()
    {
        var previous = CultureInfo.CurrentUICulture;
        CultureInfo.CurrentUICulture = CultureInfo.GetCultureInfo("en");
        return new Restore(previous);
    }

    private sealed class Restore(CultureInfo previous) : IDisposable
    {
        public void Dispose() => CultureInfo.CurrentUICulture = previous;
    }
}
