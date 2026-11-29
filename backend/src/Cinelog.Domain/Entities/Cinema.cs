using Cinelog.Domain.Common;

namespace Cinelog.Domain.Entities;

public sealed class Cinema : Entity
{
    public const int NameMaxLength = 120;
    public const int AddressMaxLength = 300;

    private Cinema() { } // EF Core üçün

    public string Name { get; private set; } = null!;
    public string City { get; private set; } = null!;
    public string? Address { get; private set; }
    public string? WebsiteUrl { get; private set; }
    public bool IsActive { get; private set; } = true;

    public static Cinema Create(string name, string city, string? address, string? websiteUrl)
    {
        var cinema = new Cinema();
        cinema.Update(name, city, address, websiteUrl);
        return cinema;
    }

    public void Update(string name, string city, string? address, string? websiteUrl)
    {
        if (string.IsNullOrWhiteSpace(name)) throw new DomainException("Kinoteatrın adı boş ola bilməz.");
        if (string.IsNullOrWhiteSpace(city)) throw new DomainException("Şəhər boş ola bilməz.");

        Name = name.Trim();
        City = city.Trim();
        Address = address?.Trim();
        WebsiteUrl = websiteUrl?.Trim();
    }

    public void Deactivate() => IsActive = false;
}
