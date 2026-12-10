import { Check } from 'lucide-react'
import { Children, Fragment, isValidElement, useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react'
import { DropdownMenu as Menu } from 'radix-ui'
import { cn } from '@/lib/utils'

type Option = { value: string; label: ReactNode; disabled?: boolean }
type Group = { label?: ReactNode; options: Option[] }

type OptionProps = { value?: string | number; children?: ReactNode; disabled?: boolean }
type GroupProps = { label?: string; children?: ReactNode }

/** Native <option>/<optgroup> uşaqlarını siyahıya çevirir — çağıran yerlər əvvəlki kimi <option> yazır. */
function parse(children: ReactNode): Group[] {
  const groups: Group[] = [{ options: [] }]
  const walk = (nodes: ReactNode, into: Option[]) => {
    Children.forEach(nodes, node => {
      if (!isValidElement(node)) return
      const el = node as ReactElement<OptionProps & GroupProps>
      if (el.type === Fragment) walk(el.props.children, into)
      else if (el.type === 'optgroup') {
        const group: Group = { label: el.props.label, options: [] }
        groups.push(group)
        walk(el.props.children, group.options)
      } else if (el.type === 'option') {
        into.push({ value: String(el.props.value ?? ''), label: el.props.children, disabled: el.props.disabled })
      }
    })
  }
  walk(children, groups[0].options)
  return groups.filter(g => g.options.length > 0)
}

/**
 * Native <select> əvəzi: eyni <option>/<optgroup> uşaqları, amma açılan siyahı
 * tətbiqin öz menyusu kimi görünür (yuvarlaq kart, kölgə, seçilənin yanında ✓).
 * Düymənin görünüşünü çağıran verir: `trigger(seçilmiş etiket)`.
 */
export function SelectMenu({
  value, onChange, children, trigger, triggerClassName, align = 'start', contentClassName, ...aria
}: {
  value: string | number
  onChange: (value: string) => void
  children: ReactNode
  trigger: (selected: ReactNode) => ReactNode
  triggerClassName?: string
  align?: 'start' | 'center' | 'end'
  contentClassName?: string
  id?: string
  'aria-label'?: string
  'aria-describedby'?: string
}) {
  const groups = parse(children)
  const current = String(value)
  const selected = groups.flatMap(g => g.options).find(o => o.value === current)
  const selectedRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)

  // Açılanda fokus (və sürüşdürmə) seçilmiş elementə düşsün, birinciyə yox
  useEffect(() => {
    if (!open) return
    const id = requestAnimationFrame(() => {
      const el = selectedRef.current
      if (!el) return
      el.focus({ preventScroll: true })
      el.scrollIntoView({ block: 'nearest' })
    })
    return () => cancelAnimationFrame(id)
  }, [open])

  return (
    <Menu.Root modal={false} open={open} onOpenChange={setOpen}>
      <Menu.Trigger type="button" {...aria}
        className={cn('group/select outline-none focus-visible:ring-3 focus-visible:ring-ring/50', triggerClassName)}>
        {trigger(selected?.label)}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content align={align} sideOffset={6} collisionPadding={12}
          className={cn(
            'z-50 max-h-[min(22rem,var(--radix-dropdown-menu-content-available-height))] min-w-[max(var(--radix-dropdown-menu-trigger-width),11rem)] overflow-y-auto overscroll-contain',
            'origin-(--radix-dropdown-menu-content-transform-origin) rounded-xl bg-popover p-1.5 text-popover-foreground shadow-lg ring-1 ring-foreground/10',
            'duration-100 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95',
            contentClassName)}>
          {groups.map((g, gi) => (
            <Menu.Group key={gi}>
              {gi > 0 && <Menu.Separator className="mx-1 my-1.5 h-px bg-border" />}
              {g.label && <Menu.Label className="px-2.5 pt-1 pb-1 text-xs font-medium text-muted-foreground">{g.label}</Menu.Label>}
              {g.options.map(o => {
                const active = o.value === current
                return (
                  <Menu.Item key={o.value} ref={active ? selectedRef : undefined} disabled={o.disabled}
                    role="menuitemradio" aria-checked={active} onSelect={() => { if (!active) onChange(o.value) }}
                    className={cn('flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 text-[15px] md:min-h-9 md:px-2.5 md:text-sm outline-none select-none',
                      'focus:bg-accent focus:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50',
                      active ? 'font-medium text-foreground' : 'text-foreground/80')}>
                    <span className="flex-1 truncate">{o.label}</span>
                    <Check className={cn('size-4 shrink-0 text-brand', !active && 'invisible')} aria-hidden />
                  </Menu.Item>
                )
              })}
            </Menu.Group>
          ))}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  )
}
