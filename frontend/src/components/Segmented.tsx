import { cn } from '@/lib/utils'

type Props<T extends string> = {
  value: T
  options: readonly { value: NoInfer<T>; label: string }[]
  onChange: (value: NoInfer<T>) => void
  label: string
}

/** Kiçik seçim düymələri ("Populyar | Ən yeni"). Radio qrupu kimi oxunur. */
export function Segmented<T extends string>({ value, options, onChange, label }: Props<T>) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-md bg-muted p-0.5 text-xs">
      {options.map(o => (
        <button key={o.value} type="button" role="radio" aria-checked={o.value === value} onClick={() => onChange(o.value)}
          className={cn('min-h-8 rounded px-3 transition-colors',
            o.value === value ? 'bg-card font-medium text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground')}>
          {o.label}
        </button>
      ))}
    </div>
  )
}
