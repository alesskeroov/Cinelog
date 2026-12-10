import { ChevronDown, ImageUp, LogOut, Plus, Trash2, X } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { useNavigate, useSearchParams } from 'react-router'
import { errorMessage, fieldErrors } from '@/api/problem'
import type { ProfileDto, TitleRefDto } from '@/api/types'
import {
  useBlocks, useChangePassword, useProfile, useRemoveAvatar, useSetFavorites, useUnblock, useUpdateProfile, useUpdateSettings, useUploadAvatar,
} from '@/api/users'
import { useAuth } from '@/auth/useAuth'
import { useTouchReorder } from '@/hooks/useTouchReorder'
import { Avatar } from '@/components/Avatar'
import { ErrorState } from '@/components/ErrorState'
import { FavoritesDialog } from '@/components/FavoritesDialog'
import { FormField } from '@/components/FormField'
import { PasswordField } from '@/components/PasswordField'
import { toast } from '@/components/Toaster'
import { Poster } from '@/components/Poster'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toSquareImage } from '@/lib/image'
import { SelectMenu } from '@/components/ui/select-menu'
import { cn } from '@/lib/utils'
import { EmailSection } from './settings/EmailSection'
import { ProfileLookSection } from './settings/ProfileLookSection'
import { LanguageSection } from './settings/LanguageSection'
import { ThemeSection } from './settings/ThemeSection'

const BIO_MAX = 300
const TABS = ['profile', 'avatar', 'look', 'privacy', 'password', 'blocks'] as const
type Tab = (typeof TABS)[number]
const GENDERS = ['Male', 'Female', 'Other'] as const
type Gender = (typeof GENDERS)[number]

/** Doldurulmuş, çərçivəsiz sahələr (ayarlar formasının görünüşü). */
const FIELD = 'h-11 border-transparent bg-muted dark:bg-white/8 read-only:text-muted-foreground'

/**
 * Ayarlar: yuxarıda tablar (URL-də ?tab=...), "Profil" tabında iki sütun —
 * solda forma, sağda sevimli filmlər.
 */
export function SettingsPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const profile = useProfile(user!.userName)
  const [params, setParams] = useSearchParams()
  const tab: Tab = TABS.find(x => x === params.get('tab')) ?? 'profile'
  const select = (next: Tab) => setParams(next === 'profile' ? {} : { tab: next }, { replace: true })

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <h1 className="text-3xl font-light tracking-tight sm:text-4xl">{t('settings.title')}</h1>

      <div className="flex items-end gap-4 border-b border-border">
        <div role="tablist" aria-label={t('settings.sections')} className="-mb-px flex min-w-0 flex-1 gap-5 overflow-x-auto [scrollbar-width:none]">
          {TABS.map(key => (
            <button key={key} type="button" role="tab" id={`settings-tab-${key}`} aria-selected={tab === key}
              aria-controls="settings-panel" onClick={() => select(key)}
              className={cn('shrink-0 border-b-2 pb-2 text-sm font-semibold tracking-widest whitespace-nowrap uppercase transition-colors',
                tab === key ? 'border-foreground text-foreground' : 'border-transparent text-brand hover:text-foreground')}>
              {t(`settings.tabs.${key}`)}
            </button>
          ))}
        </div>
        <SignOutButton />
      </div>

      <div role="tabpanel" id="settings-panel" aria-labelledby={`settings-tab-${tab}`}>
        {profile.isError && <ErrorState message={errorMessage(profile.error, t)} />}
        {profile.data && tab === 'profile' && <ProfileTab key={profile.data.userName} profile={profile.data} />}
        {profile.data && tab === 'avatar' && <AvatarSection profile={profile.data} />}
        {profile.data && tab === 'look' && (
          <div className="flex max-w-2xl flex-col gap-6">
            <ThemeSection />
            <LanguageSection />
            <ProfileLookSection key={profile.data.look?.bannerTitleId ?? 'none'} profile={profile.data} />
          </div>
        )}
        {profile.data && tab === 'privacy' && <PrivacySection profile={profile.data} />}
        {tab === 'password' && <PasswordForm />}
        {tab === 'blocks' && <BlockedSection />}
      </div>
    </div>
  )
}

