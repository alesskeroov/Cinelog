using Cinelog.Domain.Common;

namespace Cinelog.Domain.Entities;

/// <summary>
/// İstifadəçinin film siyahısı ("Ən yaxşı 10 sci-fi"). Filmlər sıralıdır, hər birinə qeyd yazmaq olar.
/// Aqreqat kökü: elementlər yalnız bu class-ın metodları ilə dəyişir, ona görə qaydalar bir yerdədir.
/// </summary>
public sealed class UserList : Entity
{
    public const int NameMaxLength = 100;
    public const int DescriptionMaxLength = 1000;
    public const int NoteMaxLength = 500;
    public const int MaxItems = 250;

    private readonly List<UserListItem> _items = [];

    private UserList() { } // EF Core üçün

    public Guid OwnerId { get; private set; }
    public User Owner { get; private set; } = null!;
    public string Name { get; private set; } = null!;
    public string? Description { get; private set; }
    public bool IsPublic { get; private set; }
    /// <summary>Hər dəyişiklikdə artır. Redaktor köhnə versiya göndərsə, dəyişiklik qəbul olunmur (409).</summary>
    public int Version { get; private set; }
    public DateTime CreatedAt { get; private set; }
    public DateTime UpdatedAt { get; private set; }

    public IReadOnlyList<UserListItem> Items => _items;

    public static UserList Create(Guid ownerId, string name, string? description, bool isPublic, DateTime now,
        IReadOnlyList<(Guid TitleId, string? Note)>? items = null)
    {
        var list = new UserList { OwnerId = ownerId, CreatedAt = now };
        list.SetMeta(name, description, isPublic, now);
        if (items is not null) list.ReplaceItems(items, now);
        list.Version = 1;   // yeni siyahı həmişə 1-ci versiyadır
        return list;
    }

    public void Update(string name, string? description, bool isPublic, DateTime now)
    {
        SetMeta(name, description, isPublic, now);
        Touch(now);
    }

    /// <summary>Bütün filmləri verilən sıra ilə əvəz edir. Əvvəldən olan filmin əlavə olunma vaxtı saxlanılır.</summary>
    public void ReplaceItems(IReadOnlyList<(Guid TitleId, string? Note)> items, DateTime now)
    {
        if (items.Count > MaxItems)
            throw new DomainException($"Siyahıda ən çox {MaxItems} film ola bilər.");
        if (items.Select(i => i.TitleId).Distinct().Count() != items.Count)
            throw new DomainException("Eyni film siyahıda iki dəfə ola bilməz.");

        var notes = items.Select(i => UserListItem.NormalizeNote(i.Note)).ToList();   // əvvəlcə hamısını yoxla — xəta olsa siyahı yarımçıq qalmasın

        // Mövcud elementlər yerində yenilənir (silib eyni açarla yenidən yaratmaq EF-də izləmə konfliktinə səbəb olur)
        var existing = _items.ToDictionary(i => i.TitleId);
        _items.RemoveAll(i => !items.Any(x => x.TitleId == i.TitleId));
        for (var index = 0; index < items.Count; index++)
        {
            var (titleId, _) = items[index];
            if (existing.TryGetValue(titleId, out var item))
                item.Set(index + 1, notes[index]);
            else
                _items.Add(UserListItem.Create(Id, titleId, index + 1, notes[index], now));
        }
        Touch(now);
    }

    /// <summary>Filmi sona əlavə edir. Artıq varsa heç nə dəyişmir və false qaytarır.</summary>
    public bool AddItem(Guid titleId, DateTime now)
    {
        if (_items.Any(i => i.TitleId == titleId)) return false;
        if (_items.Count >= MaxItems)
            throw new DomainException($"Siyahıda ən çox {MaxItems} film ola bilər.");

        _items.Add(UserListItem.Create(Id, titleId, _items.Count + 1, null, now));
        Touch(now);
        return true;
    }

    /// <summary>Filmi çıxarır, sonrakıların mövqeyini bir vahid yuxarı çəkir. Yoxdursa false.</summary>
    public bool RemoveItem(Guid titleId, DateTime now)
    {
        var item = _items.FirstOrDefault(i => i.TitleId == titleId);
        if (item is null) return false;

        _items.Remove(item);
        foreach (var later in _items.Where(i => i.Position > item.Position))
            later.MoveTo(later.Position - 1);
        Touch(now);
        return true;
    }

    private void SetMeta(string name, string? description, bool isPublic, DateTime now)
    {
        name = name?.Trim() ?? "";
        if (name.Length == 0) throw new DomainException("Siyahının adı boş ola bilməz.");
        if (name.Length > NameMaxLength) throw new DomainException($"Ad {NameMaxLength} simvoldan uzun ola bilməz.");
        description = string.IsNullOrWhiteSpace(description) ? null : description.Trim();
        if (description?.Length > DescriptionMaxLength)
            throw new DomainException($"Açıqlama {DescriptionMaxLength} simvoldan uzun ola bilməz.");

        Name = name;
        Description = description;
        IsPublic = isPublic;
        UpdatedAt = now;
    }

    private void Touch(DateTime now)
    {
        Version++;
        UpdatedAt = now;
    }
}

/// <summary>Siyahıdakı bir film. Açar: (ListId, TitleId) — eyni film bir siyahıda bir dəfə.</summary>
public sealed class UserListItem
{
    private UserListItem() { } // EF Core üçün

    public Guid ListId { get; private set; }
    public Guid TitleId { get; private set; }
    public Title Title { get; private set; } = null!;
    /// <summary>1-dən başlayan sıra nömrəsi.</summary>
    public int Position { get; private set; }
    public string? Note { get; private set; }
    public DateTime AddedAt { get; private set; }

    internal static UserListItem Create(Guid listId, Guid titleId, int position, string? note, DateTime addedAt) =>
        new() { ListId = listId, TitleId = titleId, Position = position, Note = NormalizeNote(note), AddedAt = addedAt };

    internal static string? NormalizeNote(string? note)
    {
        note = string.IsNullOrWhiteSpace(note) ? null : note.Trim();
        if (note?.Length > UserList.NoteMaxLength)
            throw new DomainException($"Qeyd {UserList.NoteMaxLength} simvoldan uzun ola bilməz.");
        return note;
    }

    internal void Set(int position, string? note) => (Position, Note) = (position, note);

    internal void MoveTo(int position) => Position = position;
}
