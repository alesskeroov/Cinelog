using Cinelog.Application.Features.Conversations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Cinelog.Api.Controllers;

[ApiController]
[Route("api/conversations")]
[Authorize]
public sealed class ConversationsController(ConversationService conversations) : ControllerBase
{
    /// <summary>box=inbox (aktiv + mənim sorğularım) və ya box=requests (mənə gələn sorğular).</summary>
    [HttpGet]
    public Task<IReadOnlyList<ConversationDto>> List([FromQuery] string box = "inbox", CancellationToken ct = default) =>
        conversations.ListAsync(box, ct);

    /// <summary>Söhbət başlat (və ya mövcud söhbətə yaz) + ilk mesaj.</summary>
    [HttpPost]
    [EnableRateLimiting(RateLimitPolicies.Messages)]
    [ProducesResponseType<ConversationDto>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Start(StartConversationRequest request, CancellationToken ct) =>
        StatusCode(StatusCodes.Status201Created, await conversations.StartAsync(request, ct));

    [HttpGet("{id:guid}")]
    [ProducesResponseType<ConversationDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public Task<ConversationDto> Get(Guid id, CancellationToken ct) => conversations.GetAsync(id, ct);

    /// <summary>Son 50 mesaj (köhnədən yeniyə); before + beforeId (ən köhnə yüklənmiş mesaj) ilə daha köhnələr.</summary>
    [HttpGet("{id:guid}/messages")]
    [ProducesResponseType<IReadOnlyList<MessageDto>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public Task<IReadOnlyList<MessageDto>> Messages(
        Guid id, [FromQuery] DateTime? before, [FromQuery] Guid? beforeId, CancellationToken ct) =>
        conversations.GetMessagesAsync(id, before, beforeId, ct);

    /// <summary>Öz mesajını redaktə et (göndərildikdən sonra 15 dəqiqə ərzində).</summary>
    [HttpPatch("{id:guid}/messages/{messageId:guid}")]
    [EnableRateLimiting(RateLimitPolicies.Messages)]
    [ProducesResponseType<MessageDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public Task<MessageDto> Edit(Guid id, Guid messageId, EditMessageRequest request, CancellationToken ct) =>
        conversations.EditAsync(id, messageId, request, ct);

    /// <summary>Öz mesajını hamı üçün sil ("Bu mesaj silindi").</summary>
    [HttpDelete("{id:guid}/messages/{messageId:guid}")]
    [EnableRateLimiting(RateLimitPolicies.Messages)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteMessage(Guid id, Guid messageId, CancellationToken ct)
    {
        await conversations.DeleteMessageAsync(id, messageId, ct);
        return NoContent();
    }

    /// <summary>Başlıq üçün uyğunluq faizi və ortaq filmlər.</summary>
    [HttpGet("{id:guid}/match")]
    [ProducesResponseType<ConversationMatchDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public Task<ConversationMatchDto> Match(Guid id, CancellationToken ct) => conversations.GetMatchAsync(id, ct);

    [HttpPost("{id:guid}/messages")]
    [EnableRateLimiting(RateLimitPolicies.Messages)]
    [ProducesResponseType<MessageDto>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Send(Guid id, SendMessageRequest request, CancellationToken ct) =>
        StatusCode(StatusCodes.Status201Created, await conversations.SendAsync(id, request, ct));

    [HttpPost("{id:guid}/read")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Read(Guid id, CancellationToken ct)
    {
        await conversations.MarkReadAsync(id, ct);
        return NoContent();
    }

    /// <summary>Mənə gələn sorğunu sil (göndərən xəbər tutmur).</summary>
    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Decline(Guid id, CancellationToken ct)
    {
        await conversations.DeclineAsync(id, ct);
        return NoContent();
    }
}