function Section({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  const id = `settings-${title.replace(/\s+/g, '-').toLowerCase()}`
  return (
    <section aria-labelledby={id} className={cn('flex max-w-xl flex-col gap-4', className)}>
      <h2 id={id} className="text-2xl font-light">{title}</h2>
      {children}
    </section>
  )
}

function ProfileTab({ profile }: { profile: ProfileDto }) {
  return (
    <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
      <ProfileForm profile={profile} />
      <FavoritesPicker profile={profile} />
    </div>
  )
}

function ProfileForm({ profile }: { profile: ProfileDto }) {
  const { t } = useTranslation()
  const update = useUpdateProfile()
  const { refreshUser } = useAuth()
  const [userName, setUserName] = useState(profile.userName)
  const [gender, setGender] = useState<Gender | ''>(profile.gender ?? '')
  const [bio, setBio] = useState(profile.bio ?? '')
  const [link, setLink] = useState(profile.link ?? '')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const name = userName.trim()
    update.mutate({ userName: name, bio: bio.trim() || null, link: link.trim() || null, gender: gender || null }, {
      // Ad dəyişibsə: menyudakı istifadəçi və profil linkləri yeni adla yenilənsin
      onSuccess: () => {
        toast(t('settings.saved'))
        if (name !== profile.userName) return refreshUser()
      },
    })
  }

  return (
    <Section title={t('settings.profile')} className="max-w-none">
      <form onSubmit={submit} className="flex flex-col gap-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <FormField id="userName" label={t('settings.userName')} value={userName} minLength={3} maxLength={30}
              pattern="[A-Za-z0-9_.]+" required autoComplete="username"
              onChange={e => setUserName(e.target.value)} className={FIELD} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="gender">{t('settings.gender')}</Label>
            <SelectMenu id="gender" value={gender} onChange={v => setGender(v as Gender | '')}
              aria-describedby="gender-hint"
              triggerClassName={cn(FIELD, 'flex w-full cursor-pointer items-center rounded-lg border px-2.5 text-left text-base focus-visible:border-ring md:text-sm')}
              trigger={selected => <>
                <span className="flex-1 truncate">{selected}</span>
                <ChevronDown className="size-4 text-muted-foreground transition-transform group-data-[state=open]/select:rotate-180" aria-hidden />
              </>}>
              <option value="">{t('settings.genders.none')}</option>
              {GENDERS.map(g => <option key={g} value={g}>{t(`settings.genders.${g}`)}</option>)}
            </SelectMenu>
            <p id="gender-hint" className="text-xs text-muted-foreground">{t('settings.genderHint')}</p>
          </div>
        </div>
        {profile.email && <EmailSection profile={profile} fieldClass={FIELD} />}
        <FormField id="link" label={t('settings.link')} placeholder={t('settings.linkPlaceholder')} value={link} maxLength={200}
          onChange={e => setLink(e.target.value)} className={FIELD} />
        <div className="flex flex-col gap-2">
          <Label htmlFor="bio">{t('settings.bio')}</Label>
          <Textarea id="bio" rows={5} maxLength={BIO_MAX} value={bio} onChange={e => setBio(e.target.value)}
            className="border-transparent bg-muted dark:bg-white/8" />
          <span className="self-end text-xs text-muted-foreground tabular-nums">{t('settings.bioHint', { count: bio.length })}</span>
        </div>
        {update.isError && <p role="alert" className="text-sm text-destructive">{errorMessage(update.error, t)}</p>}
        <Button type="submit" disabled={update.isPending} className="min-h-11 self-start bg-brand text-brand-foreground hover:bg-brand/90">
          {t('settings.saveProfile')}
        </Button>
      </form>
    </Section>
  )
}

function moveItem<T>(items: T[], from: number, to: number): T[] {
  const next = [...items]
  const [moved] = next.splice(from, 1)
  next.splice(to, 0, moved)
  return next
}

const LIFT_TRANSFORM = 'scale(1.1) rotate(-3deg)'

/**
 * FLIP: `[data-flip-id]` uşaqları yeri dəyişəndə köhnə yerdən yenisinə hamar sürüşür.
 * `ghost` — barmaqla daşınan plakatın ekrandakı yeri; buraxılanda plakat oradan öz yerinə "enir".
 */
