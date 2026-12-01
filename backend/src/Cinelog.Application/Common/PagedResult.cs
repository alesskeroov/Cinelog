namespace Cinelog.Application.Common;

/// <summary>Səhifələnmiş siyahı. HasMore = növbəti səhifə var ("Daha çox" düyməsi üçün).</summary>
public sealed record PagedResult<T>(IReadOnlyList<T> Items, int Page, bool HasMore);
