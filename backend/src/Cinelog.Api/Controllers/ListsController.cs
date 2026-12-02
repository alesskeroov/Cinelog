using Cinelog.Application.Features.Lists;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Cinelog.Api.Controllers;

[ApiController]
[Route("api/lists")]
public sealed class ListsController(ListService lists) : ControllerBase
{
    /// <summary>Siyahı və filmləri sırası ilə. Gizli siyahını yalnız sahibi görür (başqasına 404).</summary>
    [HttpGet("{id:guid}")]
    [ProducesResponseType<ListDetailsDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public Task<ListDetailsDto> Get(Guid id, CancellationToken ct) => lists.GetAsync(id, ct);

    /// <summary>Yeni siyahı (filmlərlə birlikdə ola bilər).</summary>
    [HttpPost]
    [Authorize]
    [ProducesResponseType<ListDetailsDto>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Create(CreateListRequest request, CancellationToken ct)
    {
        var list = await lists.CreateAsync(request, ct);
        return StatusCode(StatusCodes.Status201Created, list);
    }

    /// <summary>Tam yeniləmə: ad, açıqlama, görünmə, filmlər, sıra və qeydlər. Köhnə Version → 409.</summary>
    [HttpPut("{id:guid}")]
    [Authorize]
    [ProducesResponseType<ListDetailsDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public Task<ListDetailsDto> Update(Guid id, UpdateListRequest request, CancellationToken ct) => lists.UpdateAsync(id, request, ct);

    /// <summary>Öz siyahını sil.</summary>
    [HttpDelete("{id:guid}")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        await lists.DeleteAsync(id, ct);
        return NoContent();
    }
}