function useFlip(container: RefObject<HTMLElement | null>, ghost: { id: string; x: number; y: number } | null) {
  const positions = useRef(new Map<string, { x: number; y: number }>())
  const landing = useRef<{ id: string; x: number; y: number } | null>(null)
  useLayoutEffect(() => {
    const box = container.current
    if (!box) return
    const origin = box.getBoundingClientRect()
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const next = new Map<string, { x: number; y: number }>()
    for (const el of Array.from(box.querySelectorAll<HTMLElement>('[data-flip-id]'))) {
      const id = el.dataset.flipId!
      const now = { x: el.offsetLeft, y: el.offsetTop }
      next.set(id, now)
      const lands = !ghost && landing.current?.id === id
      const before = lands ? landing.current! : positions.current.get(id)
      if (calm || !before) continue
      const dx = before.x - now.x, dy = before.y - now.y
      if (!lands && !dx && !dy) continue
      el.getAnimations().forEach(a => a.cancel())
      el.animate([{ transform: `translate(${dx}px, ${dy}px)${lands ? ` ${LIFT_TRANSFORM}` : ''}` }, { transform: 'none' }],
        { duration: lands ? 260 : 220, easing: 'cubic-bezier(.2,.8,.2,1)' })
    }
    positions.current = next
    landing.current = ghost ? { id: ghost.id, x: ghost.x - origin.left, y: ghost.y - origin.top } : null
  })
}

/**
 * Sağ sütun: 4 sevimli film; plakata və ya boş yerə klik seçim pəncərəsini açır.
 * Letterboxd kimi plakatları siçanla sürüşdürüb yerini dəyişmək olur — yeni sıra dərhal saxlanır.
 */
function FavoritesPicker({ profile }: { profile: ProfileDto }) {
  const { t } = useTranslation()
  // Hansı yer üçün film seçilir (dolu plakat → əvəz olunur, boş yer → əlavə olunur)
  const [slot, setSlot] = useState<number | null>(null)
  const save = useSetFavorites(profile.userName)
  // Saxlanana qədər yeni sıranı göstəririk ki, plakat köhnə yerinə "geri tullanmasın"
  const [pending, setPending] = useState<TitleRefDto[] | null>(null)
  const favorites = pending ?? profile.favorites

  const commit = (next: TitleRefDto[]) => {
    setPending(next)
    save.mutate(next.map(f => f.id), { onSettled: () => setPending(null) })
  }
  const remove = (id: string) => commit(favorites.filter(f => f.id !== id))
  const place = (title: TitleRefDto, at: number) => {
    const next = [...favorites]
    const existing = next.findIndex(f => f.id === title.id)
    if (at < next.length) {
      // Artıq sevimlidirsə, iki plakat yer dəyişir; deyilsə, bu yerdəki əvəz olunur
      if (existing >= 0) [next[existing], next[at]] = [next[at], next[existing]]
      else next[at] = title
    } else if (existing < 0) next.push(title)
    commit(next)
  }

  const [dragFrom, setDragFrom] = useState<number | null>(null)
  const [dragOver, setDragOver] = useState<number | null>(null)
  const endDrag = () => { setDragFrom(null); setDragOver(null) }
  const reorder = (from: number, to: number) => commit(moveItem(favorites, from, to))
  const drop = (to: number) => {
    if (dragFrom !== null && dragFrom !== to) reorder(dragFrom, to)
    endDrag()
  }
  // Telefonda: plakatı basıb saxla, sonra sürüşdür
  const touch = useTouchReorder({ group: 'favorites', onMove: reorder, disabled: save.isPending })
  // Barmaqla sürüşdürərkən sıra canlı göstərilir: digər plakatlar yer açıb kənara keçir
  const order = touch.from !== null && touch.over !== null ? moveItem(favorites, touch.from, touch.over) : favorites
  const slots = Array.from({ length: 4 }, (_, i) => order[i])
  const lifting = touch.from !== null ? favorites[touch.from] : undefined
  const grid = useRef<HTMLDivElement>(null)
  useFlip(grid, touch.drag && lifting ? { id: lifting.id, x: touch.drag.x - touch.drag.offsetX, y: touch.drag.y - touch.drag.offsetY } : null)

  return (
    <section aria-labelledby="settings-favorites" className="flex flex-col gap-4 lg:pt-14">
      <h2 id="settings-favorites" className="border-b border-border pb-1.5 text-sm font-semibold tracking-widest uppercase">
        {t('settings.favorites')}
      </h2>
      <div ref={grid} className="relative grid grid-cols-4 gap-3">
        {slots.map((f, i) => f
          ? (
            // Letterboxd kimi: plakatın üstündə × — sevimlidən çıxarır; plakatı sürüşdürüb sıranı dəyişmək olur
            <div key={f.id} data-flip-id={f.id} draggable={!save.isPending} data-testid="favorite-slot" {...touch.slot(i)} {...touch.bind(i)}
              onDragStart={e => { e.dataTransfer.effectAllowed = 'move'; setDragFrom(i) }}
              onDragOver={e => { if (dragFrom === null) return; e.preventDefault(); if (dragOver !== i) setDragOver(i) }}
              onDrop={e => { e.preventDefault(); drop(i) }}
              onDragEnd={endDrag}
              className={cn('group relative cursor-grab touch-manipulation rounded-md transition-[opacity,transform] select-none active:cursor-grabbing [-webkit-touch-callout:none] [&_img]:pointer-events-none',
                dragFrom === i && 'opacity-40',
                dragFrom !== null && dragOver === i && dragFrom !== i && 'ring-2 ring-brand ring-offset-2 ring-offset-background',
                // Qaldırılan plakatın yeri: boş, ştrixli çərçivə
                lifting?.id === f.id && 'outline-2 outline-dashed outline-offset-0 outline-brand/60 *:invisible')}>
              <button type="button" onClick={() => setSlot(i)} aria-label={`${t('settings.favoritesChange')}: ${f.name}`}
                className="w-full cursor-[inherit] rounded-md transition-transform hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none">
                <Poster path={f.posterPath} name={f.name} className="shadow-lg" />
              </button>
              <button type="button" onClick={() => remove(f.id)} disabled={save.isPending}
                aria-label={`${t('settings.favoritesRemove')}: ${f.name}`}
                className="absolute -top-2 -right-2 flex size-6 cursor-pointer items-center justify-center rounded-full bg-secondary text-foreground opacity-0 shadow-md ring-1 ring-border transition-opacity group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100">
                <X className="size-3.5" strokeWidth={3} />
              </button>
            </div>
          )
          : (
            <button key={`empty-${i}`} type="button" onClick={() => setSlot(i)} aria-label={t('settings.favoritesAdd')}
              className="flex aspect-[2/3] items-center justify-center rounded-md border border-dashed border-border text-muted-foreground transition-colors hover:border-brand hover:text-brand">
              <Plus className="size-6" />
            </button>
          ))}
      </div>
      {touch.drag && lifting && createPortal(
        <div aria-hidden className="pointer-events-none fixed z-50"
          style={{ left: touch.drag.x - touch.drag.offsetX, top: touch.drag.y - touch.drag.offsetY, width: touch.drag.width }}>
          <div className="animate-lift rounded-md">
            <Poster path={lifting.posterPath} name={lifting.name} className="shadow-2xl shadow-black/60 ring-2 ring-brand" />
          </div>
        </div>,
        document.body,
      )}
      <p className="text-sm text-muted-foreground">{t('settings.favoritesHint')}</p>
      {save.isError && <p role="alert" className="text-sm text-destructive">{errorMessage(save.error, t)}</p>}
      {slot !== null && (
        <FavoritesDialog open onOpenChange={o => { if (!o) setSlot(null) }} onPick={title => place(title, slot)} />
      )}
    </section>
  )
}

