using System.Globalization;

namespace Cinelog.Infrastructure.Email;

/// <summary>Auth məktublarının mətnləri (az / en / ru). {0} — istifadəçi adı.</summary>
internal sealed record AuthEmailTexts(
    string Lang,
    string Greeting,
    string Footer,
    string FallbackLabel,
    string WhenLabel,
    AuthEmailTexts.Mail Confirm,
    AuthEmailTexts.Mail Reset,
    AuthEmailTexts.WelcomeMail Welcome,
    AuthEmailTexts.Mail PasswordChanged)
{
    internal sealed record Mail(string Subject, string Preheader, string Heading, string Body, string Button, string Note);

    internal sealed record WelcomeMail(string Subject, string Preheader, string Heading, string Body, string[] Bullets, string Button, string Note);

    public static AuthEmailTexts For(CultureInfo culture) => culture.TwoLetterISOLanguageName switch
    {
        "en" => En,
        "ru" => Ru,
        _ => Az
    };

    private static readonly AuthEmailTexts Az = new(
        "az",
        "Salam, {0}!",
        "Bu məktub Cinelog hesabınla bağlı olduğu üçün göndərildi.",
        "Düymə işləmirsə, bu linki brauzerə köçür:",
        "Vaxt",
        new("Emailini təsdiqlə — Cinelog",
            "Bir addım qaldı: hesabını aktivləşdir.",
            "Emailini təsdiqlə",
            "Cinelog-a qoşulduğun üçün təşəkkürlər! Hesabını aktivləşdirmək üçün aşağıdakı düyməyə kliklə. Link 24 saat etibarlıdır.",
            "Emaili təsdiqlə",
            "Qeydiyyatdan sən keçməmisənsə, bu məktubu nəzərə alma."),
        new("Parolun bərpası — Cinelog",
            "Yeni parol qoymaq üçün link.",
            "Parolunu sıfırla",
            "Hesabının parolunu sıfırlamaq üçün sorğu aldıq. Yeni parol qoymaq üçün düyməyə kliklə. Link 1 saat etibarlıdır.",
            "Yeni parol qoy",
            "Bu sorğunu sən göndərməmisənsə, məktubu nəzərə alma — parolun dəyişməyəcək."),
        new("Cinelog-a xoş gəldin!",
            "Hesabın hazırdır — ilk filmini qiymətləndir.",
            "Xoş gəldin, {0}!",
            "Hesabın hazırdır. Cinelog-da baxdığın filmləri izləyə, fikrini bölüşə və zövqünə uyğun insanlarla tanış ola bilərsən:",
            [
                "Baxdığın filmləri qiymətləndir və gündəliyini tut",
                "Siyahılar və izləmə siyahısı yarat",
                "Film zövqü səninkinə oxşayan insanları tap"
            ],
            "Cinelog-u aç",
            "Xoş seyrlər! — Cinelog komandası"),
        new("Parolun dəyişdirildi — Cinelog",
            "Hesabının parolu yeniləndi.",
            "Parolun dəyişdirildi",
            "Cinelog hesabının parolu uğurla dəyişdirildi.",
            "Parolu bərpa et",
            "Bunu sən etməmisənsə, dərhal parolunu bərpa et ki, hesabın təhlükəsiz qalsın."));

    private static readonly AuthEmailTexts En = new(
        "en",
        "Hi, {0}!",
        "You're receiving this email because of your Cinelog account.",
        "If the button doesn't work, copy this link into your browser:",
        "When",
        new("Confirm your email — Cinelog",
            "One more step: activate your account.",
            "Confirm your email",
            "Thanks for joining Cinelog! Click the button below to activate your account. The link is valid for 24 hours.",
            "Confirm email",
            "If you didn't sign up, you can safely ignore this email."),
        new("Reset your password — Cinelog",
            "Your link to set a new password.",
            "Reset your password",
            "We received a request to reset your password. Click the button to set a new one. The link is valid for 1 hour.",
            "Set a new password",
            "If you didn't request this, ignore this email — your password won't change."),
        new("Welcome to Cinelog!",
            "Your account is ready — rate your first film.",
            "Welcome, {0}!",
            "Your account is ready. On Cinelog you can keep track of what you watch, share your thoughts and meet people with similar taste:",
            [
                "Rate the films you watch and keep a diary",
                "Build lists and a watchlist",
                "Find people whose taste matches yours"
            ],
            "Open Cinelog",
            "Happy watching! — The Cinelog team"),
        new("Your password was changed — Cinelog",
            "Your account password was updated.",
            "Your password was changed",
            "The password for your Cinelog account was changed successfully.",
            "Reset password",
            "If this wasn't you, reset your password right away to keep your account secure."));

    private static readonly AuthEmailTexts Ru = new(
        "ru",
        "Привет, {0}!",
        "Это письмо отправлено, потому что оно связано с твоим аккаунтом Cinelog.",
        "Если кнопка не работает, скопируй эту ссылку в браузер:",
        "Время",
        new("Подтверди email — Cinelog",
            "Остался один шаг: активируй аккаунт.",
            "Подтверди email",
            "Спасибо, что присоединился к Cinelog! Нажми кнопку ниже, чтобы активировать аккаунт. Ссылка действует 24 часа.",
            "Подтвердить email",
            "Если ты не регистрировался, просто проигнорируй это письмо."),
        new("Восстановление пароля — Cinelog",
            "Ссылка для нового пароля.",
            "Сброс пароля",
            "Мы получили запрос на сброс пароля. Нажми кнопку, чтобы задать новый. Ссылка действует 1 час.",
            "Задать новый пароль",
            "Если это был не ты, проигнорируй письмо — пароль не изменится."),
        new("Добро пожаловать в Cinelog!",
            "Аккаунт готов — оцени свой первый фильм.",
            "Добро пожаловать, {0}!",
            "Твой аккаунт готов. В Cinelog можно отмечать просмотренные фильмы, делиться мнением и находить людей со схожим вкусом:",
            [
                "Оценивай фильмы и веди дневник просмотров",
                "Создавай списки и список «Посмотреть»",
                "Находи людей с похожим вкусом"
            ],
            "Открыть Cinelog",
            "Приятного просмотра! — Команда Cinelog"),
        new("Пароль изменён — Cinelog",
            "Пароль от аккаунта обновлён.",
            "Пароль изменён",
            "Пароль от твоего аккаунта Cinelog успешно изменён.",
            "Сбросить пароль",
            "Если это был не ты, сразу сбрось пароль, чтобы защитить аккаунт."));
}
