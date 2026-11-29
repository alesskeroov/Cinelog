namespace Cinelog.Domain.Common;

/// <summary>
/// Bütün əsas varlıqlar üçün baza klass: hər birinin unikal Id-si var.
/// </summary>
public abstract class Entity
{
    public Guid Id { get; protected set; } = Guid.CreateVersion7();
}