function PrivacySection({ profile }: { profile: ProfileDto }) {
  const { t } = useTranslation()
  const settings = useUpdateSettings(profile.userName)
  const discoverable = settings.isPending ? settings.variables.isDiscoverable : profile.isDiscoverable ?? true

  return (
    <Section title={t('settings.privacy')}>
      <div className="flex max-w-xl items-center justify-between gap-6">
        <div>
          <Label htmlFor="discoverable">{t('profile.discoverable')}</Label>
          <p className="mt-1 text-sm text-muted-foreground">{t('profile.discoverableHint')}</p>
        </div>
        <Switch id="discoverable" checked={discoverable} disabled={settings.isPending}
          onCheckedChange={v => settings.mutate({ isDiscoverable: v })} />
      </div>
    </Section>
  )
}

/** Hazırkı parol, yeni parol və yeni parolun təkrarı — təkrar uyğun gəlmirsə, sorğu göndərilmir. */
function PasswordForm() {
  const { t } = useTranslation()
  const change = useChangePassword()
  const [currentPassword, setCurrent] = useState('')
  const [newPassword, setNew] = useState('')
  const [confirmPassword, setConfirm] = useState('')
  const [tried, setTried] = useState(false)
  const errors = fieldErrors(change.error)
  const general = change.isError && Object.keys(errors).length === 0 ? errorMessage(change.error, t) : null
  const mismatch = confirmPassword !== newPassword
  const confirmError = tried && mismatch ? t('settings.passwordMismatch') : undefined

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (mismatch) return
    change.mutate({ currentPassword, newPassword }, {
      onSuccess: () => { setCurrent(''); setNew(''); setConfirm(''); setTried(false); toast(t('settings.passwordChanged')) },
    })
  }

  return (
    <Section title={t('settings.password')}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        <PasswordField id="currentPassword" autoComplete="current-password" label={t('settings.currentPassword')}
          value={currentPassword} onChange={e => setCurrent(e.target.value)} error={errors.currentPassword} className={FIELD} />
        <PasswordField id="newPassword" autoComplete="new-password" label={t('settings.newPassword')}
          value={newPassword} onChange={e => setNew(e.target.value)} error={errors.newPassword} className={FIELD} />
        <PasswordField id="confirmPassword" autoComplete="new-password" label={t('settings.confirmPassword')}
          value={confirmPassword} onChange={e => setConfirm(e.target.value)} error={confirmError} className={FIELD} />
        {general && <p role="alert" className="text-sm text-destructive">{general}</p>}
        <Button type="submit" variant="secondary" disabled={change.isPending || !currentPassword || !newPassword || !confirmPassword}
          className="min-h-11 self-start">{t('settings.changePassword')}</Button>
      </form>
    </Section>
  )
}

