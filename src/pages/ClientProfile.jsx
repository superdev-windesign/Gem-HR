import ClientEditor from '../components/ClientEditor'
import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { RiArrowLeftLine, RiBillLine, RiBuilding2Line, RiDeleteBinLine, RiEditLine, RiFileTextLine, RiGlobalLine, RiMailLine, RiMapPinLine, RiPhoneLine } from '@remixicon/react'
import { useStore, toINR } from '../store/StoreContext'
import { PageHeader, Card, Avatar, Badge, StatCard, StatGroup, EmptyState, useConfirm, Modal, Field, Input, Select, Textarea } from '../components/ui'
import { money, compactMoney, fmtDate } from '../lib/format'
import { CURRENCIES } from '../lib/format'

import { Button } from '@windesign-ds/react'

export default function ClientProfile() {
  const { id } = useParams()
  const nav = useNavigate()
  const { clients, invoices, deleteClient } = useStore()
  const { confirm, node } = useConfirm()
  const [edit, setEdit] = useState(false)
  const client = clients.find((c) => c.id === id)
  if (!client) return <Card><EmptyState title="Client not found" action={<Button onPress={() => nav('/clients')}>Back to clients</Button>} /></Card>

  const clientInvoices = invoices.filter((i) => i.clientId === id).sort((a, b) => new Date(b.date) - new Date(a.date))
  const revenue = clientInvoices.reduce((s, i) => s + toINR(i.amountPaid, i.currency), 0)
  const pending = clientInvoices.filter((i) => ['Sent', 'Viewed', 'Partially Paid', 'Overdue'].includes(i.status)).reduce((s, i) => s + toINR(i.total - i.amountPaid, i.currency), 0)

  const remove = async () => {
    if (await confirm({ title: 'Delete client?', message: `${client.company} will be removed. Existing invoices keep their saved customer details.`, danger: true, confirmText: 'Delete' })) {
      deleteClient(id); nav('/clients')
    }
  }

  return (
    <div>
      {node}
      <Button
        leadingIcon={RiArrowLeftLine}
        onPress={() => nav('/clients')}
        variant='tertiary'
        className='mb-3 -ml-2'>Back to Clients</Button>

      <Card className="mb-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <Avatar name={client.company || client.name} size={64} />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-title-lg-strong text-fg" title={client.company || client.name}>{client.company || client.name}</h1>
            <p className="truncate text-body-sm text-fg-tertiary">{client.name} · {client.country} · {client.currency}</p>
          </div>
          <div className="flex gap-2">
            <Button
              leadingIcon={RiEditLine}
              onPress={() => setEdit(true)}
              variant='secondary'>Edit</Button>
            <Button leadingIcon={RiBillLine} onPress={() => nav(`/invoices?client=${id}`)}>New Invoice</Button>
          </div>
        </div>
      </Card>

      <StatGroup className="mb-4" cols="grid-cols-1 sm:grid-cols-3">
        <StatCard label="Total Revenue" value={compactMoney(revenue)} sub="Collected (INR equiv.)" icon={RiBillLine} tone="green" />
        <StatCard label="Pending Payments" value={compactMoney(pending)} sub="Outstanding" icon={RiFileTextLine} tone="amber" />
        <StatCard label="Total Invoices" value={clientInvoices.length} icon={RiBillLine} tone="brand" />
      </StatGroup>

      <div className="grid lg:grid-cols-3 gap-4">
        <Card title="Client information">
          <div className="flex flex-col gap-2 text-body-sm">
            <p className="flex items-center gap-2 text-fg-secondary"><RiMailLine className="size-3.5 shrink-0 text-fg-tertiary" aria-hidden /> {client.email || '—'}</p>
            <p className="flex items-center gap-2 text-fg-secondary"><RiPhoneLine className="size-3.5 shrink-0 text-fg-tertiary" aria-hidden /> {client.phone || '—'}</p>
            <p className="flex items-center gap-2 text-fg-secondary"><RiGlobalLine className="size-3.5 shrink-0 text-fg-tertiary" aria-hidden /> {client.website || '—'}</p>
            <p className="flex items-center gap-2 text-fg-secondary"><RiMapPinLine className="size-3.5 shrink-0 text-fg-tertiary" aria-hidden /> {client.address || '—'}</p>
            <p className="flex items-center gap-2 text-fg-secondary"><RiBuilding2Line className="size-3.5 shrink-0 text-fg-tertiary" aria-hidden /> {client.gst || client.taxNumber || '—'}</p>
          </div>
          {client.notes && <p className="mt-4 rounded-control-md bg-muted p-3 text-body-sm text-fg-secondary">{client.notes}</p>}
          <Button
            leadingIcon={RiDeleteBinLine}
            onPress={remove}
            variant='danger'
            size='sm'
            className='mt-4'>Delete client</Button>
        </Card>

        <Card className="lg:col-span-2" title="Invoice history & payment timeline" panelClassName="overflow-hidden">
          {clientInvoices.length === 0 ? <EmptyState icon={RiBillLine} title="No invoices yet" /> : (
            <ul className="divide-y divide-line">
              {clientInvoices.map((i) => (
                <li key={i.id}>
                  <Link to={`/invoices?focus=${i.id}`} className="flex items-center justify-between gap-3 px-4 py-3 outline-none transition-colors duration-200 ease-in-out hover:bg-surface-hover focus-visible:bg-surface-hover motion-reduce:transition-none">
                    <div className="min-w-0"><p className="truncate text-body-sm-strong text-fg">{i.number}</p><p className="truncate text-caption text-fg-tertiary">{fmtDate(i.date)} · due {fmtDate(i.dueDate)}</p></div>
                    <div className="flex shrink-0 flex-col items-end gap-1"><p className="text-body-sm-strong tabular-nums text-fg">{money(i.total, i.currency)}</p><Badge>{i.status}</Badge></div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <ClientEditor open={edit} onClose={() => setEdit(false)} client={client} />
    </div>
  );
}
