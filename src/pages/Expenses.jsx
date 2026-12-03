import { useMemo, useState } from 'react'
import { RiAddLine, RiArrowRightDownLine, RiBankCardLine, RiDeleteBinLine, RiDownloadLine, RiPencilLine, RiPriceTag3Line, RiRepeatLine } from '@remixicon/react'
import { useStore } from '../store/StoreContext'
import { PageHeader, Card, StatCard, StatGroup, SearchInput, Select, Modal, Field, Input, Textarea, Badge, EmptyState, Tabs, useConfirm } from '../components/ui'
import { BarTrend, Donut } from '../components/Charts'
import { money, compactMoney, fmtDate, todayISO, monthKey, monthLabel, uid } from '../lib/format'
import { exportCSV, exportExcel } from '../lib/export'

import { Button, ComboBox, ComboBoxItem, IconButton, ProgressBar, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@windesign-ds/react'

const CATEGORIES = {
  Office: ['Rent', 'Electricity', 'Water', 'Broadband', 'Internet', 'Maintenance'],
  'Software & SaaS': ['Framer', 'Figma', 'Cursor', 'Claude', 'ChatGPT', 'Hosting', 'Domain', 'Cloud Services'],
  Employee: ['Salary', 'Stipend', 'Bonus', 'Training', 'Recruitment'],
  Travel: ['Petrol', 'Fuel', 'Cab', 'Flight', 'Hotel', 'Food'],
  Marketing: ['Ads', 'Events', 'Sponsorship', 'Influencer Marketing'],
  'Legal & Accounting': ['CA', 'Lawyer', 'Compliance'],
  Equipment: ['Laptop', 'Monitor', 'Furniture', 'Accessories'],
  Miscellaneous: ['Custom'],
}
const PAYMENT_METHODS = ['Bank Transfer', 'NEFT', 'UPI', 'Credit Card', 'Cash', 'Cheque']
const RECURRING = ['None', 'Monthly', 'Quarterly', 'Yearly']

function ExpenseModal({ open, onClose, expense }) {
  const { saveExpense } = useStore()
  const blank = { id: uid('exp'), date: todayISO(), category: 'Office', name: '', vendor: '', amount: '', paymentMethod: 'Bank Transfer', notes: '', recurring: 'None' }
  const [form, setForm] = useState(expense || blank)
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const submit = () => { if (!form.name || !form.amount) return; saveExpense({ ...form, amount: Number(form.amount) }); onClose() }
  return (
    <Modal open={open} onClose={onClose} title={expense ? 'Edit Expense' : 'Add Expense'} size="lg"
      footer={<><Button onPress={onClose} variant='secondary'>Cancel</Button><Button onPress={submit}>Save Expense</Button></>}>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Expense Date"><Input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} /></Field>
        <Field label="Category"><Select value={form.category} onChange={(e) => set('category', e.target.value)}>{Object.keys(CATEGORIES).map((c) => <option key={c}>{c}</option>)}</Select></Field>
        <ComboBox label="Expense Name" isRequired allowsCustomValue menuTrigger="focus" inputValue={form.name} onInputChange={(v) => set('name', v)} placeholder="e.g. Figma Organization">
          {(CATEGORIES[form.category] || []).map((s) => <ComboBoxItem key={s} id={s}>{s}</ComboBoxItem>)}
        </ComboBox>
        <Field label="Vendor"><Input value={form.vendor} onChange={(e) => set('vendor', e.target.value)} /></Field>
        <Field label="Amount (₹) *"><Input type="number" value={form.amount} onChange={(e) => set('amount', e.target.value)} /></Field>
        <Field label="Payment Method"><Select value={form.paymentMethod} onChange={(e) => set('paymentMethod', e.target.value)}>{PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}</Select></Field>
        <Field label="Recurring"><Select value={form.recurring} onChange={(e) => set('recurring', e.target.value)}>{RECURRING.map((r) => <option key={r}>{r}</option>)}</Select></Field>
      </div>
      <Field label="Notes" className="mt-4"><Textarea value={form.notes} onChange={(e) => set('notes', e.target.value)} /></Field>
    </Modal>
  );
}

export default function Expenses() {
  const { expenses, saveExpense, deleteExpense } = useStore()
  const { confirm, node } = useConfirm()
  const [tab, setTab] = useState('ledger')
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('All')
  const [range, setRange] = useState('all')
  const [modal, setModal] = useState({ open: false, expense: null })

  const filtered = useMemo(() => {
    const now = new Date()
    return expenses
      .filter((e) => {
        if (cat !== 'All' && e.category !== cat) return false
        if (q && ![e.name, e.category, e.vendor].join(' ').toLowerCase().includes(q.toLowerCase())) return false
        if (range !== 'all') {
          const days = range === '30' ? 30 : range === '90' ? 90 : 365
          if (new Date(e.date) < new Date(now.getTime() - days * 864e5)) return false
        }
        return true
      })
      .sort((a, b) => new Date(b.date) - new Date(a.date))
  }, [expenses, q, cat, range])

  const total = filtered.reduce((s, e) => s + Number(e.amount), 0)
  const thisMonth = expenses.filter((e) => monthKey(e.date) === monthKey(new Date())).reduce((s, e) => s + Number(e.amount), 0)
  const recurringTotal = expenses.filter((e) => e.recurring && e.recurring !== 'None').reduce((s, e) => s + Number(e.amount), 0)

  const byMonth = useMemo(() => {
    const m = {}
    expenses.forEach((e) => { m[monthKey(e.date)] = (m[monthKey(e.date)] || 0) + Number(e.amount) })
    const out = []
    for (let i = 11; i >= 0; i--) { const d = new Date(); d.setMonth(d.getMonth() - i); const k = monthKey(d); out.push({ month: k, expense: Math.round(m[k] || 0) }) }
    return out
  }, [expenses])

  const byCategory = useMemo(() => {
    const m = {}
    expenses.forEach((e) => { m[e.category] = (m[e.category] || 0) + Number(e.amount) })
    return Object.entries(m).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value)
  }, [expenses])

  const byVendor = useMemo(() => {
    const m = {}
    expenses.forEach((e) => { if (e.vendor) m[e.vendor] = (m[e.vendor] || 0) + Number(e.amount) })
    return Object.entries(m).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 8)
  }, [expenses])

  const recurring = expenses.filter((e) => e.recurring && e.recurring !== 'None')
  const cols = [{ key: 'date', label: 'Date' }, { key: 'name', label: 'Name' }, { key: 'category', label: 'Category' }, { key: 'vendor', label: 'Vendor' }, { key: 'amount', label: 'Amount' }, { key: 'paymentMethod', label: 'Method' }]

  const remove = async (e) => { if (await confirm({ title: 'Delete expense?', message: e.name, danger: true, confirmText: 'Delete' })) deleteExpense(e.id) }

  return (
    <div>
      {node}
      <PageHeader title="Expense Management" subtitle="Track spend, recurring costs & analytics" icon={RiBankCardLine}
        actions={<>
          <Button
            leadingIcon={RiDownloadLine}
            onPress={() => exportExcel(filtered, cols, 'expenses.xls', 'Expenses')}
            variant='secondary'>Excel</Button>
          <Button leadingIcon={RiAddLine} onPress={() => setModal({ open: true, expense: null })}>Add Expense</Button>
        </>} />

      <StatGroup className="mb-6">
        <StatCard label="Total (Filtered)" value={compactMoney(total)} sub={`${filtered.length} entries`} icon={RiArrowRightDownLine} tone="red" />
        <StatCard label="This Month" value={compactMoney(thisMonth)} icon={RiBankCardLine} tone="amber" />
        <StatCard label="Recurring / cycle" value={compactMoney(recurringTotal)} sub={`${recurring.length} subscriptions`} icon={RiRepeatLine} tone="violet" />
        <StatCard label="Categories" value={byCategory.length} icon={RiPriceTag3Line} tone="brand" />
      </StatGroup>

      <div className="mb-4"><Tabs active={tab} onChange={setTab} tabs={[
        { value: 'ledger', label: 'Expense Ledger' }, { value: 'recurring', label: `Recurring (${recurring.length})` }, { value: 'analytics', label: 'Analytics' },
      ]} /></div>

      {tab === 'ledger' && (
        <Card
          toolbar={
            <div className="grid w-full gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
              <SearchInput value={q} onChange={setQ} placeholder="Search expenses…" />
              <Select aria-label="Category" value={cat} onChange={(e) => setCat(e.target.value)}><option value="All">All categories</option>{Object.keys(CATEGORIES).map((c) => <option key={c}>{c}</option>)}</Select>
              <Select aria-label="Period" value={range} onChange={(e) => setRange(e.target.value)}><option value="all">All time</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="365">Last year</option></Select>
              <Button leadingIcon={RiDownloadLine} variant="secondary" onPress={() => exportCSV(filtered, cols, 'expenses.csv')}>CSV</Button>
            </div>
          }
          panelClassName="overflow-hidden"
        >
          {filtered.length === 0 ? <EmptyState icon={RiBankCardLine} title="No expenses found" action={<Button leadingIcon={RiAddLine} onPress={() => setModal({ open: true, expense: null })}>Add Expense</Button>} /> : (
            <Table aria-label="Expenses">
              <TableHeader>
                <TableHead id="date" label="Date" />
                <TableHead id="name" label="Expense" isRowHeader />
                <TableHead id="category" label="Category" />
                <TableHead id="vendor" label="Vendor" />
                <TableHead id="method" label="Method" />
                <TableHead id="amount" label="Amount" className="text-end" />
                <TableHead id="actions" label="Actions" hideLabel className="w-24" />
              </TableHeader>
              <TableBody items={filtered}>
                {(e) => (
                  <TableRow id={e.id}>
                    <TableCell className="whitespace-nowrap text-fg-tertiary">{fmtDate(e.date)}</TableCell>
                    <TableCell textValue={e.name}>
                      <span className="flex min-w-0 items-center gap-1.5">
                        <span className="truncate text-body-sm-strong text-fg" title={e.name}>{e.name}</span>
                        {e.recurring !== 'None' && <RiRepeatLine className="size-3.5 shrink-0 text-accent-600" aria-label="Recurring" />}
                      </span>
                    </TableCell>
                    <TableCell><Badge tone="Draft">{e.category}</Badge></TableCell>
                    <TableCell><span className="block truncate" title={e.vendor}>{e.vendor || '—'}</span></TableCell>
                    <TableCell className="text-fg-tertiary">{e.paymentMethod}</TableCell>
                    <TableCell className="text-end tabular-nums text-body-sm-strong text-fg-danger">− {money(e.amount)}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <IconButton icon={RiPencilLine} variant="ghost" size="sm" aria-label={`Edit ${e.name}`} onPress={() => setModal({ open: true, expense: e })} />
                        <IconButton icon={RiDeleteBinLine} variant="ghost" size="sm" aria-label={`Delete ${e.name}`} onPress={() => remove(e)} />
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </Card>
      )}

      {tab === 'recurring' && (
        recurring.length === 0 ? <Card><EmptyState icon={RiRepeatLine} title="No recurring expenses" hint="Mark an expense as Monthly, Quarterly or Yearly to track subscriptions." /></Card> : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {recurring.map((e) => (
              <Card key={e.id} title={e.name} description={`${e.vendor || '—'} · ${e.category}`} action={<Badge tone="Intern">{e.recurring}</Badge>} panelClassName="p-4">
                <p className="truncate text-title-lg-strong tabular-nums text-fg">{money(e.amount)}</p>
                <p className="text-caption text-fg-tertiary">per {e.recurring.toLowerCase().replace('ly', '')} · next {fmtDate(new Date(Date.now() + 30 * 864e5))}</p>
              </Card>
            ))}
          </div>
        )
      )}

      {tab === 'analytics' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="lg:col-span-2" title="Monthly expense trend" panelClassName="p-4"><BarTrend data={byMonth} keys={[{ key: 'expense', label: 'Expense', tone: 'danger' }]} height={260} /></Card>
          <Card title="By category" panelClassName="p-4"><Donut data={byCategory} height={260} /></Card>
          <Card title="Top vendors" panelClassName="flex flex-col gap-4 p-4">
            {byVendor.length === 0 && <EmptyState title="No vendors yet" hint="Add a vendor to an expense to see it here." />}
            {byVendor.map((v) => (
              <ProgressBar key={v.name} label={<span className="block truncate" title={v.name}>{v.name}</span>} value={v.value} maxValue={byVendor[0].value} showValue valueLabel={money(v.value)} />
            ))}
          </Card>
        </div>
      )}

      <ExpenseModal open={modal.open} expense={modal.expense} onClose={() => setModal({ open: false, expense: null })} />
    </div>
  );
}