/** Tabların sağındakı "Çıxış" (Letterboxd-dakı "Deactivate account" yeri). */
function SignOutButton() {
  const { t } = useTranslation()
  const { logout } = useAuth()
  const navigate = useNavigate()
  const signOut = async () => {
    try {
      await logout()
    } finally {
      navigate('/login')
    }
  }
  return (
    <button type="button" onClick={() => void signOut()}
      className="mb-2 flex shrink-0 items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-destructive">
      <LogOut className="size-4" />{t('auth.logout')}
    </button>
  )
}

function AvatarSection({ profile }: { profile: ProfileDto }) {
  const { t } = useTranslation()
  const { refreshUser } = useAuth()
  const upload = useUploadAvatar(profile.userName, refreshUser)
  const remove = useRemoveAvatar(profile.userName, refreshUser)
  const input = useRef<HTMLInputElement>(null)
  const [prepareError, setPrepareError] = useState<string | null>(null)
  const busy = upload.isPending || remove.isPending
  const serverError = upload.error ?? remove.error
  const errorText = prepareError ?? (serverError
    ? fieldErrors(serverError).file ?? errorMessage(serverError, t)
    : null)

  const onPick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''   // eyni faylı yenidən seçmək mümkün olsun
    if (!file) return
    setPrepareError(null)
    try {
      upload.mutate(await toSquareImage(file))
    } catch {
      setPrepareError(t('errors.unknown'))
    }
  }

  return (
    <Section title={t('settings.avatar')}>
      <div className="flex items-center gap-5">
        <Avatar name={profile.displayName} src={profile.avatarUrl} size="lg" />
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" className="min-h-11" disabled={busy} onClick={() => input.current?.click()}>
              <ImageUp />{busy ? t('settings.avatarBusy') : t('settings.avatarPick')}
            </Button>
            {profile.avatarUrl && (
              <Button type="button" variant="ghost" className="min-h-11 text-destructive" disabled={busy} onClick={() => remove.mutate()}>
                <Trash2 />{t('settings.avatarRemove')}
              </Button>
            )}
          </div>
          <p className="text-xs text-muted-foreground">{t('settings.avatarHint')}</p>
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" aria-label={t('settings.avatarPick')}
            className="sr-only" onChange={e => void onPick(e)} />
        </div>
      </div>
      {errorText && <p role="alert" className="text-sm text-destructive">{errorText}</p>}
    </Section>
  )
}

function BlockedSection() {
  const { t } = useTranslation()
  const blocks = useBlocks()
  const unblock = useUnblock()

  return (
    <Section title={t('settings.blocks')}>
      {blocks.isError && <ErrorState message={errorMessage(blocks.error, t)} />}
      {blocks.isSuccess && blocks.data.length === 0 && <p className="text-sm text-muted-foreground">{t('settings.blocksEmpty')}</p>}
      <ul className="flex flex-col divide-y divide-border">
        {blocks.data?.map(b => (
          <li key={b.user.userName} className="flex items-center gap-3 py-2">
            <Avatar name={b.user.displayName} src={b.user.avatarUrl} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{b.user.displayName}</p>
            </div>
            <Button variant="ghost" size="sm" className="min-h-9" disabled={unblock.isPending}
              onClick={() => unblock.mutate(b.user.userName)}>{t('settings.unblock')}</Button>
          </li>
        ))}
      </ul>
    </Section>
  )
}
