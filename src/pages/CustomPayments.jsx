import { useMemo, useState } from 'react'
import {
  RiAddLine, RiArrowLeftDownLine, RiArrowRightUpLine, RiCloseLine, RiDeleteBinLine, RiFileCopyLine, RiGroupLine, RiHandCoinLine, RiPencilLine, RiWallet3Line,
} from '@remixicon/react'
import { useStore } from '../store/StoreContext'
import { PageHeader, Card, StatCard, StatGroup, Avatar, Badge, Modal, Field, Input, Textarea, Select, EmptyState, useConfirm } from '../components/ui'
import { money, fmtDate, todayISO } from '../lib/format'

import { Button, IconButton, RadioCard, RadioGroup, SegmentedControl, SegmentedControlItem, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@windesign-ds/react'

// Add / edit a single ledger entry (given out or received back)
function PaymentModal({ open, onClose, personName, initial, defaultType }) {
  const { addPayment, updatePayment } = useStore()
  const editing = !!initial?.id
  const blank = { type: defaultType || 'given', date: todayISO(), amount: '', note: '' }
  const [f, setF] = useState(editing ? initial : blank)
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }))
  const submit = () => {
    if (!f.amount) return
    if (editing) updatePayment(initial.id, { type: f.type, date: f.date, amount: f.amount, note: f.note })
    else addPayment({ personId: initial.personId, type: f.type, date: f.date, amount: f.amount, note: f.note })
    onClose()
  }
  return (
    <Modal open={open} onClose={onClose} title={`${editing ? 'Edit' : 'Add'} entry — ${personName}`} size="sm"
      footer={<><Button onPress={onClose} variant='secondary'>Cancel</Button><Button onPress={submit}>{editing ? 'Save' : 'Add Entry'}</Button></>}>
      <SegmentedControl aria-label="Entry type" className="mb-4 w-full" selectedKeys={[f.type]} onSelectionChange={(k) => { const v = [...k][0]; if (v) set('type', v) }}>
        <SegmentedControlItem id="given" className="flex-1">Paid / Given</SegmentedControlItem>
        <SegmentedControlItem id="received" className="flex-1">Got Back</SegmentedControlItem>
      </SegmentedControl>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Date"><Input type="date" value={f.date} onChange={(e) => set('date', e.target.value)} /></Field>
        <Field label="Amount (₹)"><Input type="number" value={f.amount} onChange={(e) => set('amount', e.target.value)} autoFocus /></Field>
      </div>
      <Field label="Note (optional)" className="mt-3"><Input value={f.note} onChange={(e) => set('note', e.target.value)} placeholder="e.g. April retainer" /></Field>
    </Modal>
  );
}

function DuplicateModal({ open, onClose, payment }) {
  const { duplicatePayment } = useStore()
  const [months, setMonths] = useState(3)
  if (!payment) return null
  return (
    <Modal open={open} onClose={onClose} title="Duplicate for coming months" size="sm"
      footer={<><Button onPress={onClose} variant='secondary'>Cancel</Button><Button leadingIcon={RiFileCopyLine} onPress={() => { duplicatePayment(payment.id, Number(months) || 1); onClose() }}>Create {months} entries</Button></>}>
      <p className="mb-4 text-body-sm text-fg-secondary">Creates copies of <b>{money(payment.amount)}</b> for the next months (from {fmtDate(payment.date)}), same amount. You can edit any amount afterwards.</p>
      <Field label="Number of following months"><Input type="number" min="1" max="36" value={months} onChange={(e) => setMonths(e.target.value)} /></Field>
    </Modal>
  );
}

function AddPersonModal({ open, onClose }) {
  const { addPerson } = useStore()
  const [name, setName] = useState('')
  const [note, setNote] = useState('')
  const submit = () => { if (!name.trim()) return; addPerson(name, note); setName(''); setNote(''); onClose() }
  return (
    <Modal open={open} onClose={onClose} title="Add Person" size="sm"
      footer={<><Button onPress={onClose} variant='secondary'>Cancel</Button><Button onPress={submit}>Add Person</Button></>}>
      <Field label="Name"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ramesh" autoFocus /></Field>
      <Field label="Note (optional)" className="mt-3"><Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="What this is for" /></Field>
    </Modal>
  );
}

