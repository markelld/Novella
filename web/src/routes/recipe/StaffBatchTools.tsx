import { useMutation } from '@apollo/client/react'
import { useState, type FormEvent } from 'react'
import { Icon } from '../../components/Icon'
import { Button, Card, Eyebrow, FormError, Input, Sheet, Textarea } from '../../components/ui'
import { graphql } from '../../gql'
import { useMe } from '../../lib/auth'
import { formatDate } from '../inventory/shared'
import type { Build, Recipe, StaffRecipe } from './queries'

const LogBatchMutation = graphql(`
  mutation LogBatch($buildId: ID!, $cocktails: Int, $multiplier: Float, $note: String) {
    logBatch(buildId: $buildId, cocktails: $cocktails, multiplier: $multiplier, note: $note) {
      batchLog {
        id
      }
      errors {
        field
        message
      }
    }
  }
`)

type Log = StaffRecipe['batchLogs'][number]

function logSize(log: Pick<Log, 'label' | 'cocktails' | 'multiplier'>) {
  const amount = log.cocktails ? `${log.cocktails} cocktails` : log.multiplier && log.multiplier !== 1 ? `${log.multiplier}×` : null
  return [log.label, amount].filter(Boolean).join(' · ')
}

/** Staff only: log a batch made, print a bottle label, recent logs. */
export function StaffBatchTools({ recipe, build, staff }: { recipe: Recipe; build: Build; staff: StaffRecipe }) {
  const { me } = useMe()
  const [logging, setLogging] = useState(false)

  const printLabel = () => {
    const root = document.documentElement
    root.classList.add('print-label-mode')
    window.addEventListener('afterprint', () => root.classList.remove('print-label-mode'), { once: true })
    window.print()
  }

  return (
    <>
      <Card className="no-print flex flex-col gap-3">
        <Eyebrow>Made a batch?</Eyebrow>
        <Button onClick={() => setLogging(true)}>
          <Icon name="check" size={18} /> Log a batch made
        </Button>
        <Button variant="secondary" onClick={printLabel}>
          <Icon name="printer" size={18} /> Print bottle label
        </Button>
      </Card>

      <Card className="no-print p-0">
        <Eyebrow className="px-5 pt-4 pb-2">Recent batches</Eyebrow>
        {staff.batchLogs.length === 0 ? (
          <p className="px-5 pb-4 text-sm text-muted">Nothing logged yet.</p>
        ) : (
          <ul>
            {staff.batchLogs.map((log) => (
              <li key={log.id} className="border-t border-line px-5 py-3">
                <p className="font-bold">{logSize(log)}</p>
                <p className="text-sm text-muted">
                  {formatDate(log.createdAt)} · {log.user.name}
                </p>
                {log.note && <p className="mt-1 text-sm">{log.note}</p>}
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* Bottle label: only visible when printing via "Print bottle label". */}
      <div className="print-label hidden w-[3.5in] border-2 border-black p-4 text-black">
        <p className="type-display text-[28px]">{recipe.name}</p>
        <p className="mt-2 text-[14px]">{logSize({ label: build.label, cocktails: build.yieldCount, multiplier: null })}</p>
        <div className="mt-3 grid grid-cols-2 gap-2 border-t border-black pt-2 text-[13px]">
          <p>
            Made <strong>{new Date().toLocaleDateString()}</strong>
          </p>
          <p>
            By <strong>{me?.initials}</strong>
          </p>
          {recipe.shelfLife && (
            <p className="col-span-2">
              Keeps <strong>{recipe.shelfLife}</strong>
            </p>
          )}
        </div>
      </div>

      <Sheet open={logging} onClose={() => setLogging(false)} title="Log a batch">
        {logging && <LogBatchForm build={build} onDone={() => setLogging(false)} />}
      </Sheet>
    </>
  )
}

function LogBatchForm({ build, onDone }: { build: Build; onDone: () => void }) {
  const [logBatch, { loading }] = useMutation(LogBatchMutation, { refetchQueries: ['RecipeStaff'] })
  const [error, setError] = useState<string | null>(null)

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const number = (name: string) => (form.get(name) ? Number(form.get(name)) : null)
    try {
      const result = (
        await logBatch({
          variables: {
            buildId: build.id,
            cocktails: build.yieldCount ? number('cocktails') : null,
            multiplier: build.yieldCount ? null : number('multiplier'),
            note: String(form.get('note') ?? '') || null,
          },
        })
      ).data?.logBatch
      if (result?.batchLog) onDone()
      else setError(result?.errors[0]?.message ?? "Couldn't log the batch.")
    } catch {
      setError("Couldn't reach the server. Try again.")
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <FormError>{error}</FormError>
      <p>
        Size: <strong>{build.label ?? 'Batch'}</strong>
      </p>
      {build.yieldCount ? (
        <Input label="Cocktails" name="cocktails" type="number" inputMode="numeric" min={1} defaultValue={build.yieldCount} />
      ) : (
        <Input label="Multiplier" name="multiplier" type="number" inputMode="decimal" min={0.25} step={0.25} defaultValue={1} />
      )}
      <Textarea label="Note (optional)" name="note" placeholder="e.g. used the last of the Campari" />
      <Button type="submit" disabled={loading}>
        {loading ? 'Saving…' : 'Log it'}
      </Button>
    </form>
  )
}
