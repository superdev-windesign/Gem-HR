import { useMemo, useState } from 'react'
import { RiAddLine, RiBriefcaseLine, RiDownloadLine, RiFilter3Line, RiGraduationCapLine, RiGroupLine, RiUploadLine } from '@remixicon/react'
import { useStore } from '../store/StoreContext'
import { PageHeader, SearchInput, Select, Modal, Field, Input, Avatar, Badge, EmptyState, Card } from '../components/ui'
import { exportCSV, exportExcel } from '../lib/export'
import { money, compactMoney } from '../lib/format'

import { Button, RadioCard, RadioGroup, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@windesign-ds/react'

const TYPES = ['Full Time', 'Intern', 'Freelancer', 'Contractor']
const DEPTS = ['Leadership', 'Design', 'Engineering', 'Marketing', 'People', 'Finance', 'Operations']

function CreateEmployeeModal({ open, onClose }) {
  const { createEmployee, nextEmpId, settings } = useStore()
  const blank = (type = 'Full Time') => ({
    empId: nextEmpId(type), name: '', email: '', mobile: '', designation: '', department: 'Design',
    type, joiningDate: new Date().toISOString().slice(0, 10), manager: '', location: 'Bengaluru',
    ctc: type === 'Intern' ? 60000 : 1200000,
    stipend: 5000,
    internDuration: settings.defaults?.internDuration || '6 months from the date of joining',
  })
  const [form, setForm] = useState(blank)
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const isIntern = form.type === 'Intern'

  // Switching kind re-issues the ID from the correct series.
  const setKind = (type) =>
    setForm((f) => ({ ...f, type, empId: nextEmpId(type), ctc: type === 'Intern' ? Number(f.stipend || 5000) * 12 : f.ctc || 1200000 }))

  const submit = () => {
    if (!form.name.trim()) return
    // Interns are paid a flat monthly stipend — no HRA/PF split.
    if (isIntern) {
      const stipend = Number(form.stipend) || 0
      createEmployee({
        ...form,
        ctc: stipend * 12,
        compensation: {
          ctc: stipend * 12, basic: stipend, hra: 0, special: 0, other: 0, bonus: 0,
          pf: 0, esic: 0, tax: 0,
          pfEnabled: false, esicEnabled: false, taxEnabled: false,
        },
      })
    } else {
      const ctc = Number(form.ctc) || 0
      const basic = Math.round((ctc * 0.4) / 12)
      const hra = Math.round(basic * 0.5)
      createEmployee({
        ...form,
        ctc,
        compensation: {
          ctc, basic, hra,
          special: Math.max(Math.round(ctc / 12 - basic - hra - 2000), 0),
          other: 2000, bonus: Math.round((ctc * 0.05) / 12),
          pf: Math.round(basic * 0.12), esic: ctc < 252000 ? Math.round((ctc / 12) * 0.0075) : 0,
          tax: Math.round((ctc / 12) * 0.08),
        },
      })
    }
    setForm(blank())
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={isIntern ? 'Create Intern' : 'Create Employee'} size="lg"
      footer={<><Button onPress={onClose} variant='secondary'>Cancel</Button><Button onPress={submit}>{isIntern ? 'Create Intern' : 'Create Employee'}</Button></>}>
      {/* Kind selector: drives the ID series and the pay fields */}
      <RadioGroup aria-label="Kind of hire" value={form.type === 'Intern' ? 'Intern' : 'Full Time'} onChange={setKind} className="mb-5 grid gap-3 sm:grid-cols-2">
        <RadioCard value="Full Time" title="Permanent Employee" description="Employee code · full salary structure" />
        <RadioCard value="Intern" title="Intern" description="Internship code · monthly stipend" />
      </RadioGroup>

      <div className="grid sm:grid-cols-2 gap-4">
        <Field label={isIntern ? 'Internship Code' : 'Employee ID'}><Input value={form.empId} onChange={(e) => set('empId', e.target.value)} /></Field>
        <Field label="Full Name *"><Input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Jane Doe" /></Field>
        <Field label="Email"><Input value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="jane@company.com" /></Field>
        <Field label="Mobile"><Input value={form.mobile} onChange={(e) => set('mobile', e.target.value)} /></Field>
        <Field label="Designation"><Input value={form.designation} onChange={(e) => set('designation', e.target.value)} placeholder={isIntern ? 'Design Intern' : 'Product Designer'} /></Field>
        <Field label="Department">
          <Select value={form.department} onChange={(e) => set('department', e.target.value)}>{DEPTS.map((d) => <option key={d}>{d}</option>)}</Select>
        </Field>
        <Field label="Joining Date"><Input type="date" value={form.joiningDate} onChange={(e) => set('joiningDate', e.target.value)} /></Field>
        <Field label="Reporting Manager"><Input value={form.manager} onChange={(e) => set('manager', e.target.value)} /></Field>
        <Field label="Work Location"><Input value={form.location} onChange={(e) => set('location', e.target.value)} /></Field>
        {isIntern ? (
          <>
            <Field label="Monthly Stipend (₹)"><Input type="number" value={form.stipend} onChange={(e) => set('stipend', e.target.value)} /></Field>
            <Field label="Internship Duration" className="sm:col-span-2"><Input value={form.internDuration} onChange={(e) => set('internDuration', e.target.value)} /></Field>
          </>
        ) : (
          <Field label="Annual CTC (₹)"><Input type="number" value={form.ctc} onChange={(e) => set('ctc', e.target.value)} /></Field>
        )}
      </div>
      <p className="text-caption text-fg-tertiary mt-4">
        {isIntern
          ? 'Interns get an internship code and a flat monthly stipend (PF/ESIC/TDS off by default). You can issue an Internship Offer Letter and later convert them to full-time from their profile.'
          : 'Salary components (Basic/HRA/allowances/PF/Tax) are auto-calculated from CTC and editable later in the profile.'}
      </p>
    </Modal>
  );
}

export default function Employees() {
  const { employees } = useStore()
  const [q, setQ] = useState('')
  const [type, setType] = useState('All')
  const [dept, setDept] = useState('All')
  const [status, setStatus] = useState('All')
  const [createOpen, setCreateOpen] = useState(false)

  const filtered = useMemo(() => {
    const term = q.toLowerCase()
    return employees.filter((e) => {
      if (term && ![e.name, e.empId, e.designation, e.department, e.email].join(' ').toLowerCase().includes(term)) return false
      if (type !== 'All' && e.type !== type) return false
      if (dept !== 'All' && e.department !== dept) return false
      if (status !== 'All' && e.status !== status) return false
      return true
    })
  }, [employees, q, type, dept, status])

  const columns = [
    { key: 'empId', label: 'ID' }, { key: 'name', label: 'Name' }, { key: 'designation', label: 'Designation' },
    { key: 'department', label: 'Department' }, { key: 'type', label: 'Type' },
    { key: 'ctc', label: 'CTC', value: (e) => e.compensation?.ctc }, { key: 'status', label: 'Status' },
  ]

  return (
    <div>
      <PageHeader title="Employee Management" subtitle={`${employees.length} people in your organization`} icon={RiGroupLine}
        actions={
          <>
            <Button
              leadingIcon={RiDownloadLine}
              onPress={() => exportCSV(filtered, columns, 'employees.csv')}
              variant='secondary'>CSV</Button>
            <Button
              leadingIcon={RiDownloadLine}
              onPress={() => exportExcel(filtered, columns, 'employees.xls', 'Employees')}
              variant='secondary'>Excel</Button>
            <Button leadingIcon={RiAddLine} onPress={() => setCreateOpen(true)}>Create Employee</Button>
          </>
        }
      />

      <Card
        toolbar={
          <div className="grid w-full gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <SearchInput value={q} onChange={setQ} placeholder="Search by name, ID, role…" />
            <Select aria-label="Type" value={type} onChange={(e) => setType(e.target.value)}><option value="All">All types</option>{TYPES.map((t) => <option key={t}>{t}</option>)}</Select>
            <Select aria-label="Department" value={dept} onChange={(e) => setDept(e.target.value)}><option value="All">All departments</option>{DEPTS.map((d) => <option key={d}>{d}</option>)}</Select>
            <Select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="All">All statuses</option><option>Active</option><option>Resigned</option><option>Inactive</option></Select>
          </div>
        }
        panelClassName="overflow-hidden"
      >
        {filtered.length === 0 ? (
          <EmptyState icon={RiGroupLine} title="No employees found" hint="Try adjusting filters, or create your first employee." action={<Button leadingIcon={RiAddLine} onPress={() => setCreateOpen(true)}>Create Employee</Button>} />
        ) : (
          <Table aria-label="Employees">
            <TableHeader>
              <TableHead id="name" label="Employee" isRowHeader />
              <TableHead id="designation" label="Designation" />
              <TableHead id="department" label="Department" />
              <TableHead id="type" label="Type" />
              <TableHead id="ctc" label="CTC" className="text-end" />
              <TableHead id="status" label="Status" />
            </TableHeader>
            <TableBody items={filtered}>
              {(e) => (
                <TableRow id={e.id} href={`/employees/${e.id}`}>
                  <TableCell textValue={e.name}>
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar name={e.name} src={e.photo} size={32} />
                      <div className="min-w-0">
                        <p className="truncate text-body-sm-strong text-fg" title={e.name}>{e.name}</p>
                        <p className="truncate text-caption text-fg-tertiary">{e.empId} · {e.email}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{e.designation}</TableCell>
                  <TableCell>{e.department}</TableCell>
                  <TableCell><Badge>{e.type}</Badge></TableCell>
                  <TableCell className="text-end tabular-nums text-body-sm-strong text-fg">
                    {e.type === 'Intern'
                      ? <>{money(e.compensation?.basic)}<span className="text-caption text-fg-tertiary">/mo</span></>
                      : compactMoney(e.compensation?.ctc)}
                  </TableCell>
                  <TableCell><Badge>{e.status}</Badge></TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </Card>

      <CreateEmployeeModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
}
