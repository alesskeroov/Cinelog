import { Ban, Check, ImageOff } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from '@/api/problem'
import type { ProfileDto } from '@/api/types'
import { useUpdateAppearance, useUserRatings } from '@/api/users'
import { ErrorState } from '@/components/ErrorState'
import { ProfileBanner } from '@/components/ProfileBanner'
import { Button } from '@/components/ui/button'
import { Avatar } from '@/components/Avatar'
import { ACCENTS, ACCENT_KEYS, NO_ACCENT, accentColor, showsAccent } from '@/lib/accent'
import { backdropSmallUrl } from '@/lib/tmdbImage'
import { cn } from '@/lib/utils'
import { Pagination } from '@/components/Pagination'
import { usePager } from '@/lib/usePager'

/**
 * Ayarlar → "Profil görünüşü": banner (qeyd etdiyin filmlərin kadrlarından) və profil rəngi.
 * Yuxarıda canlı önizləmə; "Yadda saxla" basılana qədər heç nə göndərilmir.
 */
export function ProfileLookSection({ profile }: { profile: ProfileDto }) {
  const { t } = useTranslation()
  const ratings = useUserRatings(profile.userName)
  const pager = usePager(ratings, profile.userName)
  const save = useUpdateAppearance(profile.userName)
  const [banner, setBanner] = useState<{ id: string; path: string } | null>(
    profile.look?.bannerTitleId && profile.look.bannerPath ? { id: profile.look.bannerTitleId, path: profile.look.bannerPath } : null)
  const [accent, setAccent] = useState<string | null>(profile.look?.accentColor ?? null)
  const [saved, setSaved] = useState(false)

  // Yalnız kadrı olan filmlər; eyni film təkrarlanmır (hər başlıq üçün son qeyd onsuz da birdir)
  const options = pager.items
    .map(r => r.title)
    .filter(title => title.backdropPath)
  const dirty = banner?.id !== (profile.look?.bannerTitleId ?? undefined) || accent !== (profile.look?.accentColor ?? null)

  const submit = () => {
    setSaved(false)
    save.mutate({ bannerTitleId: banner?.id ?? null, accentColor: accent }, { onSuccess: () => setSaved(true) })
  }

  return (
    <section aria-labelledby="settings-look" className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5">
      <div>
        <h2 id="settings-look" className="text-lg font-semibold">{t('settings.look.title')}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t('settings.look.hint')}</p>
      </div>

      <ProfileBanner bannerPath={banner?.path} accent={accent} className="h-28 rounded-xl" />

      <fieldset>
        <legend className="mb-2 text-sm font-medium">{t('settings.look.color')}</legend>
        <div role="radiogroup" aria-label={t('settings.look.color')} className="flex flex-wrap gap-2.5">
          <Swatch label={t('settings.look.defaultColor')} color="var(--brand)" selected={accent === null} onSelect={() => setAccent(null)} />
          {/* "teal" standart brand rəngi ilə demək olar eynidir — ayrıca göstərilmir */}
          {ACCENT_KEYS.filter(key => key !== 'teal').map(key => (
            <Swatch key={key} label={t(`settings.look.colors.${key}`)} color={ACCENTS[key]}
              selected={accent === key} onSelect={() => setAccent(key)} />
          ))}
          {/* Rəngsiz: avatarın ətrafında çərçivə olmur */}
          <Swatch label={t('settings.look.noColor')} color="transparent" none
            selected={accent === NO_ACCENT} onSelect={() => setAccent(NO_ACCENT)} />
        </div>
        {/* Seçilən rəngin avatar çərçivəsində necə görünəcəyi */}
        <div className="mt-3 flex items-center gap-3 text-sm text-muted-foreground">
          <span className="shrink-0 rounded-full p-0.5" style={{ background: showsAccent(accent) ? accentColor(accent) : 'transparent' }}>
            <Avatar name={profile.displayName} src={profile.avatarUrl} size="md" className="border-2 border-card" />
          </span>
          <span className="truncate">{profile.displayName}</span>
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-medium">{t('settings.look.banner')}</legend>
        {ratings.isSuccess && options.length === 0 && (
          <p className="text-sm text-muted-foreground">{t('settings.look.noFilms')}</p>
        )}
        <div className="grid max-h-80 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
          <button type="button" aria-pressed={banner === null} onClick={() => setBanner(null)}
            className={cn('flex aspect-video flex-col items-center justify-center gap-1 rounded-lg text-xs text-muted-foreground ring-1 ring-border transition',
              banner === null && 'ring-2 ring-brand')}>
            <ImageOff className="size-5" />{t('settings.look.noBanner')}
          </button>
          {options.map(title => (
            <button key={title.id} type="button" aria-pressed={banner?.id === title.id} title={title.name}
              onClick={() => setBanner({ id: title.id, path: title.backdropPath! })}
              className={cn('group relative aspect-video overflow-hidden rounded-lg ring-1 ring-border transition',
                banner?.id === title.id && 'ring-2 ring-brand')}>
              <img src={backdropSmallUrl(title.backdropPath)!} alt="" loading="lazy" className="size-full object-cover transition-transform group-hover:scale-105" />
              <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/80 to-transparent px-2 pt-4 pb-1 text-left text-[11px] text-white">
                {title.name}
              </span>
              {banner?.id === title.id && (
                <Check className="absolute top-1.5 right-1.5 size-5 rounded-full bg-brand p-0.5 text-brand-foreground" />
              )}
            </button>
          ))}
        </div>
        <Pagination page={pager.page} hasMore={pager.hasMore} disabled={pager.loading} onChange={pager.go} className="mt-3" />
      </fieldset>

      {save.isError && <ErrorState message={errorMessage(save.error, t)} />}
      <div className="flex items-center gap-3">
        <Button onClick={submit} disabled={!dirty || save.isPending} className="min-h-11 bg-brand text-brand-foreground hover:bg-brand/90">
          {t('settings.save')}
        </Button>
        {saved && !dirty && <span role="status" className="text-sm text-muted-foreground">{t('settings.saved')}</span>}
      </div>
    </section>
  )
}

function Swatch({ label, color, selected, onSelect, none = false }: {
  label: string; color: string; selected: boolean; onSelect: () => void; none?: boolean
}) {
  return (
    <button type="button" role="radio" aria-checked={selected} aria-label={label} title={label} onClick={onSelect}
      className={cn('flex size-9 items-center justify-center rounded-full ring-offset-2 ring-offset-card transition',
        none && 'border-2 border-dashed border-muted-foreground/60 text-muted-foreground',
        selected ? 'ring-2 ring-foreground' : 'hover:scale-110')}
      style={{ background: color }}>
      {selected
        ? <Check className={cn('size-4 drop-shadow', none ? 'text-foreground' : 'text-white')} />
        : none && <Ban className="size-4" />}
    </button>
  )
}
