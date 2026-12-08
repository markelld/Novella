import { useQuery } from '@apollo/client/react'
import { Icon } from '../../components/Icon'
import { Button, EmptyState, Loading, PageTitle } from '../../components/ui'
import { graphql } from '../../gql'
import { formatCount, UNIT_LABEL } from './shared'

const OrderSheetDocument = graphql(`
  query OrderSheet {
    orderSheet {
      vendor
      lines {
        suggestedOrder
        item {
          id
          name
          unit
          par
          onHand
        }
      }
    }
  }
`)

export default function OrderSheetPage() {
  const { data, loading } = useQuery(OrderSheetDocument, { fetchPolicy: 'network-only' })
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })

  return (
    <>
      <PageTitle
        eyebrow={`Order sheet · ${today}`}
        actions={
          <Button variant="secondary" size="sm" onClick={() => window.print()} className="no-print">
            <Icon name="printer" size={18} /> Print
          </Button>
        }
      >
        Order sheet
      </PageTitle>

      {loading && !data ? (
        <Loading />
      ) : !data?.orderSheet.length ? (
        <EmptyState>Nothing is below par. Nice.</EmptyState>
      ) : (
        <div className="flex flex-col gap-8">
          {data.orderSheet.map((group) => (
            <section key={group.vendor} className="break-inside-avoid">
              <h2 className="type-display mb-3 text-[28px]">{group.vendor}</h2>
              <div className="overflow-x-auto rounded-[14px] border border-line">
                <table className="w-full min-w-[480px] text-left">
                  <thead className="bg-surface">
                    <tr className="eyebrow">
                      <th scope="col" className="px-4 py-3">Item</th>
                      <th scope="col" className="px-4 py-3 text-right">In stock</th>
                      <th scope="col" className="px-4 py-3 text-right">Par</th>
                      <th scope="col" className="px-4 py-3 text-right">Order</th>
                    </tr>
                  </thead>
                  <tbody>
                    {group.lines.map((line) => (
                      <tr key={line.item.id} className="border-t border-line">
                        <th scope="row" className="px-4 py-3 font-bold">{line.item.name}</th>
                        <td className="px-4 py-3 text-right tabular-nums">{formatCount(line.item.onHand)}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{formatCount(line.item.par)}</td>
                        <td className="px-4 py-3 text-right">
                          <span className="type-display text-[22px]">{formatCount(line.suggestedOrder)}</span>{' '}
                          <span className="text-sm text-muted">{UNIT_LABEL[line.item.unit]}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  )
}
