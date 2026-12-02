import { ImageUp, LogOut, Trash2 } from 'lucide-react'
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { errorMessage, fieldErrors } from '@/api/problem'
import type { ProfileDto } from '@/api/types'
import {
  useBlocks, useChangePassword, useProfile, useRemoveAvatar, useUnblock, useUpdateProfile, useUpdateSettings, useUploadAvatar,
} from '@/api/users'
import { useAuth } from '@/auth/useAuth'
import { Avatar } from '@/components/Avatar'
import { ErrorState } from '@/components/ErrorState'
import { FormField } from '@/components/FormField'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toSquareImage } from '@/lib/image'
import { ProfileLookSection } from './settings/ProfileLookSection'

const BIO_MAX = 300

export function SettingsPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const profile = useProfile(user!.userName)

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <h1 className="text-2xl font-semibold">{t('settings.title')}</h1>
      {profile.isError && <ErrorState message={errorMessage(profile.error, t)} />}
      {profile.data && <AvatarSection profile={profile.data} />}
      {profile.data && <ProfileLookSection key={profile.data.look?.bannerTitleId ?? 'none'} profile={profile.data} />}
      {profile.data && <ProfileForm key={profile.data.userName} profile={profile.data} />}
      {profile.data && <PrivacySection profile={profile.data} />}
      <Card title={t('settings.appearance')}><ThemeToggle withLabel /></Card>
      <PasswordForm />
      <BlockedSection />
      <AccountSection />
    </div>
  )
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  const id = `settings-${title.replace(/\s+/g, '-').toLowerCase()}`
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5">
      <h2 id={id} className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  )
}

function ProfileForm({ profile }: { profile: ProfileDto }) {
  const { t } = useTranslation()
  const update = useUpdateProfile(profile.userName)
  const [displayName, setDisplayName] = useState(profile.displayName)
  const [bio, setBio] = useState(profile.bio ?? '')
  const [link, setLink] = useState(profile.link ?? '')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    update.mutate({ displayName, bio: bio.trim() || null, link: link.trim() || null })
  }

  return (
    <Card title={t('settings.profile')}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <FormField id="displayName" label={t('settings.name')} value={displayName} maxLength={60}
          onChange={e => setDisplayName(e.target.value)} />
        <div className="flex flex-col gap-2">
          <Label htmlFor="bio">{t('settings.bio')}</Label>
          <Textarea id="bio" rows={3} maxLength={BIO_MAX} value={bio} onChange={e => setBio(e.target.value)} />
          <span className="self-end text-xs text-muted-foreground tabular-nums">{t('settings.bioHint', { count: bio.length })}</span>
        </div>
        <FormField id="link" label={t('settings.link')} placeholder={t('settings.linkPlaceholder')} value={link} maxLength={200}
          onChange={e => setLink(e.target.value)} />
        {update.isError && <p role="alert" className="text-sm text-destructive">{errorMessage(update.error, t)}</p>}
        {update.isSuccess && <p role="status" className="text-sm text-brand">{t('settings.saved')}</p>}
        <Button type="submit" disabled={update.isPending} className="min-h-11 self-start bg-brand text-brand-foreground hover:bg-brand/90">
          {t('settings.saveProfile')}
        </Button>
      </form>
    </Card>
  )
}

function PrivacySection({ profile }: { profile: ProfileDto }) {
  const { t } = useTranslation()
  const settings = useUpdateSettings(profile.userName)
  const discoverable = settings.isPending ? settings.variables.isDiscoverable : profile.isDiscoverable ?? true

  return (
    <Card title={t('settings.privacy')}>
      <div className="flex items-start gap-3">
        <Checkbox id="discoverable" checked={discoverable} disabled={settings.isPending}
          onCheckedChange={v => settings.mutate({ isDiscoverable: v === true })} className="mt-0.5" />
        <div>
          <Label htmlFor="discoverable">{t('profile.discoverable')}</Label>
          <p className="mt-1 text-sm text-muted-foreground">{t('profile.discoverableHint')}</p>
        </div>
      </div>
    </Card>
  )
}

function PasswordForm() {
  const { t } = useTranslation()
  const change = useChangePassword()
  const [currentPassword, setCurrent] = useState('')
  const [newPassword, setNew] = useState('')
  const errors = fieldErrors(change.error)
  const general = change.isError && Object.keys(errors).length === 0 ? errorMessage(change.error, t) : null

  const submit = (e: FormEvent) => {
    e.preventDefault()
    change.mutate({ currentPassword, newPassword }, { onSuccess: () => { setCurrent(''); setNew('') } })
  }

  return (
    <Card title={t('settings.password')}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <FormField id="currentPassword" type="password" autoComplete="current-password" label={t('settings.currentPassword')}
          value={currentPassword} onChange={e => setCurrent(e.target.value)} error={errors.currentPassword} />
        <FormField id="newPassword" type="password" autoComplete="new-password" label={t('settings.newPassword')}
          value={newPassword} onChange={e => setNew(e.target.value)} error={errors.newPassword} />
        {general && <p role="alert" className="text-sm text-destructive">{general}</p>}
        {change.isSuccess && <p role="status" className="text-sm text-brand">{t('settings.passwordChanged')}</p>}
        <Button type="submit" variant="secondary" disabled={change.isPending || !currentPassword || !newPassword}
          className="min-h-11 self-start">{t('settings.changePassword')}</Button>
      </form>
    </Card>
  )
}

function AccountSection() {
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
    <Card title={t('settings.account')}>
      <Button variant="ghost" className="min-h-11 self-start text-destructive" onClick={() => void signOut()}>
        <LogOut />{t('auth.logout')}
      </Button>
    </Card>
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
    <Card title={t('settings.avatar')}>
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
    </Card>
  )
}

function BlockedSection() {
  const { t } = useTranslation()
  const blocks = useBlocks()
  const unblock = useUnblock()

  return (
    <Card title={t('settings.blocks')}>
      {blocks.isError && <ErrorState message={errorMessage(blocks.error, t)} />}
      {blocks.isSuccess && blocks.data.length === 0 && <p className="text-sm text-muted-foreground">{t('settings.blocksEmpty')}</p>}
      <ul className="flex flex-col divide-y divide-border">
        {blocks.data?.map(b => (
          <li key={b.user.userName} className="flex items-center gap-3 py-2">
            <Avatar name={b.user.displayName} src={b.user.avatarUrl} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{b.user.displayName}</p>
              <p className="truncate text-xs text-muted-foreground">@{b.user.userName}</p>
            </div>
            <Button variant="ghost" size="sm" className="min-h-9" disabled={unblock.isPending}
              onClick={() => unblock.mutate(b.user.userName)}>{t('settings.unblock')}</Button>
          </li>
        ))}
      </ul>
    </Card>
  )
}
