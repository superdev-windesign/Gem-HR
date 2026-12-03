import { useState } from 'react'
import { FileTrigger } from 'react-aria-components'
import {
  RiArrowGoBackLine, RiDeleteBinLine, RiFileCodeLine,
  RiMoonLine, RiSave3Line, RiSettings3Line, RiSunLine, RiUploadLine,
} from '@remixicon/react'
import { useStore } from '../store/StoreContext'
import { PageHeader, Card, Field, Input, Select, Textarea, Tabs, Badge, useConfirm } from '../components/ui'
import { useTheme } from '../store/ThemeContext'
import { exportJSON } from '../lib/export'
import { CURRENCIES } from '../lib/format'

import { Alert, Button, IconButton, SegmentedControl, SegmentedControlItem } from '@windesign-ds/react'

const ROLES = [
  { role: 'Admin', perms: 'Full access to all modules, settings, backups & user management.' },
  { role: 'HR', perms: 'Employees, payroll, documents & promotions.' },
  { role: 'Finance', perms: 'Invoices, expenses, payroll & finance dashboard.' },
  { role: 'Manager', perms: 'View team, approve expenses, read reports.' },
  { role: 'Employee', perms: 'View own profile, payslips & documents.' },
]

export default function SettingsPage() {
  const { db, settings, updateSettings, restore, resetAll, clearAll } = useStore()
  const { theme, setTheme } = useTheme()
  const { confirm, node } = useConfirm()
  const [tab, setTab] = useState('company')
  const [company, setCompany] = useState(settings.company)
  const [defaults, setDefaults] = useState(settings.defaults)
  const [saved, setSaved] = useState(false)
  const [restoreError, setRestoreError] = useState('')

  const setC = (k, v) => setCompany((c) => ({ ...c, [k]: v }))
  const setBank = (k, v) => setCompany((c) => ({ ...c, bank: { ...(c.bank || {}), [k]: v } }))
  const save = () => { updateSettings({ company, defaults }); setSaved(true); setTimeout(() => setSaved(false), 1800) }

  const readImage = (files, key) => {
    const file = files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setC(key, reader.result)
    reader.readAsDataURL(file)
  }

  const backup = () => exportJSON({ ...db, _exportedAt: new Date().toISOString(), _app: 'Windesign OS' }, `windesign-backup-${new Date().toISOString().slice(0, 10)}.json`)

  const onRestore = async (files) => {
    const file = files?.[0]
    if (!file) return
    setRestoreError('')
    const text = await file.text()
    try {
      const data = JSON.parse(text)
      if (!data.employees || !data.settings) throw new Error('Invalid backup file')
      if (await confirm({ title: 'Restore backup?', message: 'This replaces ALL current data with the backup contents. This cannot be undone.', danger: true, confirmText: 'Restore' })) {
        const { _exportedAt, _app, ...clean } = data
        restore(clean)
      }
    } catch (err) {
      setRestoreError('Could not restore: ' + err.message)
    }
  }

  const reset = async () => {
    if (await confirm({ title: 'Reset all data?', message: 'Everything will be wiped and replaced with fresh demo data.', danger: true, confirmText: 'Reset' })) resetAll()
  }

  const clear = async () => {
    if (await confirm({ title: 'Clear all records?', message: 'Removes every employee, client, invoice and expense. Company settings are kept. This cannot be undone.', danger: true, confirmText: 'Clear All' })) clearAll()
  }

  return (
    <div>
      {node}
      <PageHeader title="Settings" subtitle="Configure your workspace" icon={RiSettings3Line}
        actions={<Button leadingIcon={RiSave3Line} onPress={save}>{saved ? 'Saved!' : 'Save Changes'}</Button>} />

      <div className="mb-4"><Tabs active={tab} onChange={setTab} tabs={[
        { value: 'company', label: 'Company' }, { value: 'defaults', label: 'Defaults & Tax' },
        { value: 'data', label: 'Backup & Data' }, { value: 'roles', label: 'Roles & Access' }, { value: 'appearance', label: 'Appearance' },
      ]} /></div>

      {tab === 'company' && (
        <div className="flex flex-col gap-4">
          <Card title="Company information" description="Shown on letters, payslips and invoices.">
            <div className="flex flex-col gap-4 sm:flex-row">
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-4">
                <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-control-md border border-line bg-muted">
                  {company.logo ? <img src={company.logo} alt="Company logo" className="size-full object-contain" /> : <span className="text-title-lg-strong text-accent-600">{(company.name || 'W')[0]}</span>}
                </div>
                <div className="flex min-w-0 flex-col gap-2">
                  <p className="text-body-sm-strong text-fg">Logo</p>
                  <div className="flex flex-wrap gap-2">
                    <FileTrigger acceptedFileTypes={['image/*']} onSelect={(f) => readImage(f, 'logo')}><Button variant="secondary" size="sm" leadingIcon={RiUploadLine}>Upload logo</Button></FileTrigger>
                    {company.logo && <IconButton icon={RiDeleteBinLine} onPress={() => setC('logo', '')} variant="ghost" size="sm" aria-label="Remove logo" />}
                  </div>
                </div>
              </div>
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-4">
                <div data-theme="light" className="grid h-20 w-32 shrink-0 place-items-center overflow-hidden rounded-control-md border border-dashed border-line-field bg-surface sm:w-40">
                  {company.signature ? <img src={company.signature} alt="Authorised signature" className="size-full object-contain" /> : <span className="text-caption text-fg-tertiary">No signature</span>}
                </div>
                <div className="flex min-w-0 flex-col gap-2">
                  <div>
                    <p className="text-body-sm-strong text-fg">Authorised signature</p>
                    <p className="text-caption text-fg-tertiary">Used on letters, payslips and invoices.</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <FileTrigger acceptedFileTypes={['image/*']} onSelect={(f) => readImage(f, 'signature')}><Button variant="secondary" size="sm" leadingIcon={RiUploadLine}>Upload signature</Button></FileTrigger>
                    {company.signature && <IconButton icon={RiDeleteBinLine} onPress={() => setC('signature', '')} variant="ghost" size="sm" aria-label="Remove signature" />}
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <Field label="Company Name"><Input value={company.name} onChange={(e) => setC('name', e.target.value)} /></Field>
              <Field label="Legal Name (bank account)"><Input value={company.legalName || ''} onChange={(e) => setC('legalName', e.target.value)} /></Field>
              <Field label="Email"><Input value={company.email} onChange={(e) => setC('email', e.target.value)} /></Field>
              <Field label="Phone"><Input value={company.phone} onChange={(e) => setC('phone', e.target.value)} /></Field>
              <Field label="Website"><Input value={company.website} onChange={(e) => setC('website', e.target.value)} /></Field>
              <Field label="Default Currency"><Select value={company.currency} onChange={(e) => setC('currency', e.target.value)}>{Object.keys(CURRENCIES).map((c) => <option key={c}>{c}</option>)}</Select></Field>
              <Field label="GSTIN"><Input value={company.gstin || ''} onChange={(e) => setC('gstin', e.target.value)} placeholder="27AADCW8668C1ZZ" /></Field>
              <Field label="CIN"><Input value={company.cin || ''} onChange={(e) => setC('cin', e.target.value)} /></Field>
              <Field label="GST State Code"><Input value={company.stateCode || ''} onChange={(e) => setC('stateCode', e.target.value)} placeholder="27" /></Field>
              <Field label="Signatory Name"><Input value={company.signatoryName || ''} onChange={(e) => setC('signatoryName', e.target.value)} placeholder="Full name" /></Field>
            </div>
            <Field label="Registered Address" className="mt-4"><Textarea value={company.address} onChange={(e) => setC('address', e.target.value)} /></Field>
          </Card>

          <Card title="Bank details" description="Printed on every invoice.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Account Name"><Input value={company.bank?.accountName || ''} onChange={(e) => setBank('accountName', e.target.value)} /></Field>
              <Field label="Account Number"><Input value={company.bank?.accountNumber || ''} onChange={(e) => setBank('accountNumber', e.target.value)} /></Field>
              <Field label="IFSC"><Input value={company.bank?.ifsc || ''} onChange={(e) => setBank('ifsc', e.target.value)} /></Field>
              <Field label="SWIFT"><Input value={company.bank?.swift || ''} onChange={(e) => setBank('swift', e.target.value)} /></Field>
              <Field label="Bank Name"><Input value={company.bank?.bankName || ''} onChange={(e) => setBank('bankName', e.target.value)} /></Field>
              <Field label="Branch"><Input value={company.bank?.branch || ''} onChange={(e) => setBank('branch', e.target.value)} /></Field>
            </div>
          </Card>
        </div>
      )}

      {tab === 'defaults' && (
        <div className="flex flex-col gap-4">
          <Card title="Defaults and tax">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Default Probation"><Input value={defaults.probation} onChange={(e) => setDefaults((d) => ({ ...d, probation: e.target.value }))} /></Field>
              <Field label="Default Notice Period"><Input value={defaults.notice} onChange={(e) => setDefaults((d) => ({ ...d, notice: e.target.value }))} /></Field>
              <Field label="Default Invoice Tax Rate (%)"><Input type="number" value={defaults.taxRate} onChange={(e) => setDefaults((d) => ({ ...d, taxRate: Number(e.target.value) }))} /></Field>
              <Field label="Invoice Number Prefix"><Input value={settings.invoicePrefix} onChange={(e) => updateSettings({ invoicePrefix: e.target.value })} /></Field>
            </div>
          </Card>
          <Card title="Salary structure defaults">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Basic (% of CTC)"><Input type="number" value={defaults.salaryStructure?.basicPct} onChange={(e) => setDefaults((d) => ({ ...d, salaryStructure: { ...d.salaryStructure, basicPct: Number(e.target.value) } }))} /></Field>
              <Field label="HRA (% of Basic)"><Input type="number" value={defaults.salaryStructure?.hraPct} onChange={(e) => setDefaults((d) => ({ ...d, salaryStructure: { ...d.salaryStructure, hraPct: Number(e.target.value) } }))} /></Field>
            </div>
          </Card>
          <Card title="Expense categories">
            <div className="flex flex-wrap gap-2">{settings.expenseCategories.map((c) => <Badge key={c} tone="Draft">{c}</Badge>)}</div>
          </Card>
        </div>
      )}

      {tab === 'data' && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Card title="Full system backup" description="A JSON snapshot of all employees, invoices, expenses, payroll and settings.">
            <Button leadingIcon={RiFileCodeLine} onPress={backup} className="w-full">Download backup (JSON)</Button>
          </Card>
          <Card title="Restore from backup" description="Upload an exported JSON backup. This replaces all current data.">
            <FileTrigger acceptedFileTypes={['application/json', '.json']} onSelect={onRestore}>
              <Button leadingIcon={RiUploadLine} variant="secondary" className="w-full">Choose backup file</Button>
            </FileTrigger>
            {restoreError && <Alert tone="danger" className="mt-3" title={restoreError} />}
          </Card>
          <Card className="sm:col-span-2" title="Danger zone" panelClassName="p-0">
            <div className="divide-y divide-line">
              <div className="flex flex-wrap items-center justify-between gap-3 p-5">
                <div className="min-w-0"><p className="text-body-md-strong text-fg">Clear workspace</p><p className="mt-0.5 text-body-sm text-fg-tertiary">Remove all employees, clients, invoices and expenses. Company settings are kept.</p></div>
                <Button leadingIcon={RiDeleteBinLine} onPress={clear} variant="danger">Clear all records</Button>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 p-5">
                <div className="min-w-0"><p className="text-body-md-strong text-fg">Load demo data</p><p className="mt-0.5 text-body-sm text-fg-tertiary">Replace everything with the sample dataset, for testing.</p></div>
                <Button leadingIcon={RiArrowGoBackLine} onPress={reset} variant="secondary">Load demo data</Button>
              </div>
            </div>
          </Card>
          <Card className="sm:col-span-2" title="Data summary" panelClassName="p-0 overflow-hidden">
            <div className="grid grid-cols-2 gap-px bg-line sm:grid-cols-4">
              {[['Employees', db.employees.length], ['Invoices', db.invoices.length], ['Expenses', db.expenses.length], ['Payslips', db.payslips.length], ['Clients', db.clients.length], ['Documents', db.documents.length], ['Promotions', db.promotions.length], ['Activity', db.activity.length]].map(([l, n]) => (
                <div key={l} className="bg-surface px-4 py-3"><p className="text-caption text-fg-tertiary">{l}</p><p className="text-title-md-strong tabular-nums text-fg">{n}</p></div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === 'roles' && (
        <Card title="Role based access control" panelClassName="p-0 overflow-hidden" footer={<p className="text-caption text-fg-tertiary">You are signed in as Admin. Role enforcement is illustrative in this build.</p>}>
          <div className="divide-y divide-line">
            {ROLES.map((r) => (
              <div key={r.role} className="flex items-start gap-4 px-5 py-4">
                <Badge tone={r.role === 'Admin' ? 'Full Time' : 'Draft'}>{r.role}</Badge>
                <p className="min-w-0 flex-1 text-body-sm text-fg-secondary">{r.perms}</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {tab === 'appearance' && (
        <Card title="Appearance">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0"><p className="text-body-md-strong text-fg">Theme</p><p className="text-body-sm text-fg-tertiary">Currently using {theme} mode</p></div>
            <SegmentedControl aria-label="Theme" selectedKeys={[theme]} onSelectionChange={(k) => { const v = [...k][0]; if (v) setTheme(v) }}>
              <SegmentedControlItem id="light"><RiSunLine className="size-4" aria-hidden /> Light</SegmentedControlItem>
              <SegmentedControlItem id="dark"><RiMoonLine className="size-4" aria-hidden /> Dark</SegmentedControlItem>
            </SegmentedControl>
          </div>
        </Card>
      )}
    </div>
  );
}
