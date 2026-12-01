using Cinelog.Domain.Entities;

namespace Cinelog.Application.Abstractions;

public interface IPasswordHasher
{
    string Hash(User user, string password);

    /// <summary>Parol düzgündürsə true. needsRehash = alqoritm yenilənib, hash-i yeniləmək lazımdır.</summary>
    bool Verify(User user, string password, out bool needsRehash);
}
