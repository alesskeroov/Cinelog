import { Eye, EyeOff } from 'lucide-react'
import { useState, type ComponentProps } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { FormField } from './FormField'

/** Parol sahəsi + göz düyməsi (parolu göstər/gizlət). FormField-in bütün xüsusiyyətləri qalır. */
export function PasswordField({ className, ...props }: Omit<ComponentProps<typeof FormField>, 'type'>) {
  const { t } = useTranslation()
  const [shown, setShown] = useState(false)
  return (
    <div className="relative">
      <FormField {...props} type={shown ? 'text' : 'password'} className={cn('h-11', className, 'pr-12')} />
      <button type="button" onClick={() => setShown(s => !s)}
        aria-label={shown ? t('auth.hidePassword') : t('auth.showPassword')} aria-pressed={shown}
        className="absolute top-[1.625rem] right-1 grid size-11 place-items-center rounded-lg text-muted-foreground hover:text-foreground">
        {shown ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
      </button>
    </div>
  )
}