export default function CustomPayments() {
  const { customPeople, customPayments, deletePerson, deletePayment } = useStore()
  const { confirm, node } = useConfirm()
  const [selectedId, setSelectedId] = useState(null)
  const [personModal, setPersonModal] = useState(false)
  const [payModal, setPayModal] = useState(null) // { personId } | { entry } | { defaultType }
  const [dupModal, setDupModal] = useState(null)

  // Per-person totals
  const totals = useMemo(() => {
    const m = {}
    customPeople.forEach((p) => (m[p.id] = { given: 0, received: 0, count: 0 }))
    customPayments.forEach((x) => {
      if (!m[x.personId]) return
      m[x.personId].count++
      if (x.type === 'received') m[x.personId].received += Number(x.amount || 0)
      else m[x.personId].given += Number(x.amount || 0)
    })
    Object.values(m).forEach((t) => (t.balance = t.given - t.received))
    return m
  }, [customPeople, customPayments])

  const grand = useMemo(() => {
    let given = 0, received = 0
    Object.values(totals).forEach((t) => { given += t.given; received += t.received })
    return { given, received, balance: given - received }
  }, [totals])

  const selected = customPeople.find((p) => p.id === selectedId) || customPeople[0] || null
  const ledger = customPayments
    .filter((x) => x.personId === selected?.id)
    .sort((a, b) => new Date(b.date) - new Date(a.date))
  const st = selected ? totals[selected.id] || { given: 0, received: 0, balance: 0 } : null

  const removePerson = async (p) => {
    if (await confirm({ title: 'Delete person?', message: `${p.name} and all their entries will be removed.`, danger: true, confirmText: 'Delete' })) {
      deletePerson(p.id)
      if (selectedId === p.id) setSelectedId(null)
    }
  }
  const removeEntry = async (x) => {
    if (await confirm({ title: 'Delete entry?', message: `${x.type === 'received' ? 'Received' : 'Given'} ${money(x.amount)} on ${fmtDate(x.date)}.`, danger: true, confirmText: 'Delete' })) deletePayment(x.id)
  }

  return (
    <div>
      {node}
      <PageHeader title="Custom Payments" subtitle="Track money you pay people & what you get back" icon={RiHandCoinLine}
        actions={<Button leadingIcon={RiAddLine} onPress={() => setPersonModal(true)}>Add Person</Button>} />

      <StatGroup className="mb-6">
        <StatCard label="People" value={customPeople.length} icon={RiGroupLine} tone="brand" />
        <StatCard label="Total Given" value={money(grand.given)} sub="Paid out" icon={RiArrowRightUpLine} tone="red" />
        <StatCard label="Total Got Back" value={money(grand.received)} sub="Received" icon={RiArrowLeftDownLine} tone="green" />
        <StatCard label="Net Outstanding" value={money(grand.balance)} sub="Given − Got back" icon={RiWallet3Line} tone={grand.balance >= 0 ? 'amber' : 'green'} />
      </StatGroup>

      {customPeople.length === 0 ? (
        <Card><EmptyState icon={RiHandCoinLine} title="No people yet" hint="Add a person, then log the payments you make to them and any amount you get back." action={<Button leadingIcon={RiAddLine} onPress={() => setPersonModal(true)}>Add Person</Button>} /></Card>
      ) : (
        <div className="grid lg:grid-cols-3 gap-4">
          {/* People list */}
          <RadioGroup aria-label="People" value={selected?.id ?? null} onChange={setSelectedId} className="flex flex-col gap-2">
            {customPeople.map((p) => {
              const t = totals[p.id] || { given: 0, received: 0, balance: 0 }
              return (
                <RadioCard
                  key={p.id}
                  value={p.id}
                  title={<span className="block truncate" title={p.name}>{p.name}</span>}
                  description={<span className="block truncate">Given {money(t.given)} · Got {money(t.received)}</span>}
                  extra={
                    <div className="shrink-0 text-end">
                      <p className={`text-body-sm-strong tabular-nums ${t.balance > 0 ? 'text-status-warning-text' : t.balance < 0 ? 'text-status-success-text' : 'text-fg-tertiary'}`}>{money(t.balance)}</p>
                      <p className="text-caption text-fg-tertiary">balance</p>
                    </div>
                  }
                />
              )
            })}
          </RadioGroup>

          {/* Ledger */}
          {selected && (
            <Card
              className="lg:col-span-2"
              title={selected.name}
              description={selected.note}
              action={
                <div className="flex gap-2">
                  <Button leadingIcon={RiArrowLeftDownLine} variant="secondary" size="sm" onPress={() => setPayModal({ personId: selected.id, defaultType: 'received' })}>Got Back</Button>
                  <Button leadingIcon={RiAddLine} size="sm" onPress={() => setPayModal({ personId: selected.id, defaultType: 'given' })}>Add Payment</Button>
                </div>
              }
              footer={<Button leadingIcon={RiDeleteBinLine} variant="danger" size="sm" onPress={() => removePerson(selected)}>Delete {selected.name}</Button>}
              panelClassName="overflow-hidden"
            >
              <div className="grid grid-cols-3 gap-px border-b border-line bg-line">
                {[['Given', st.given, 'text-fg-danger'], ['Got Back', st.received, 'text-status-success-text'], ['Balance', st.balance, 'text-status-warning-text']].map(([label, v, tone]) => (
                  <div key={label} className="min-w-0 bg-surface px-4 py-3">
                    <p className="truncate text-caption text-fg-tertiary">{label}</p>
                    <p className={`truncate text-body-md-strong tabular-nums ${tone}`} title={money(v)}>{money(v)}</p>
                  </div>
                ))}
              </div>

              {ledger.length === 0 ? (
                <EmptyState icon={RiWallet3Line} title="No entries yet" hint="Add a payment you made, then duplicate it across coming months." />
              ) : (
                <Table aria-label={`Payments with ${selected.name}`}>
                  <TableHeader>
                    <TableHead id="date" label="Date" isRowHeader />
                    <TableHead id="type" label="Type" />
                    <TableHead id="note" label="Note" />
                    <TableHead id="amount" label="Amount" className="text-end" />
                    <TableHead id="actions" label="Actions" hideLabel className="w-32" />
                  </TableHeader>
                  <TableBody items={ledger}>
                    {(x) => (
                      <TableRow id={x.id}>
                        <TableCell className="whitespace-nowrap">{fmtDate(x.date)}</TableCell>
                        <TableCell>{x.type === 'received' ? <Badge tone="Paid">Got Back</Badge> : <Badge tone="Overdue">Given</Badge>}</TableCell>
                        <TableCell><span className="block truncate text-fg-tertiary" title={x.note}>{x.note || '—'}</span></TableCell>
                        <TableCell className={`text-end tabular-nums text-body-sm-strong ${x.type === 'received' ? 'text-status-success-text' : 'text-fg-danger'}`}>{x.type === 'received' ? '+ ' : '− '}{money(x.amount)}</TableCell>
                        <TableCell>
                          <div className="flex justify-end gap-1">
                            {x.type === 'given' && <IconButton icon={RiFileCopyLine} variant="ghost" size="sm" aria-label="Duplicate for coming months" onPress={() => setDupModal(x)} />}
                            <IconButton icon={RiPencilLine} variant="ghost" size="sm" aria-label="Edit entry" onPress={() => setPayModal({ entry: x })} />
                            <IconButton icon={RiDeleteBinLine} variant="ghost" size="sm" aria-label="Delete entry" onPress={() => removeEntry(x)} />
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              )}
            </Card>
          )}
        </div>
      )}

      <AddPersonModal open={personModal} onClose={() => setPersonModal(false)} />
      <PaymentModal
        key={payModal?.entry?.id || payModal?.personId || 'none'}
        open={!!payModal}
        onClose={() => setPayModal(null)}
        personName={selected?.name || ''}
        defaultType={payModal?.defaultType}
        initial={payModal?.entry ? payModal.entry : payModal ? { personId: payModal.personId } : null}
      />
      <DuplicateModal open={!!dupModal} onClose={() => setDupModal(null)} payment={dupModal} />
    </div>
  );
}
