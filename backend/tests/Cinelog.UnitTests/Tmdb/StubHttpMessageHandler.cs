using System.Net;
using System.Text;

namespace Cinelog.UnitTests.Tmdb;

/// <summary>
/// Saxta "internet": HttpClient-in göndərdiyi sorğunu yadda saxlayır və əvvəlcədən verilmiş cavabı qaytarır.
/// Belə olanda TmdbClient real TMDB-yə getmədən yoxlanılır.
/// </summary>
internal sealed class StubHttpMessageHandler(Func<HttpRequestMessage, HttpResponseMessage> respond) : HttpMessageHandler
{
    public List<HttpRequestMessage> Requests { get; } = [];

    public static StubHttpMessageHandler Json(string json, HttpStatusCode status = HttpStatusCode.OK) =>
        new(_ => new HttpResponseMessage(status) { Content = new StringContent(json, Encoding.UTF8, "application/json") });

    protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
    {
        Requests.Add(request);
        return Task.FromResult(respond(request));
    }
}
