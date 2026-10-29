import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'
import { Link, type LinkProps } from 'react-router'
import { cn } from '../lib/cn'
import { Icon } from './Icon'

/* ── Buttons ─────────────────────────────────────────────── */

type ButtonVariant = 'primary' | 'secondary' | 'ghost'
type ButtonSize = 'md' | 'lg' | 'sm'

const buttonClasses = (variant: ButtonVariant, size: ButtonSize, className?: string) =>
  cn(
    'inline-flex items-center justify-center gap-2 rounded-[10px] font-bold transition-colors select-none',
    'disabled:cursor-not-allowed disabled:opacity-50',
    size === 'sm' && 'h-11 px-4 text-sm',
    size === 'md' && 'h-12 px-5',
    size === 'lg' && 'h-[52px] px-6',
    variant === 'primary' && 'bg-ink text-bg hover:opacity-90',
    variant === 'secondary' && 'border border-line text-ink hover:bg-surface-2',
    variant === 'ghost' && 'text-ink hover:bg-surface-2',
    className,
  )

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize }

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', className, type = 'button', ...props },
  ref,
) {
  return <button ref={ref} type={type} className={buttonClasses(variant, size, className)} {...props} />
})

export function ButtonLink({
  variant = 'primary',
  size = 'md',
  className,
  ...props
}: LinkProps & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <Link className={buttonClasses(variant, size, className)} {...props} />
}

/* ── Chips & segmented toggles ───────────────────────────── */

export function Chip({
  active = false,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(
        'inline-flex h-11 shrink-0 items-center gap-2 rounded-full border border-line px-4 text-sm font-medium whitespace-nowrap',
        active ? 'border-ink bg-ink text-bg' : 'text-ink hover:bg-surface-2',
        className,
      )}
      {...props}
    />
  )
}

/** A horizontally scrollable row of chips that never widens the page. */
export function ChipRow({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] nav:mx-0 nav:flex-wrap nav:px-0', className)}
      {...props}
    />
  )
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  className,
}: {
  options: readonly { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  label: string
  className?: string
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cn('inline-flex rounded-full border border-line p-1', className)}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            'h-9 min-w-11 rounded-full px-4 text-sm font-bold whitespace-nowrap',
            value === option.value ? 'bg-ink text-bg' : 'text-muted hover:text-ink',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

/* ── Surfaces ─────────────────────────────────────────────── */

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-[14px] border border-line bg-surface p-5', className)} {...props} />
}

export function Badge({
  tone = 'neutral',
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { tone?: 'neutral' | 'warn' }) {
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center rounded-full border px-2.5 text-[11px] font-bold tracking-[1.5px] whitespace-nowrap uppercase',
        tone === 'warn' ? 'border-warn text-warn' : 'border-line text-muted',
        className,
      )}
      {...props}
    />
  )
}

export function Eyebrow({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn('eyebrow', className)} {...props} />
}

export function PageTitle({ eyebrow, children, actions }: { eyebrow?: ReactNode; children: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4 nav:mb-8">
      <div className="min-w-0">
        {eyebrow && <Eyebrow className="mb-2">{eyebrow}</Eyebrow>}
        <h1 className="type-display text-[44px] break-words nav:text-[72px]">{children}</h1>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  )
}

