using System.Globalization;
using System.Text.RegularExpressions;

namespace Cinelog.Api.Infrastructure;

/// <summary>
/// İstifadəçiyə gedən xəta mesajlarını sorğunun dilinə (az / en / ru) çevirir.
/// Mənbə dil Azərbaycan dilidir: domen, servis və validatorlar mesajı az yazır, burada — API sərhədində —
/// cədvəl üzrə en/ru variantı seçilir. Rəqəmli mesajlar şablonla ("{0}") tanınır.
/// Cədvəldə olmayan mesaj olduğu kimi (az) qalır — yeni mesaj əlavə edəndə tərcüməsini də bura yaz.
/// </summary>
public static class MessageLocalizer
{
    // az şablon → (en, ru)
    private static readonly (string Az, string En, string Ru)[] Table =
    [
        // Ümumi başlıqlar (ProblemDetails.Title)
        ("Məlumatlar düzgün deyil.", "Invalid data.", "Неверные данные."),
        ("Tapılmadı.", "Not found.", "Не найдено."),
        ("Konflikt.", "Conflict.", "Конфликт."),
        ("İcazə yoxdur.", "Not allowed.", "Нет доступа."),
        ("Film xidməti hazırda əlçatan deyil.", "The film service is currently unavailable.", "Сервис фильмов сейчас недоступен."),
        ("Serverdə xəta baş verdi.", "A server error occurred.", "На сервере произошла ошибка."),
        ("Daxil olmaq lazımdır.", "You need to sign in.", "Нужно войти в аккаунт."),

        // Auth
        ("Hesabınız bloklanıb.", "Your account has been suspended.", "Ваш аккаунт заблокирован."),

        // Admin
        ("Şikayət tapılmadı.", "Report not found.", "Жалоба не найдена."),
        ("Ban səbəbi yazılmalıdır.", "A ban reason is required.", "Нужно указать причину блокировки."),
        ("Ban səbəbi {0} simvoldan uzun ola bilməz.", "Ban reason cannot be longer than {0} characters.", "Причина блокировки не может быть длиннее {0} символов."),
        ("Banın bitmə vaxtı gələcəkdə olmalıdır.", "The ban end must be in the future.", "Окончание блокировки должно быть в будущем."),
        ("Ban müddəti 1, 7, 30 gün və ya daimi ola bilər.", "A ban can last 1, 7 or 30 days, or be permanent.", "Блокировка может быть на 1, 7, 30 дней или навсегда."),
        ("Özünü banlamaq olmaz.", "You cannot ban yourself.", "Нельзя заблокировать себя."),
        ("Admini banlamaq olmaz.", "You cannot ban an admin.", "Нельзя заблокировать администратора."),
        ("Email/istifadəçi adı və ya parol səhvdir.", "Wrong email/username or password.", "Неверный email/имя пользователя или пароль."),
        ("Sessiya etibarsızdır. Yenidən daxil olun.", "Session is invalid. Please sign in again.", "Сессия недействительна. Войдите снова."),
        ("Bu istifadəçi adı artıq tutulub.", "This username is already taken.", "Это имя пользователя уже занято."),
        ("Bu email ilə artıq qeydiyyat var.", "An account with this email already exists.", "Аккаунт с этим email уже существует."),
        ("İstifadəçi adı boş ola bilməz.", "Username can't be empty.", "Имя пользователя не может быть пустым."),
        ("İstifadəçi adı 3–{0} simvol olmalıdır.", "Username must be 3–{0} characters.", "Имя пользователя должно быть от 3 до {0} символов."),
        ("İstifadəçi adında yalnız latın hərfləri, rəqəmlər, '_' və '.' ola bilər.", "Username may only contain Latin letters, digits, '_' and '.'.", "Имя пользователя может содержать только латинские буквы, цифры, '_' и '.'."),
        ("Email boş ola bilməz.", "Email can't be empty.", "Email не может быть пустым."),
        ("Email düzgün formatda deyil.", "Email is not in a valid format.", "Неверный формат email."),
        ("Parol boş ola bilməz.", "Password can't be empty.", "Пароль не может быть пустым."),
        ("Parol ən azı 8 simvol olmalıdır.", "Password must be at least 8 characters.", "Пароль должен быть не короче 8 символов."),
        ("Parolda ən azı bir hərf olmalıdır.", "Password must contain at least one letter.", "В пароле должна быть хотя бы одна буква."),
        ("Parolda ən azı bir rəqəm olmalıdır.", "Password must contain at least one digit.", "В пароле должна быть хотя бы одна цифра."),
        ("Email və ya istifadəçi adı boş ola bilməz.", "Email or username can't be empty.", "Email или имя пользователя не может быть пустым."),
        ("Hazırkı parolu daxil et.", "Enter your current password.", "Введи текущий пароль."),
        ("Hazırkı parol səhvdir.", "Current password is wrong.", "Текущий пароль неверный."),
        ("Email hələ təsdiqlənməyib. Poçt qutundakı linkə klikləyin.", "Your email isn't confirmed yet. Click the link in your inbox.", "Email ещё не подтверждён. Перейди по ссылке из письма."),
        ("Link etibarsızdır və ya vaxtı keçib.", "The link is invalid or has expired.", "Ссылка недействительна или устарела."),
        ("Google ilə giriş hələ qurulmayıb.", "Sign-in with Google isn't set up yet.", "Вход через Google ещё не настроен."),
        ("Google ilə giriş alınmadı.", "Google sign-in failed.", "Не удалось войти через Google."),
        ("Google hesabının emaili təsdiqlənməyib.", "Your Google account's email isn't verified.", "Email Google-аккаунта не подтверждён."),

        // Tapılmadı
        ("İstifadəçi tapılmadı.", "User not found.", "Пользователь не найден."),
        ("Başlıq tapılmadı.", "Title not found.", "Название не найдено."),
        ("Film tapılmadı.", "Film not found.", "Фильм не найден."),
        ("Rəy tapılmadı.", "Review not found.", "Рецензия не найдена."),
        ("Siyahı tapılmadı.", "List not found.", "Список не найден."),
        ("Şərh tapılmadı.", "Comment not found.", "Комментарий не найден."),
        ("Söhbət tapılmadı.", "Conversation not found.", "Диалог не найден."),
        ("Mesaj tapılmadı.", "Message not found.", "Сообщение не найдено."),
        ("Qeyd tapılmadı.", "Log not found.", "Отметка не найдена."),

        // Söhbət
        ("Yenidən cəhd et.", "Try again.", "Попробуй ещё раз."),
        ("Bu istifadəçiyə yalnız qarşılıqlı izləmə ilə yazmaq olar.", "You can only message this user if you follow each other.", "Этому пользователю можно писать только при взаимной подписке."),
        ("Mesaj sorğusu üçün uyğunluq ən azı {0}% olmalıdır.", "A message request needs at least a {0}% match.", "Для запроса на переписку нужно совпадение не меньше {0}%."),
        ("Cavab gələnə qədər {0} mesaj göndərə bilərsən.", "You can send {0} messages until they reply.", "До ответа можно отправить сообщений: {0}."),
        ("Silinmiş mesajı redaktə etmək olmaz.", "A deleted message can't be edited.", "Удалённое сообщение нельзя редактировать."),
        ("Mesajı yalnız {0} dəqiqə ərzində redaktə etmək olar.", "A message can only be edited within {0} minutes.", "Сообщение можно редактировать только в течение {0} минут."),
        ("Özünə mesaj yazmaq olmaz.", "You can't message yourself.", "Нельзя написать самому себе."),
        ("Bu söhbətin iştirakçısı deyilsən.", "You're not part of this conversation.", "Ты не участник этого диалога."),
        ("Yalnız sənə gələn sorğunu silmək olar.", "You can only delete requests sent to you.", "Удалить можно только входящий запрос."),
        ("Yalnız öz mesajını dəyişmək olar.", "You can only edit your own messages.", "Изменять можно только свои сообщения."),
        ("Mesaj 1–{0} simvol olmalıdır.", "A message must be 1–{0} characters.", "Сообщение должно быть от 1 до {0} символов."),

        // Bəyənmə, izləmə, blok
        ("Öz rəyini bəyənə bilməzsən.", "You can't like your own review.", "Нельзя лайкнуть свою рецензию."),
        ("Öz siyahını bəyənə bilməzsən.", "You can't like your own list.", "Нельзя лайкнуть свой список."),
        ("Özünü izləmək olmaz.", "You can't follow yourself.", "Нельзя подписаться на себя."),
        ("Özünü bloklamaq olmaz.", "You can't block yourself.", "Нельзя заблокировать себя."),
        ("Özündən şikayət etmək olmaz.", "You can't report yourself.", "Нельзя пожаловаться на себя."),
        ("Özünə bildiriş göndərmək olmaz.", "You can't send a notification to yourself.", "Нельзя отправить уведомление самому себе."),

        // Siyahılar
        ("Siyahı başqa yerdə dəyişib. Yenidən yüklə.", "The list was changed elsewhere. Reload it.", "Список был изменён в другом месте. Перезагрузи его."),
        ("Siyahının adı boş ola bilməz.", "The list name can't be empty.", "Название списка не может быть пустым."),
        ("Film siyahısı göndərilməyib.", "No film list was sent.", "Список фильмов не передан."),
        ("Film siyahısı boşdur.", "The film list is empty.", "Список фильмов пуст."),
        ("Siyahıda ən çox {0} film ola bilər.", "A list can have at most {0} films.", "В списке может быть не больше {0} фильмов."),
        ("Eyni film siyahıda iki dəfə ola bilməz.", "The same film can't be in a list twice.", "Один фильм не может быть в списке дважды."),
        ("Ad {0} simvoldan uzun ola bilməz.", "The name can't be longer than {0} characters.", "Название не может быть длиннее {0} символов."),
        ("Açıqlama {0} simvoldan uzun ola bilməz.", "The description can't be longer than {0} characters.", "Описание не может быть длиннее {0} символов."),
        ("Qeyd {0} simvoldan uzun ola bilməz.", "The note can't be longer than {0} characters.", "Заметка не может быть длиннее {0} символов."),

        // Qeydlər və rəylər
        ("Başlıq seçilməyib.", "No title selected.", "Название не выбрано."),
        ("Rəy {0} simvoldan uzun ola bilməz.", "A review can't be longer than {0} characters.", "Рецензия не может быть длиннее {0} символов."),
        ("İzləmə tarixi gələcəkdə ola bilməz.", "The watch date can't be in the future.", "Дата просмотра не может быть в будущем."),
        ("Reytinq 0.5 ilə 5 arasında, 0.5 addımla olmalıdır.", "Rating must be between 0.5 and 5, in steps of 0.5.", "Оценка должна быть от 0.5 до 5 с шагом 0.5."),
        ("Şərh boş ola bilməz.", "A comment can't be empty.", "Комментарий не может быть пустым."),
        ("Şərh {0} simvoldan uzun ola bilməz.", "A comment can't be longer than {0} characters.", "Комментарий не может быть длиннее {0} символов."),

        // Axtarış və süzgəclər
        ("Axtarış {0}–{1} simvol olmalıdır.", "Search must be {0}–{1} characters.", "Поисковый запрос должен быть от {0} до {1} символов."),
        ("Səhifə 1–{0} arasında olmalıdır.", "Page must be between 1 and {0}.", "Страница должна быть от 1 до {0}."),
        ("Janr səhvdir.", "Invalid genre.", "Неверный жанр."),
        ("İl səhvdir.", "Invalid year.", "Неверный год."),
        ("Növ səhvdir.", "Invalid type.", "Неверный тип."),
        ("Onillik 10-a bölünən il olmalıdır (məs. 1990).", "A decade must be a year divisible by 10 (e.g. 1990).", "Десятилетие должно быть годом, кратным 10 (например, 1990)."),
        ("İl və onillik eyni anda seçilə bilməz.", "Year and decade can't be selected at the same time.", "Нельзя выбрать год и десятилетие одновременно."),
        ("Minimum reytinq 0–10 arasında olmalıdır.", "Minimum rating must be between 0 and 10.", "Минимальный рейтинг должен быть от 0 до 10."),
        ("Reytinq mənbəyi səhvdir.", "Invalid rating source.", "Неверный источник рейтинга."),
        ("Minimum reytinq lazımdır.", "A minimum rating is required.", "Нужен минимальный рейтинг."),
        ("Reytinq mənbəyi lazımdır.", "A rating source is required.", "Нужен источник рейтинга."),
        ("IMDb reytinqi 1–10 arası olmalıdır.", "IMDb rating must be between 1 and 10.", "Рейтинг IMDb должен быть от 1 до 10."),
        ("Cinelog reytinqi 0.5–5 arası, yarım ulduz addımla olmalıdır.", "Cinelog rating must be between 0.5 and 5, in half-star steps.", "Рейтинг Cinelog должен быть от 0.5 до 5 с шагом в ползвезды."),

        // Profil
        ("Şəkil 1 MB-dan böyük ola bilməz.", "The picture can't be larger than 1 MB.", "Фото не может быть больше 1 МБ."),
        ("Yalnız JPG, PNG və ya WebP şəkil yükləmək olar.", "Only JPG, PNG or WebP pictures can be uploaded.", "Можно загружать только JPG, PNG или WebP."),
        ("Banner üçün qeyd etdiyin və kadrı olan filmi seç.", "For the banner, pick a film you've logged that has a still.", "Для баннера выбери отмеченный фильм, у которого есть кадр."),
        ("Ən çox {0} sevimli film seçmək olar.", "You can pick at most {0} favorite films.", "Можно выбрать не больше {0} любимых фильмов."),
        ("Eyni film iki dəfə seçilə bilməz.", "The same film can't be picked twice.", "Один фильм нельзя выбрать дважды."),
        ("Sevimli film mövqeyi 1–{0} olmalıdır.", "Favorite position must be 1–{0}.", "Позиция любимого фильма должна быть от 1 до {0}."),
        ("Belə cins seçimi yoxdur.", "No such gender option.", "Такого варианта пола нет."),
        ("Bio {0} simvoldan uzun ola bilməz.", "Bio can't be longer than {0} characters.", "Раздел «О себе» не может быть длиннее {0} символов."),
        ("Link düzgün deyil (məs. instagram.com/ad).", "Invalid link (e.g. instagram.com/name).", "Неверная ссылка (например, instagram.com/name)."),
        ("Belə profil rəngi yoxdur.", "No such profile color.", "Такого цвета профиля нет."),
    ];

