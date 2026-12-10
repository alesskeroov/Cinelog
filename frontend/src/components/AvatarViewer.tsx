import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Dialog as DialogPrimitive } from 'radix-ui'

type Props = { name: string; src?: string | null; children: ReactNode }

/**
 * Profil şəklinə basanda (sosial şəbəkələrdəki kimi) qaranlıq fonda böyük dairəvi şəkil açılır.
 * Şəkil yoxdursa sadəcə uşağı (avatarı) göstərir — böyütməyə bir şey yoxdur.
 * Bağlamaq: fona basmaq, şəklə basmaq və ya Esc.
 */
export function AvatarViewer({ name, src, children }: Props) {
  const { t } = useTranslation()
  // Fayl serverdə yoxdursa (məs. silinib) böyütməyə bir şey yoxdur — Avatar onsuz da siluet göstərir
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  useEffect(() => {
    if (!src) return
    const img = new Image()
    img.onerror = () => setFailedSrc(src)
    img.src = src
    return () => { img.onerror = null }
  }, [src])
  if (!src || failedSrc === src) return <>{children}</>

  return (
    <DialogPrimitive.Root>
      <DialogPrimitive.Trigger asChild>
        <button type="button" aria-label={t('profile.viewAvatar')}
          className="flex cursor-zoom-in rounded-full transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
          {children}
        </button>
      </DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay
          className="fixed inset-0 z-50 bg-black/85 duration-200 supports-backdrop-filter:backdrop-blur-sm data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
        <DialogPrimitive.Content aria-describedby={undefined}
          className="fixed inset-0 z-50 flex items-center justify-center p-6 outline-none duration-200 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-75 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-75">
          <DialogPrimitive.Title className="sr-only">{name}</DialogPrimitive.Title>
          {/* Boş sahəyə basanda da bağlansın */}
          <DialogPrimitive.Close asChild>
            <button type="button" aria-label={t('profile.closeAvatar')} className="absolute inset-0 cursor-zoom-out" />
          </DialogPrimitive.Close>
          <DialogPrimitive.Close asChild>
            <img src={src} alt={name}
              className="relative aspect-square w-[min(80vw,80vh,420px)] cursor-zoom-out rounded-full object-cover shadow-2xl ring-4 ring-white/10" />
          </DialogPrimitive.Close>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