export function SectionHeading({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={cn('type-display mb-4 text-[28px] nav:text-[30px]', className)} {...props} />
}

export function PhotoPlaceholder({ label = 'Photo', className }: { label?: string; className?: string }) {
  return (
    <div className={cn('flex aspect-[4/3] items-center justify-center rounded-[14px] bg-surface-2', className)}>
      <span className="eyebrow">{label}</span>
    </div>
  )
}

/** Cells divided by 1px lines; each is an eyebrow over an 18px bold value. */
export function MetaStrip({ items, className }: { items: { label: string; value: ReactNode }[]; className?: string }) {
  return (
    // Each cell draws its own top/left rule and the grid is pulled 1px up and
    // left, so the outer edge stays single and empty grid tracks stay blank.
    <div className={cn('overflow-hidden rounded-[14px] border border-line bg-surface', className)}>
      <dl className="-mt-px -ml-px grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))]">
        {items.map((item) => (
          <div key={item.label} className="border-t border-l border-line px-4 py-3">
            <dt className="eyebrow mb-1">{item.label}</dt>
            <dd className="text-[18px] leading-tight font-bold">{item.value ?? '—'}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

/** Ingredient left, amount right in display type. */
export function SpecRow({
  ingredient,
  amount,
  note,
  to,
}: {
  ingredient: ReactNode
  amount: ReactNode
  note?: ReactNode
  to?: string
}) {
  const body = (
    <>
      <span className="min-w-0">
        <span className="flex items-center gap-2 text-[18px] leading-snug">
          {ingredient}
          {to && <Icon name="arrowRight" size={18} className="shrink-0" />}
        </span>
        {note && <span className="block text-sm text-muted">{note}</span>}
      </span>
      <span className="type-display shrink-0 text-right text-[26px] whitespace-nowrap">{amount}</span>
    </>
  )
  const classes = 'flex min-h-14 items-center justify-between gap-4 border-b border-line py-3 last:border-b-0'
  return to ? (
    <Link to={to} className={cn(classes, 'hover:bg-surface-2/50 -mx-2 px-2 underline-offset-4 hover:underline')}>
      {body}
    </Link>
  ) : (
    <div className={classes}>{body}</div>
  )
}

/* ── Form fields ──────────────────────────────────────────── */

const fieldClasses =
  'h-[50px] w-full rounded-[10px] border border-line bg-bg px-4 text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink'

function FieldShell({ label, error, hint, id, children }: { label: string; error?: string | null; hint?: ReactNode; id: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-bold">
        {label}
      </label>
      {children}
      {hint && !error && <p className="text-sm text-muted">{hint}</p>}
      {error && (
        <p id={`${id}-error`} className="text-sm font-medium text-warn" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

type FieldProps = { label: string; error?: string | null; hint?: ReactNode }

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & FieldProps>(function Input(
  { label, error, hint, className, id, ...props },
  ref,
) {
  const generated = useId()
  const inputId = id ?? generated
  return (
    <FieldShell label={label} error={error} hint={hint} id={inputId}>
      <input
        ref={ref}
        id={inputId}
        aria-invalid={!!error || undefined}
        aria-describedby={error ? `${inputId}-error` : undefined}
        className={cn(fieldClasses, className)}
        {...props}
      />
    </FieldShell>
  )
})

export function Textarea({ label, error, hint, className, id, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & FieldProps) {
  const generated = useId()
  const inputId = id ?? generated
  return (
    <FieldShell label={label} error={error} hint={hint} id={inputId}>
      <textarea id={inputId} className={cn(fieldClasses, 'h-auto min-h-24 py-3', className)} {...props} />
    </FieldShell>
  )
}

export function Select({ label, error, hint, className, id, children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & FieldProps) {
  const generated = useId()
  const inputId = id ?? generated
  return (
    <FieldShell label={label} error={error} hint={hint} id={inputId}>
      <select id={inputId} className={cn(fieldClasses, 'appearance-auto pr-3', className)} {...props}>
        {children}
      </select>
    </FieldShell>
  )
}

export function Checkbox({ label, className, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: ReactNode }) {
  return (
    <label className={cn('flex min-h-11 cursor-pointer items-center gap-3', className)}>
      <input type="checkbox" className="size-5 accent-[var(--ink)]" {...props} />
      <span>{label}</span>
    </label>
  )
}

export function FormError({ children }: { children?: ReactNode }) {
  if (!children) return null
  return (
    <p role="alert" className="rounded-[10px] border border-warn px-4 py-3 text-sm font-medium text-warn">
      {children}
    </p>
  )
}

/* ── Sheet: bottom sheet on phones, dialog on desktop ─────── */

export function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(event) => event.target === ref.current && onClose()}
      aria-label={title}
      className={cn(
        'fixed m-0 mt-auto max-h-[90dvh] w-full max-w-none rounded-t-[20px] border border-line bg-surface p-0 text-ink',
        'nav:m-auto nav:max-w-lg nav:rounded-[14px]',
      )}
    >
      {open && (
        <div className="flex max-h-[90dvh] flex-col">
          <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
            <h2 className="type-display text-[26px]">{title}</h2>
            <button type="button" onClick={onClose} className="-mr-2 grid size-11 place-items-center rounded-full hover:bg-surface-2" aria-label="Close">
              <Icon name="x" />
            </button>
          </div>
          <div className="overflow-y-auto px-5 py-5">{children}</div>
          {footer && <div className="border-t border-line px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</div>}
        </div>
      )}
    </dialog>
  )
}

/* ── Feedback ─────────────────────────────────────────────── */

export function Loading({ label = 'Loading' }: { label?: string }) {
  return (
    <p className="py-16 text-center text-muted" role="status">
      {label}…
    </p>
  )
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="rounded-[14px] border border-dashed border-line px-5 py-10 text-center text-muted">{children}</p>
}
