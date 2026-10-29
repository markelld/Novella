import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Icon } from '../../components/Icon'
import { Card, Eyebrow } from '../../components/ui'
import { methodSteps } from '../../lib/labels'

export function Breadcrumb({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="no-print mb-6 text-sm">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-muted">
        {items.map((item, index) => (
          <li key={item.label} className="flex items-center gap-2">
            {index > 0 && <span aria-hidden="true">/</span>}
            {item.to ? (
              <Link to={item.to} className="underline-offset-4 hover:text-ink hover:underline">
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-ink">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}

export function RecipeHeader({ eyebrow, name, description }: { eyebrow: ReactNode; name: string; description?: string | null }) {
  return (
    <header className="mb-8">
      <Eyebrow className="mb-3">{eyebrow}</Eyebrow>
      <h1 className="type-display text-[52px] break-words nav:text-[88px]">{name}</h1>
      {description && <p className="mt-4 max-w-2xl text-[18px] whitespace-pre-line text-muted italic">{description}</p>}
    </header>
  )
}

export function MethodSteps({ instructions }: { instructions?: string | null }) {
  const steps = methodSteps(instructions)
  if (steps.length === 0) return null
  return (
    <ol className="flex flex-col gap-3">
      {steps.map((step, index) => (
        <li key={index} className="flex gap-4">
          <span className="type-display w-6 shrink-0 text-[22px] text-muted" aria-hidden="true">
            {index + 1}
          </span>
          <span className="pt-0.5 text-[17px]">{step}</span>
        </li>
      ))}
    </ol>
  )
}

export function NotesBox({ children }: { children?: ReactNode }) {
  if (!children) return null
  return (
    <div className="rounded-[14px] border border-dashed border-line px-5 py-4">
      <Eyebrow className="mb-1">Notes</Eyebrow>
      <p className="whitespace-pre-line">{children}</p>
    </div>
  )
}

export function LinkList({ title, items }: { title: string; items: { id: string; slug: string; name: string; meta?: string }[] }) {
  if (items.length === 0) return null
  return (
    <Card className="p-0">
      <Eyebrow className="px-5 pt-4 pb-2">{title}</Eyebrow>
      <ul>
        {items.map((item) => (
          <li key={item.id} className="border-t border-line first:border-t-0">
            <Link to={`/recipes/${item.slug}`} className="flex min-h-14 items-center justify-between gap-3 px-5 py-3 hover:bg-surface-2">
              <span>
                <span className="block font-bold">{item.name}</span>
                {item.meta && <span className="block text-sm text-muted">{item.meta}</span>}
              </span>
              <Icon name="arrowRight" size={18} className="shrink-0 text-muted" />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  )
}

export function InventoryList({ items }: { items: { id: string; name: string; location?: string | null }[] }) {
  return (
    <Card className="p-0">
      <Eyebrow className="px-5 pt-4 pb-2">Pulls from inventory</Eyebrow>
      {items.length === 0 ? (
        <p className="px-5 pb-4 text-sm text-muted">No inventory items linked yet.</p>
      ) : (
        <ul>
          {items.map((item) => (
            <li key={item.id} className="flex min-h-12 items-center justify-between gap-3 border-t border-line px-5 py-2.5">
              <span className="font-medium">{item.name}</span>
              {item.location && <span className="text-sm text-muted">{item.location}</span>}
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
