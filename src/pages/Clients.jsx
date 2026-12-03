import ClientEditor from '../components/ClientEditor'
import { useMemo, useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { RiAddLine, RiBuilding2Line, RiDownloadLine, RiGlobalLine } from '@remixicon/react'
import { useStore, toINR } from '../store/StoreContext'
import { PageHeader, Card, SearchInput, Modal, Field, Input, Select, Textarea, Avatar, EmptyState } from '../components/ui'
import { exportCSV } from '../lib/export'
import { money, compactMoney } from '../lib/format'
import { CURRENCIES } from '../lib/format'
import { uid } from '../lib/format'

import { Button } from '@windesign-ds/react'

export default function Clients() {
  const { clients, invoices } = useStore()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)

  const stats = useMemo(() => {
    const m = {}
    clients.forEach((c) => (m[c.id] = { revenue: 0, pending: 0, count: 0 }))
    invoices.forEach((i) => {
      if (!m[i.clientId]) return
      m[i.clientId].count++
      m[i.clientId].revenue += toINR(i.amountPaid, i.currency)
      if (['Sent', 'Viewed', 'Partially Paid', 'Overdue'].includes(i.status)) m[i.clientId].pending += toINR(i.total - i.amountPaid, i.currency)
    })
    return m
  }, [clients, invoices])

  const filtered = clients.filter((c) => !q || [c.company, c.name, c.email, c.country].join(' ').toLowerCase().includes(q.toLowerCase()))

  return (
    <div>
      <PageHeader title="Client Management" subtitle={`${clients.length} clients`} icon={RiBuilding2Line}
        actions={<>
          <Button
            leadingIcon={RiDownloadLine}
            onPress={() => exportCSV(clients, [{ key: 'company', label: 'Company' }, { key: 'name', label: 'Contact' }, { key: 'email', label: 'Email' }, { key: 'country', label: 'Country' }, { key: 'currency', label: 'Currency' }], 'clients.csv')}
            variant='secondary'>Export</Button>
          <Button leadingIcon={RiAddLine} onPress={() => setOpen(true)}>Add Client</Button>
        </>} />

      <div className="mb-4 max-w-md"><SearchInput value={q} onChange={setQ} placeholder="Search clients…" /></div>

      {filtered.length === 0 ? (
        <Card><EmptyState icon={RiBuilding2Line} title={q ? 'No clients match' : 'No clients yet'} action={<Button leadingIcon={RiAddLine} onPress={() => setOpen(true)}>Add Client</Button>} /></Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((c) => {
            const s = stats[c.id] || { revenue: 0, pending: 0, count: 0 }
            const name = c.company || c.name
            return (
              // The title link stretches over the whole card, so the card opens the client.
              <Card key={c.id} className="relative transition-colors duration-200 ease-in-out hover:bg-surface-hover motion-reduce:transition-none" panelClassName="overflow-hidden">
                <div className="flex min-w-0 items-center gap-3 p-4">
                  <Avatar name={name} size={40} />
                  <div className="min-w-0">
                    <RouterLink to={`/clients/${c.id}`} className="block truncate text-body-md-strong text-fg outline-none after:absolute after:inset-0 after:rounded-[inherit] focus-visible:after:outline-2 focus-visible:after:outline-focus" title={name}>{name}</RouterLink>
                    <p className="flex items-center gap-1 truncate text-caption text-fg-tertiary"><RiGlobalLine className="size-3 shrink-0" aria-hidden /> {c.country} · {c.currency}</p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-px border-t border-line bg-line">
                  {[['Invoices', s.count, 'text-fg'], ['Revenue', compactMoney(s.revenue), 'text-status-success-text'], ['Pending', compactMoney(s.pending), 'text-status-warning-text']].map(([label, value, tone]) => (
                    <div key={label} className="min-w-0 bg-surface px-3 py-2.5">
                      <p className="truncate text-caption text-fg-tertiary">{label}</p>
                      <p className={`truncate text-body-sm-strong tabular-nums ${tone}`} title={String(value)}>{value}</p>
                    </div>
                  ))}
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <ClientEditor open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
