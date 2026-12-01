import { cn } from '@/lib/utils'

const SIZES = { sm: 'size-8 text-sm', md: 'size-12 text-lg', lg: 'size-20 text-3xl' }

/** Şəkil hələ yoxdur: adın baş hərfi. */
export function Avatar({ name, size = 'md', className }: { name: string; size?: keyof typeof SIZES; className?: string }) {
  return (
    <span aria-hidden className={cn('flex shrink-0 items-center justify-center rounded-full bg-accent font-medium', SIZES[size], className)}>
      {name.trim().charAt(0).toUpperCase()}
    </span>
  )
}