    private static readonly Dictionary<string, (string En, string Ru)> Exact =
        Table.Where(t => !t.Az.Contains('{')).ToDictionary(t => t.Az, t => (t.En, t.Ru));

    private static readonly (Regex Pattern, string En, string Ru)[] Templates =
        Table.Where(t => t.Az.Contains('{'))
            .Select(t => (new Regex("^" + Regex.Replace(Regex.Escape(t.Az), @"\\\{\d+}", "(.+?)") + "$"), t.En, t.Ru))
            .ToArray();

    /// <summary>Mesajı hazırkı UI dilinə çevirir (az və ya cədvəldə yoxdursa — olduğu kimi).</summary>
    public static string? Localize(string? message) => Localize(message, CultureInfo.CurrentUICulture);

    public static string? Localize(string? message, CultureInfo culture)
    {
        if (string.IsNullOrEmpty(message)) return message;
        var lang = culture.TwoLetterISOLanguageName;
        if (lang is not ("en" or "ru")) return message;

        if (Exact.TryGetValue(message, out var exact)) return lang == "en" ? exact.En : exact.Ru;

        foreach (var (pattern, en, ru) in Templates)
        {
            var match = pattern.Match(message);
            if (!match.Success) continue;
            var args = match.Groups.Values.Skip(1).Select(g => (object)g.Value).ToArray();
            return string.Format(CultureInfo.InvariantCulture, lang == "en" ? en : ru, args);
        }
        return message;
    }
}
