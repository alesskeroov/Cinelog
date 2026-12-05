import { Eye, EyeOff } from 'lucide-react'
import { useState, type ComponentProps } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { FormField } from './FormField'

/**
 * Parol sahəsi + göz düyməsi (parolu göstər/gizlət). Göz yalnız sahədə nəsə yazılanda görünür.
 * FormField-in bütün xüsusiyyətləri qalır; həm idarə olunan (value), həm register ilə işləyir.
 */
export function PasswordField({ className, onChange, ...props }: Omit<ComponentProps<typeof FormField>, 'type'>) {
  const { t } = useTranslation()
  const [shown, setShown] = useState(false)
  const [typed, setTyped] = useState(false)
  const filled = props.value !== undefined ? String(props.value).length > 0 : typed
  const visible = filled && shown
  return (
    <div className="relative">
      <FormField {...props} type={visible ? 'text' : 'password'} className={cn('h-11', className, filled && 'pr-12')}
        onChange={e => { setTyped(e.target.value.length > 0); if (!e.target.value) setShown(false); onChange?.(e) }} />
      {filled && (
        <button type="button" onClick={() => setShown(s => !s)}
          aria-label={visible ? t('auth.hidePassword') : t('auth.showPassword')} aria-pressed={visible}
          className="absolute top-[1.625rem] right-1 grid size-11 place-items-center rounded-lg text-muted-foreground hover:text-foreground">
          {visible ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
        </button>
      )}
    </div>
  )
}
