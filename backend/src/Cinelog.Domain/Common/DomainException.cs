namespace Cinelog.Domain.Common;

/// <summary>
/// Domain qaydası pozulanda atılır (məs. reytinq 0.5–5 aralığından kənardır).
/// API qatında 400 Bad Request-ə çevriləcək.
/// </summary>
public sealed class DomainException(string message) : Exception(message);
