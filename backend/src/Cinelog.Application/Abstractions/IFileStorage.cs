namespace Cinelog.Application.Abstractions;

/// <summary>
/// Yüklənən faylların saxlanması (hələlik serverin diski; deploy zamanı bulud storage ilə əvəz oluna bilər).
/// Qaytarılan dəyər brauzerin açacağı ünvandır (məs. "/uploads/avatars/abc.webp").
/// </summary>
public interface IFileStorage
{
    Task<string> SaveAsync(Stream content, string folder, string extension, CancellationToken ct);

    /// <summary>Bu storage-ə aid ünvandırsa faylı silir; başqa ünvanlara toxunmur.</summary>
    Task DeleteAsync(string? publicUrl, CancellationToken ct);
}
