using Cinelog.Application.Abstractions;
using Microsoft.Extensions.Options;

namespace Cinelog.Infrastructure.Storage;

public sealed class StorageOptions
{
    public const string SectionName = "Storage";

    /// <summary>Faylların qovluğu. Nisbi yol Api layihəsinin qovluğuna görədir (Program.cs-də tamamlanır).</summary>
    public string Root { get; set; } = "uploads";

    /// <summary>Brauzer üçün ünvan prefiksi (statik fayllar bu yolla verilir).</summary>
    public string PublicPath { get; set; } = "/uploads";
}

/// <summary>Faylları serverin diskində saxlayır. Ad təsadüfidir — istifadəçi ad/yol seçə bilmir.</summary>
internal sealed class LocalFileStorage(IOptions<StorageOptions> options) : IFileStorage
{
    private readonly StorageOptions _options = options.Value;

    public async Task<string> SaveAsync(Stream content, string folder, string extension, CancellationToken ct)
    {
        var directory = Path.Combine(_options.Root, folder);
        Directory.CreateDirectory(directory);
        var fileName = $"{Guid.NewGuid():N}.{extension}";

        await using (var file = File.Create(Path.Combine(directory, fileName)))
            await content.CopyToAsync(file, ct);

        return $"{_options.PublicPath}/{folder}/{fileName}";
    }

    public Task DeleteAsync(string? publicUrl, CancellationToken ct)
    {
        if (string.IsNullOrEmpty(publicUrl) || !publicUrl.StartsWith(_options.PublicPath + "/", StringComparison.Ordinal))
            return Task.CompletedTask;

        // Yalnız storage qovluğunun içindəki fayl (".." ilə qovluqdan çıxmaq mümkün olmasın)
        var relative = publicUrl[(_options.PublicPath.Length + 1)..];
        var root = Path.GetFullPath(_options.Root);
        var path = Path.GetFullPath(Path.Combine(root, relative));
        if (path.StartsWith(root + Path.DirectorySeparatorChar, StringComparison.Ordinal) && File.Exists(path))
            File.Delete(path);
        return Task.CompletedTask;
    }
}
