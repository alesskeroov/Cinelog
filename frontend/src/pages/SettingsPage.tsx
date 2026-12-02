import { LogOut } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { errorMessage, fieldErrors } from '@/api/problem'
import type { ProfileDto } from '@/api/types'
import { useChangePassword, useProfile, useUpdateProfile, useUpdateSettings } from '@/api/users'
import { useAuth } from '@/auth/useAuth'
import { ErrorState } from '@/components/ErrorState'
import { FormField } from '@/components/FormField'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

const BIO_MAX = 300

export function SettingsPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const profile = useProfile(user!.userName)

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <h1 className="text-2xl font-semibold">{t('settings.title')}</h1>
      {profile.isError && <ErrorState message={errorMessage(profile.error, t)} />}
      {profile.data && <ProfileForm key={profile.data.userName} profile={profile.data} />}
      {profile.data && <PrivacySection profile={profile.data} />}
      <Card title={t('settings.appearance')}><ThemeToggle withLabel /></Card>
      <PasswordForm />
      <AccountSection />
    </div>
  )
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5">
      <h2 className="text-lg font-semibold">{title}</h2>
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
