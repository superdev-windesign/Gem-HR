import { useRef, useState } from 'react'
import {
  RiArrowGoBackLine, RiBuilding2Line, RiDatabase2Line, RiDeleteBinLine, RiDownloadLine, RiFileCodeLine, RiPaletteLine,
  RiSave3Line, RiSettings3Line, RiShieldCheckLine, RiUploadLine,
} from '@remixicon/react'
import { useStore } from '../store/StoreContext'
import { PageHeader, Card, Field, Input, Select, Textarea, Tabs, Badge, useConfirm } from '../components/ui'
import { useTheme } from '../store/ThemeContext'
import { exportJSON } from '../lib/export'
import { CURRENCIES } from '../lib/format'

import { Button, IconButton } from '@windesign-ds/react';

const ROLES = [
  { role: 'Admin', perms: 'Full access to all modules, settings, backups & user management.' },
  { role: 'HR', perms: 'Employees, payroll, documents & promotions.' },
  { role: 'Finance', perms: 'Invoices, expenses, payroll & finance dashboard.' },
  { role: 'Manager', perms: 'View team, approve expenses, read reports.' },
  { role: 'Employee', perms: 'View own profile, payslips & documents.' },
]

export default function SettingsPage() {
  const { db, settings, updateSettings, restore, resetAll, clearAll } = useStore()
  const { theme, toggle } = useTheme()
  const { confirm, node } = useConfirm()
  const [tab, setTab] = useState('company')
  const [company, setCompany] = useState(settings.company)
  const [defaults, setDefaults] = useState(settings.defaults)
  const [saved, setSaved] = useState(false)
  const fileRef = useRef()

  const setC = (k, v) => setCompany((c) => ({ ...c, [k]: v }))
  const setBank = (k, v) => setCompany((c) => ({ ...c, bank: { ...(c.bank || {}), [k]: v } }))
  const save = () => { updateSettings({ company, defaults }); setSaved(true); setTimeout(() => setSaved(false), 1800) }

  const readImage = (e, key) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setC(key, reader.result)
    reader.readAsDataURL(file)
    e.target.value = ''
  }
  const onLogo = (e) => readImage(e, 'logo')
  const onSignature = (e) => readImage(e, 'signature')

  const backup = () => exportJSON({ ...db, _exportedAt: new Date().toISOString(), _app: 'Windesign OS' }, `windesign-backup-${new Date().toISOString().slice(0, 10)}.json`)

  const onRestore = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const text = await file.text()
    try {
      const data = JSON.parse(text)
      if (!data.employees || !data.settings) throw new Error('Invalid backup file')
      if (await confirm({ title: 'Restore backup?', message: 'This replaces ALL current data with the backup contents. This cannot be undone.', danger: true, confirmText: 'Restore' })) {
        const { _exportedAt, _app, ...clean } = data
        restore(clean)
      }
    } catch (err) {
      alert('Could not restore: ' + err.message)
    }
    e.target.value = ''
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
        <Card>
          <h3 className="font-bold mb-4 flex items-center gap-2"><RiBuilding2Line size={18} className="text-brand-600" /> Company Information</h3>
          <div className="flex items-center gap-4 mb-4">
            <div className="h-20 w-20 rounded-xl border border-slate-200 dark:border-slate-700 grid place-items-center overflow-hidden bg-slate-50 dark:bg-slate-800">
              {company.logo ? <img src={company.logo} alt="logo" className="h-full w-full object-contain" /> : <span className="text-2xl font-extrabold text-brand-600">{(company.name || 'W')[0]}</span>}
            </div>
            <label className="btn-outline cursor-pointer"><RiUploadLine size={16} /> Upload Logo<input type="file" accept="image/*" className="hidden" onChange={onLogo} /></label>
            {company.logo && <IconButton
              icon={RiDeleteBinLine}
              onPress={() => setC('logo', '')}
              variant='ghost'
              size='sm'
              aria-label='Delete'
              className='text-rose-500' />}
          </div>

          <div className="flex items-center gap-4 mb-4 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
            <div className="h-16 w-44 rounded-lg border border-dashed border-slate-300 dark:border-slate-600 grid place-items-center overflow-hidden bg-white">
              {company.signature ? <img src={company.signature} alt="signature" className="h-full w-full object-contain" /> : <span className="text-xs text-slate-400">No signature</span>}
            </div>
            <div className="flex-1">
              <p className="font-semibold text-sm">Authorised Signature</p>
              <p className="text-xs text-slate-400 mb-2">Appears on offer, appointment, promotion letters, payslips & invoices.</p>
              <div className="flex gap-2">
                <label className="btn-outline cursor-pointer"><RiUploadLine size={16} /> Upload Signature<input type="file" accept="image/*" className="hidden" onChange={onSignature} /></label>
                {company.signature && <Button
                  leadingIcon={RiDeleteBinLine}
                  onPress={() => setC('signature', '')}
                  variant='tertiary'
                  className='text-rose-500'>Remove</Button>}
              </div>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Company Name"><Input value={company.name} onChange={(e) => setC('name', e.target.value)} /></Field>
            <Field label="Legal Name (bank account)"><Input value={company.legalName || ''} onChange={(e) => setC('legalName', e.target.value)} /></Field>
            <Field label="Email"><Input value={company.email} onChange={(e) => setC('email', e.target.value)} /></Field>
            <Field label="Phone"><Input value={company.phone} onChange={(e) => setC('phone', e.target.value)} /></Field>
            <Field label="Website"><Input value={company.website} onChange={(e) => setC('website', e.target.value)} /></Field>
            <Field label="Default Currency"><Select value={company.currency} onChange={(e) => setC('currency', e.target.value)}>{Object.keys(CURRENCIES).map((c) => <option key={c}>{c}</option>)}</Select></Field>
            <Field label="GSTIN"><Input value={company.gstin || ''} onChange={(e) => setC('gstin', e.target.value)} placeholder="27AADCW8668C1ZZ" /></Field>
            <Field label="CIN"><Input value={company.cin || ''} onChange={(e) => setC('cin', e.target.value)} /></Field>
            <Field label="GST State Code"><Input value={company.stateCode || ''} onChange={(e) => setC('stateCode', e.target.value)} placeholder="27" /></Field>
            <Field label="Signatory Name"><Input value={company.signatoryName || ''} onChange={(e) => setC('signatoryName', e.target.value)} placeholder="Jitendra Raut" /></Field>
          </div>
          <Field label="Registered Address" className="mt-4"><Textarea value={company.address} onChange={(e) => setC('address', e.target.value)} /></Field>

          <h4 className="font-bold mt-6 mb-3 text-sm uppercase tracking-wide text-slate-500">Bank Details (shown on invoices)</h4>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Account Name"><Input value={company.bank?.accountName || ''} onChange={(e) => setBank('accountName', e.target.value)} /></Field>
            <Field label="Account Number"><Input value={company.bank?.accountNumber || ''} onChange={(e) => setBank('accountNumber', e.target.value)} /></Field>
            <Field label="IFSC"><Input value={company.bank?.ifsc || ''} onChange={(e) => setBank('ifsc', e.target.value)} /></Field>
            <Field label="SWIFT"><Input value={company.bank?.swift || ''} onChange={(e) => setBank('swift', e.target.value)} /></Field>
            <Field label="Bank Name"><Input value={company.bank?.bankName || ''} onChange={(e) => setBank('bankName', e.target.value)} /></Field>
            <Field label="Branch"><Input value={company.bank?.branch || ''} onChange={(e) => setBank('branch', e.target.value)} /></Field>
          </div>
        </Card>
      )}

      {tab === 'defaults' && (
        <Card>
          <h3 className="font-bold mb-4">Defaults & Tax Settings</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Default Probation"><Input value={defaults.probation} onChange={(e) => setDefaults((d) => ({ ...d, probation: e.target.value }))} /></Field>
            <Field label="Default Notice Period"><Input value={defaults.notice} onChange={(e) => setDefaults((d) => ({ ...d, notice: e.target.value }))} /></Field>
            <Field label="Default Invoice Tax Rate (%)"><Input type="number" value={defaults.taxRate} onChange={(e) => setDefaults((d) => ({ ...d, taxRate: Number(e.target.value) }))} /></Field>
            <Field label="Invoice Number Prefix"><Input value={settings.invoicePrefix} onChange={(e) => updateSettings({ invoicePrefix: e.target.value })} /></Field>
          </div>
          <h3 className="font-bold mt-6 mb-3">Salary Structure Defaults</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Basic (% of CTC)"><Input type="number" value={defaults.salaryStructure?.basicPct} onChange={(e) => setDefaults((d) => ({ ...d, salaryStructure: { ...d.salaryStructure, basicPct: Number(e.target.value) } }))} /></Field>
            <Field label="HRA (% of Basic)"><Input type="number" value={defaults.salaryStructure?.hraPct} onChange={(e) => setDefaults((d) => ({ ...d, salaryStructure: { ...d.salaryStructure, hraPct: Number(e.target.value) } }))} /></Field>
          </div>
          <h3 className="font-bold mt-6 mb-3">Expense Categories</h3>
          <div className="flex flex-wrap gap-2">{settings.expenseCategories.map((c) => <Badge key={c} tone="Draft">{c}</Badge>)}</div>
        </Card>
      )}

      {tab === 'data' && (
        <div className="grid sm:grid-cols-2 gap-4">
          <Card>
            <div className="grid place-items-center h-12 w-12 rounded-xl bg-emerald-500/10 text-emerald-600 mb-3"><RiDownloadLine size={22} /></div>
            <h3 className="font-bold">Full System Backup</h3>
            <p className="text-sm text-slate-500 mt-1 mb-4">Download a complete JSON snapshot of all employees, invoices, expenses, payroll and settings.</p>
            <Button leadingIcon={RiFileCodeLine} onPress={backup} className='w-full'>Download Backup (JSON)</Button>
          </Card>
          <Card>
            <div className="grid place-items-center h-12 w-12 rounded-xl bg-brand-600/10 text-brand-600 mb-3"><RiUploadLine size={22} /></div>
            <h3 className="font-bold">Restore From Backup</h3>
            <p className="text-sm text-slate-500 mt-1 mb-4">Upload a previously exported JSON backup. This replaces all current data.</p>
            <Button
              leadingIcon={RiUploadLine}
              onPress={() => fileRef.current?.click()}
              variant='secondary'
              className='w-full'>Choose Backup File</Button>
            <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={onRestore} />
          </Card>
          <Card className="sm:col-span-2 border-rose-200 dark:border-rose-900/50">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div><h3 className="font-bold flex items-center gap-2"><RiDeleteBinLine size={18} className="text-rose-500" /> Clear Workspace</h3><p className="text-sm text-slate-500 mt-1">Remove all employees, clients, invoices & expenses. Keeps company settings — start fresh.</p></div>
              <Button leadingIcon={RiDeleteBinLine} onPress={clear} variant='danger'>Clear All Records</Button>
            </div>
            <div className="flex items-center justify-between flex-wrap gap-3 mt-4 pt-4 border-t border-slate-200 dark:border-slate-800">
              <div><h3 className="font-bold flex items-center gap-2"><RiArrowGoBackLine size={18} className="text-slate-500" /> Load Demo Data</h3><p className="text-sm text-slate-500 mt-1">Replace everything with the sample dataset (for testing).</p></div>
              <Button leadingIcon={RiArrowGoBackLine} onPress={reset} variant='secondary'>Load Demo Data</Button>
            </div>
          </Card>
          <Card className="sm:col-span-2">
            <h3 className="font-bold flex items-center gap-2 mb-2"><RiDatabase2Line size={18} className="text-brand-600" /> Data Summary</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              {[['Employees', db.employees.length], ['Invoices', db.invoices.length], ['Expenses', db.expenses.length], ['Payslips', db.payslips.length], ['Clients', db.clients.length], ['Documents', db.documents.length], ['Promotions', db.promotions.length], ['Activity', db.activity.length]].map(([l, n]) => (
                <div key={l} className="rounded-lg bg-slate-50 dark:bg-slate-800/60 p-3"><p className="text-xl font-bold">{n}</p><p className="text-xs text-slate-400">{l}</p></div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === 'roles' && (
        <Card className="!p-0 overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 font-bold flex items-center gap-2"><RiShieldCheckLine size={18} className="text-brand-600" /> Role Based Access Control</div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {ROLES.map((r) => (
              <div key={r.role} className="flex items-start gap-4 px-5 py-4">
                <Badge tone={r.role === 'Admin' ? 'Full Time' : 'Draft'}>{r.role}</Badge>
                <p className="text-sm text-slate-600 dark:text-slate-300 flex-1">{r.perms}</p>
              </div>
            ))}
          </div>
          <p className="px-5 py-3 text-xs text-slate-400 border-t border-slate-200 dark:border-slate-800">You are signed in as <b>Admin</b>. Role enforcement is illustrative in this build.</p>
        </Card>
      )}

      {tab === 'appearance' && (
        <Card>
          <h3 className="font-bold mb-4 flex items-center gap-2"><RiPaletteLine size={18} className="text-brand-600" /> Appearance</h3>
          <div className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 p-4">
            <div><p className="font-semibold">Theme</p><p className="text-sm text-slate-500">Currently using {theme} mode</p></div>
            <Button onPress={toggle} variant='secondary'>Switch to{theme === 'dark' ? 'Light' : 'Dark'}</Button>
          </div>
        </Card>
      )}
    </div>
  );
}
