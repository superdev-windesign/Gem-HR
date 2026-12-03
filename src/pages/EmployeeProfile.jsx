import { useState, useEffect, useMemo } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  RiArrowLeftLine, RiArrowRightSLine, RiArrowUpCircleLine, RiAwardLine, RiBillLine, RiBriefcaseLine, RiCalendarLine, RiDeleteBinLine, RiDownloadLine,
  RiEditLine, RiFileAddLine, RiFileTextLine, RiGraduationCapLine, RiMailLine, RiMapPinLine, RiPhoneLine, RiQuillPenLine, RiTimeLine,
  RiUserLine, RiWallet3Line,
} from '@remixicon/react'
import { useStore, splitTotalPay, monthlyEntitlement, monthsBetween } from '../store/StoreContext'
import { PageHeader, Card, Avatar, Badge, Tabs, Modal, Field, Input, Select, Textarea, useConfirm, EmptyState } from '../components/ui'
import { money, fmtDate, fmtDateTime } from '../lib/format'
import { offerLetterHTML, internshipOfferLetterHTML, appointmentLetterHTML, promotionLetterHTML, payslipHTML, payslipBundleHTML } from '../lib/documents'
import { exportPDF, exportDOC } from '../lib/export'

import { Button, IconButton } from '@windesign-ds/react';

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3 py-2">
      <Icon size={16} className="text-slate-400 mt-0.5 shrink-0" />
      <div className="min-w-0">
        <p className="text-xs text-slate-400">{label}</p>
        <p className="text-sm font-medium text-slate-700 dark:text-slate-200 break-words">{value || '—'}</p>
      </div>
    </div>
  )
}

function SalaryRow({ label, value, deduction, disabled }) {
  return (
    <div className="flex justify-between py-1.5 text-sm">
      <span className="text-slate-500 dark:text-slate-400">{label}</span>
      {disabled ? (
        <span className="font-semibold text-slate-400">Disabled</span>
      ) : (
        <span className={`font-semibold ${deduction ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-200'}`}>{deduction ? '− ' : ''}{money(value)}</span>
      )}
    </div>
  )
}

// ---------- Offer Letter Modal ----------
function OfferModal({ emp, open, onClose }) {
  const { settings, addDocument } = useStore()
  const c = emp.compensation
  const [d, setD] = useState({
    candidateName: emp.name, role: emp.designation, department: emp.department,
    joiningDate: emp.joiningDate, location: emp.location, manager: emp.manager,
    probation: settings.defaults.probation, notice: settings.defaults.notice,
    basic: c.basic, hra: c.hra, special: c.special, other: c.other,
  })
  const set = (k, v) => setD((p) => ({ ...p, [k]: v }))
  const monthly = Number(d.basic) + Number(d.hra) + Number(d.special) + Number(d.other)
  const annual = monthly * 12
  const build = () => offerLetterHTML(emp, { ...d, salary: { basic: +d.basic, hra: +d.hra, special: +d.special, other: +d.other }, monthly, annual }, settings.company)
  const finalize = (fn, ext) => {
    fn()
    addDocument({ type: 'Offer Letter', name: `${emp.name} — Offer Letter`, empId: emp.id, category: 'Employee', timelineType: 'Offer Letter Generated', format: ext, html: build() })
    onClose()
  }
  return (
    <Modal open={open} onClose={onClose} title="Generate Offer Letter" size="lg"
      footer={<>
        <Button
          leadingIcon={RiDownloadLine}
          onPress={() => exportPDF(build(), 'Offer Letter')}
          variant='secondary'>Preview / PDF</Button>
        <Button onPress={() => finalize(() => exportDOC(build(), `${emp.name}-Offer.doc`), 'DOCX')} variant='secondary'>Save DOCX</Button>
        <Button onPress={() => finalize(() => exportPDF(build(), 'Offer Letter'), 'PDF')}>Generate & Store</Button>
      </>}>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Candidate Name"><Input value={d.candidateName} onChange={(e) => set('candidateName', e.target.value)} /></Field>
        <Field label="Role"><Input value={d.role} onChange={(e) => set('role', e.target.value)} /></Field>
        <Field label="Department"><Input value={d.department} onChange={(e) => set('department', e.target.value)} /></Field>
        <Field label="Joining Date"><Input type="date" value={d.joiningDate} onChange={(e) => set('joiningDate', e.target.value)} /></Field>
        <Field label="Location"><Input value={d.location} onChange={(e) => set('location', e.target.value)} /></Field>
        <Field label="Manager"><Input value={d.manager} onChange={(e) => set('manager', e.target.value)} /></Field>
        <Field label="Probation"><Input value={d.probation} onChange={(e) => set('probation', e.target.value)} /></Field>
        <Field label="Notice Period"><Input value={d.notice} onChange={(e) => set('notice', e.target.value)} /></Field>
      </div>
      <p className="label mt-4">Salary Structure (Monthly)</p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Field label="Basic"><Input type="number" value={d.basic} onChange={(e) => set('basic', e.target.value)} /></Field>
        <Field label="HRA"><Input type="number" value={d.hra} onChange={(e) => set('hra', e.target.value)} /></Field>
        <Field label="Special"><Input type="number" value={d.special} onChange={(e) => set('special', e.target.value)} /></Field>
        <Field label="Other"><Input type="number" value={d.other} onChange={(e) => set('other', e.target.value)} /></Field>
      </div>
      <div className="mt-4 flex gap-4 rounded-xl bg-brand-600/10 p-4">
        <div><p className="text-xs text-slate-500">Monthly Salary</p><p className="text-lg font-bold text-brand-600">{money(monthly)}</p></div>
        <div><p className="text-xs text-slate-500">Annual CTC</p><p className="text-lg font-bold text-brand-600">{money(annual)}</p></div>
      </div>
    </Modal>
  );
}

// ---------- Appointment Letter Modal ----------
function AppointmentModal({ emp, open, onClose }) {
  const { settings, addDocument } = useStore()
  const [d, setD] = useState({ role: emp.designation, department: emp.department, joiningDate: emp.joiningDate, location: emp.location, manager: emp.manager })
  const set = (k, v) => setD((p) => ({ ...p, [k]: v }))
  const build = () => appointmentLetterHTML(emp, d, settings.company)
  const finalize = (fn, ext) => { fn(); addDocument({ type: 'Appointment Letter', name: `${emp.name} — Appointment Letter`, empId: emp.id, category: 'Employee', timelineType: 'Appointment Letter Generated', format: ext, html: build() }); onClose() }
  return (
    <Modal open={open} onClose={onClose} title="Generate Appointment Letter" size="lg"
      footer={<>
        <Button
          leadingIcon={RiDownloadLine}
          onPress={() => exportPDF(build(), 'Appointment Letter')}
          variant='secondary'>Preview / PDF</Button>
        <Button onPress={() => finalize(() => exportDOC(build(), `${emp.name}-Appointment.doc`), 'DOCX')} variant='secondary'>Save DOCX</Button>
        <Button
          onPress={() => finalize(() => exportPDF(build(), 'Appointment Letter'), 'PDF')}>Generate & Store</Button>
      </>}>
      <p className="text-sm text-slate-500 mb-4">Details are auto-pulled from the profile. Edit before generation if needed.</p>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Role"><Input value={d.role} onChange={(e) => set('role', e.target.value)} /></Field>
        <Field label="Department"><Input value={d.department} onChange={(e) => set('department', e.target.value)} /></Field>
        <Field label="Joining Date"><Input type="date" value={d.joiningDate} onChange={(e) => set('joiningDate', e.target.value)} /></Field>
        <Field label="Manager"><Input value={d.manager} onChange={(e) => set('manager', e.target.value)} /></Field>
        <Field label="Location"><Input value={d.location} onChange={(e) => set('location', e.target.value)} /></Field>
      </div>
    </Modal>
  );
}

// ---------- Promotion Modal ----------
function PromoteModal({ emp, open, onClose }) {
  const { promoteEmployee, settings, addDocument } = useStore()
  const [d, setD] = useState({
    fromDesignation: emp.designation, toDesignation: '', fromSalary: emp.compensation.ctc, toSalary: emp.compensation.ctc,
    effectiveDate: new Date().toISOString().slice(0, 10), newDepartment: '', newManager: '', notes: '',
  })
  const set = (k, v) => setD((p) => ({ ...p, [k]: v }))
  const submit = (alsoLetter) => {
    if (!d.toDesignation.trim()) return
    const promo = { ...d, fromSalary: +d.fromSalary, toSalary: +d.toSalary }
    promoteEmployee(emp.id, promo)
    if (alsoLetter) {
      const html = promotionLetterHTML(emp, promo, settings.company)
      exportPDF(html, 'Promotion Letter')
      addDocument({ type: 'Promotion Letter', name: `${emp.name} — Promotion Letter`, empId: emp.id, category: 'Employee', format: 'PDF', html })
    }
    onClose()
  }
  return (
    <Modal open={open} onClose={onClose} title={`Promote ${emp.name}`} size="lg"
      footer={<><Button onPress={onClose} variant='secondary'>Cancel</Button>
        <Button onPress={() => submit(false)} variant='secondary'>Promote Only</Button>
        <Button onPress={() => submit(true)}>Promote & Generate Letter</Button></>}>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Current Designation"><Input value={d.fromDesignation} disabled /></Field>
        <Field label="New Designation *"><Input value={d.toDesignation} onChange={(e) => set('toDesignation', e.target.value)} placeholder="Senior Product Designer" /></Field>
        <Field label="Current Salary (CTC)"><Input type="number" value={d.fromSalary} disabled /></Field>
        <Field label="Revised Salary (CTC)"><Input type="number" value={d.toSalary} onChange={(e) => set('toSalary', e.target.value)} /></Field>
        <Field label="Effective Date"><Input type="date" value={d.effectiveDate} onChange={(e) => set('effectiveDate', e.target.value)} /></Field>
        <Field label="Department Change"><Input value={d.newDepartment} onChange={(e) => set('newDepartment', e.target.value)} placeholder="Leave blank to keep" /></Field>
        <Field label="Manager Change"><Input value={d.newManager} onChange={(e) => set('newManager', e.target.value)} placeholder="Leave blank to keep" /></Field>
      </div>
      <Field label="Promotion Notes" className="mt-4"><Textarea value={d.notes} onChange={(e) => set('notes', e.target.value)} /></Field>
    </Modal>
  );
}

// ---------- Payslip Modal (single month, or bulk over a date range) ----------
function PayslipModal({ emp, open, onClose }) {
  const { generatePayslip, generatePayslipRange, settings } = useStore()
  const thisMonth = new Date().toISOString().slice(0, 7)
  const [mode, setMode] = useState('single')

  // single-month state
  const [month, setMonth] = useState(thisMonth)
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10))
  const [workedDays, setWorkedDays] = useState(26)
  const [totalPay, setTotalPay] = useState('')
  const [loan, setLoan] = useState('')

  // range state — one row of inputs per month
  const [from, setFrom] = useState(thisMonth)
  const [to, setTo] = useState(thisMonth)
  const [rows, setRows] = useState({}) // { 'YYYY-MM': { totalPay, workedDays, loan } }
  const [fillAll, setFillAll] = useState('')

  const monthly = monthlyEntitlement(emp)
  const months = useMemo(() => monthsBetween(from, to), [from, to])
  const rowFor = (m) => rows[m] || { totalPay: '', workedDays: 26, loan: '' }
  const setRow = (m, k, v) => setRows((p) => ({ ...p, [m]: { ...rowFor(m), [k]: v } }))
  const applyAll = () => setRows(Object.fromEntries(months.map((m) => [m, { ...rowFor(m), totalPay: fillAll }])))

  // Local date string — toISOString() would shift back a day in +ve timezones.
  const lastDayOf = (m) => {
    const [y, mm] = m.split('-').map(Number)
    const d = new Date(y, mm, 0)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  }
  const label = (m) => new Date(m + '-01').toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })

  const runSingle = (fn) => {
    const slip = generatePayslip(emp.id, month, payDate, { workedDays, totalPay, loan })
    if (slip && fn) fn(slip)
    onClose()
  }
  const runRange = (fn) => {
    const specs = months.map((m) => {
      const r = rowFor(m)
      return { month: m, payDate: lastDayOf(m), totalPay: r.totalPay, workedDays: r.workedDays, loan: r.loan }
    })
    const slips = generatePayslipRange(emp.id, specs)
    if (slips?.length && fn) fn(slips)
    onClose()
  }

  const rangeTotal = months.reduce((a, m) => a + (Number(rowFor(m).totalPay) || 0), 0)

  return (
    <Modal open={open} onClose={onClose} title={`Generate Payslip — ${emp.name}`} size={mode === 'range' ? 'lg' : 'md'}
      footer={mode === 'single' ? (
        <>
          <Button onPress={() => runSingle((s) => exportDOC(payslipHTML(emp, s, settings.company), `${emp.name}-Payslip.doc`))} variant='secondary'>Save DOCX</Button>
          <Button
            onPress={() => runSingle((s) => exportPDF(payslipHTML(emp, s, settings.company), 'Payslip'))}>Generate PDF</Button>
        </>
      ) : (
        <>
          <Button onPress={() => runRange(null)} variant='secondary'>Generate & Store Only</Button>
          <Button leadingIcon={RiDownloadLine} isDisabled={!months.length} onPress={() => runRange((ss) => exportPDF(payslipBundleHTML(emp, ss, settings.company), `Payslips ${label(from)} – ${label(to)}`))}>Generate{months.length}Payslip{months.length === 1 ? '' : 's'}(PDF)
          </Button>
        </>
      )}>
      <div className="mb-4"><Tabs active={mode} onChange={setMode} tabs={[{ value: 'single', label: 'Single Month' }, { value: 'range', label: 'Date Range (Bulk)' }]} /></div>

      <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 mb-4 text-xs text-slate-500 dark:text-slate-400">
        Enter the <b>Total Pay</b> actually paid for a month and it splits automatically: the first <b>{money(monthly)}</b> (monthly CTC entitlement) becomes <b>Base Salary</b>, anything above it becomes <b>Incentive Pay</b>. Leave blank to use the saved salary structure.
      </div>

      {mode === 'single' ? (
        <>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Pay Month"><Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} /></Field>
            <Field label="Pay Date"><Input type="date" value={payDate} onChange={(e) => setPayDate(e.target.value)} /></Field>
            <Field label="Total Pay for the month (₹)"><Input type="number" placeholder="Blank = use structure" value={totalPay} onChange={(e) => setTotalPay(e.target.value)} /></Field>
            <Field label="Worked Days"><Input type="number" value={workedDays} onChange={(e) => setWorkedDays(e.target.value)} /></Field>
            <Field label="Loan Deduction (optional)"><Input type="number" placeholder="0" value={loan} onChange={(e) => setLoan(e.target.value)} /></Field>
          </div>
          {totalPay !== '' && (
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              {(() => { const s = splitTotalPay(emp, totalPay); return (
                <>
                  <div className="rounded-lg bg-brand-600/10 p-2.5"><p className="text-xs text-slate-400">Base Salary</p><p className="font-bold text-brand-600">{money(s.basic)}</p></div>
                  <div className="rounded-lg bg-violet-500/10 p-2.5"><p className="text-xs text-slate-400">Incentive Pay</p><p className="font-bold text-violet-600">{money(s.incentive)}</p></div>
                  <div className="rounded-lg bg-emerald-500/10 p-2.5"><p className="text-xs text-slate-400">Total</p><p className="font-bold text-emerald-600">{money(s.total)}</p></div>
                </>
              )})()}
            </div>
          )}
        </>
      ) : (
        <>
          <div className="grid sm:grid-cols-3 gap-3 items-end">
            <Field label="From Month"><Input type="month" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
            <Field label="To Month"><Input type="month" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
            <div className="flex gap-2">
              <Field label="Set all months to (₹)" className="flex-1"><Input type="number" value={fillAll} onChange={(e) => setFillAll(e.target.value)} placeholder="e.g. 30000" /></Field>
              <Button
                onPress={applyAll}
                isDisabled={!months.length}
                variant='secondary'
                className='mb-0.5'>Apply</Button>
            </div>
          </div>

          {!months.length ? (
            <p className="text-sm text-rose-500 mt-4">“To Month” must be the same as or after “From Month”.</p>
          ) : (
            <div className="mt-4 card !p-0 overflow-hidden">
              <div className="overflow-x-auto max-h-72 overflow-y-auto">
                <table className="w-full">
                  <thead className="bg-slate-50 dark:bg-slate-900/60 sticky top-0">
                    <tr>
                      <th className="th">Month</th><th className="th">Total Pay (₹)</th>
                      <th className="th text-right">Base Salary</th><th className="th text-right">Incentive</th>
                      <th className="th">Days</th><th className="th">Loan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {months.map((m) => {
                      const r = rowFor(m)
                      const s = splitTotalPay(emp, r.totalPay)
                      const blank = r.totalPay === '' || r.totalPay == null
                      return (
                        <tr key={m}>
                          <td className="td font-medium whitespace-nowrap">{label(m)}</td>
                          <td className="td"><input className="input !py-1.5 w-28" type="number" placeholder="structure" value={r.totalPay} onChange={(e) => setRow(m, 'totalPay', e.target.value)} /></td>
                          <td className="td text-right font-semibold">{blank ? <span className="text-slate-400">—</span> : money(s.basic)}</td>
                          <td className="td text-right font-semibold text-violet-600">{blank ? <span className="text-slate-400">—</span> : money(s.incentive)}</td>
                          <td className="td"><input className="input !py-1.5 w-16" type="number" value={r.workedDays} onChange={(e) => setRow(m, 'workedDays', e.target.value)} /></td>
                          <td className="td"><input className="input !py-1.5 w-20" type="number" placeholder="0" value={r.loan} onChange={(e) => setRow(m, 'loan', e.target.value)} /></td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              <div className="flex justify-between px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 text-sm">
                <span className="text-slate-500">{months.length} month{months.length === 1 ? '' : 's'} · pay date = last day of each month</span>
                <span className="font-bold">Total: {money(rangeTotal)}</span>
              </div>
            </div>
          )}
        </>
      )}
      <p className="text-xs text-slate-400 mt-4">PF/ESIC/TDS follow the employee's enable toggles. Regenerating a month replaces its existing payslip. All slips are stored in the profile, Document Center & timeline.</p>
    </Modal>
  );
}

// ---------- Internship Offer Letter Modal ----------
function InternshipOfferModal({ emp, open, onClose }) {
  const { settings, addDocument } = useStore()
  const [d, setD] = useState({
    candidateName: emp.name, role: emp.designation, department: emp.department,
    joiningDate: emp.joiningDate, location: emp.location, manager: emp.manager,
    duration: emp.internDuration || settings.defaults?.internDuration || '6 months from the date of joining',
    workingDays: settings.defaults?.internWorkingDays || 'Monday to Friday, 10:00 AM to 7:00 PM',
    stipend: emp.compensation?.basic || 5000,
    date: new Date().toISOString().slice(0, 10),
  })
  useEffect(() => { if (open) setD((p) => ({ ...p, candidateName: emp.name, stipend: emp.compensation?.basic || 5000 })) }, [open, emp])
  const set = (k, v) => setD((p) => ({ ...p, [k]: v }))
  const build = () => internshipOfferLetterHTML(emp, d, settings.company)
  const finalize = (fn, ext) => {
    fn()
    addDocument({ type: 'Internship Offer Letter', name: `${emp.name} — Internship Offer Letter`, empId: emp.id, category: 'Employee', timelineType: 'Internship Offer Letter Generated', format: ext, html: build() })
    onClose()
  }
  return (
    <Modal open={open} onClose={onClose} title="Generate Internship Offer Letter" size="lg"
      footer={<>
        <Button
          leadingIcon={RiDownloadLine}
          onPress={() => exportPDF(build(), 'Internship Offer Letter')}
          variant='secondary'>Preview / PDF</Button>
        <Button onPress={() => finalize(() => exportDOC(build(), `${emp.name}-Internship-Offer.doc`), 'DOCX')} variant='secondary'>Save DOCX</Button>
        <Button
          onPress={() => finalize(() => exportPDF(build(), 'Internship Offer Letter'), 'PDF')}>Generate & Store</Button>
      </>}>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Candidate Name"><Input value={d.candidateName} onChange={(e) => set('candidateName', e.target.value)} /></Field>
        <Field label="Position"><Input value={d.role} onChange={(e) => set('role', e.target.value)} /></Field>
        <Field label="Department"><Input value={d.department} onChange={(e) => set('department', e.target.value)} /></Field>
        <Field label="Date of Joining"><Input type="date" value={d.joiningDate} onChange={(e) => set('joiningDate', e.target.value)} /></Field>
        <Field label="Reporting Manager"><Input value={d.manager} onChange={(e) => set('manager', e.target.value)} /></Field>
        <Field label="Work Location"><Input value={d.location} onChange={(e) => set('location', e.target.value)} /></Field>
        <Field label="Monthly Stipend (₹)"><Input type="number" value={d.stipend} onChange={(e) => set('stipend', e.target.value)} /></Field>
        <Field label="Letter Date"><Input type="date" value={d.date} onChange={(e) => set('date', e.target.value)} /></Field>
        <Field label="Duration" className="sm:col-span-2"><Input value={d.duration} onChange={(e) => set('duration', e.target.value)} /></Field>
        <Field label="Working Days" className="sm:col-span-2"><Input value={d.workingDays} onChange={(e) => set('workingDays', e.target.value)} /></Field>
      </div>
      <p className="text-xs text-slate-400 mt-4">Includes the standard ten internship terms and the acknowledgement block, on the Windesign letterhead.</p>
    </Modal>
  );
}

// ---------- Convert Intern → Full Time Modal ----------
function ConvertInternModal({ emp, open, onClose }) {
  const { convertIntern, nextEmpId, settings, addDocument } = useStore()
  const [d, setD] = useState({
    empId: '', designation: emp.designation, department: emp.department, manager: emp.manager,
    location: emp.location, effectiveDate: new Date().toISOString().slice(0, 10), ctc: 600000,
  })
  useEffect(() => {
    if (open) setD((p) => ({ ...p, empId: nextEmpId('Full Time'), designation: emp.designation, department: emp.department }))
  }, [open]) // eslint-disable-line
  const set = (k, v) => setD((p) => ({ ...p, [k]: v }))

  const submit = (alsoLetter) => {
    const ctc = Number(d.ctc) || 0
    const basic = Math.round((ctc * 0.4) / 12)
    const hra = Math.round(basic * 0.5)
    const compensation = {
      ctc, basic, hra,
      special: Math.max(Math.round(ctc / 12 - basic - hra - 2000), 0),
      other: 2000, bonus: Math.round((ctc * 0.05) / 12),
      pf: Math.round(basic * 0.12), esic: ctc < 252000 ? Math.round((ctc / 12) * 0.0075) : 0,
      tax: Math.round((ctc / 12) * 0.08),
      pfEnabled: true, esicEnabled: true, taxEnabled: true,
    }
    const updated = convertIntern(emp.id, { ...d, ctc, compensation })
    if (alsoLetter && updated) {
      const html = appointmentLetterHTML(updated, { role: d.designation, department: d.department, joiningDate: d.effectiveDate, manager: d.manager, location: d.location }, settings.company)
      exportPDF(html, 'Appointment Letter')
      addDocument({ type: 'Appointment Letter', name: `${emp.name} — Appointment Letter`, empId: emp.id, category: 'Employee', format: 'PDF', html })
    }
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={`Convert to Full Time — ${emp.name}`} size="lg"
      footer={<>
        <Button onPress={onClose} variant='secondary'>Cancel</Button>
        <Button onPress={() => submit(false)} variant='secondary'>Convert Only</Button>
        <Button leadingIcon={RiArrowUpCircleLine} onPress={() => submit(true)}>Convert & Appointment Letter</Button>
      </>}>
      <div className="rounded-xl bg-brand-600/10 p-3 mb-4 text-sm text-slate-600 dark:text-slate-300">
        Internship code <b>{emp.empId}</b> will be retained in the timeline, and a new employee code issued below. {emp.name} will move into the full-time employee list.
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="New Employee ID"><Input value={d.empId} onChange={(e) => set('empId', e.target.value)} /></Field>
        <Field label="Effective Date"><Input type="date" value={d.effectiveDate} onChange={(e) => set('effectiveDate', e.target.value)} /></Field>
        <Field label="Designation"><Input value={d.designation} onChange={(e) => set('designation', e.target.value)} placeholder="Design Engineer" /></Field>
        <Field label="Department"><Select value={d.department} onChange={(e) => set('department', e.target.value)}>{DEPTS.map((x) => <option key={x}>{x}</option>)}</Select></Field>
        <Field label="Reporting Manager"><Input value={d.manager} onChange={(e) => set('manager', e.target.value)} /></Field>
        <Field label="Work Location"><Input value={d.location} onChange={(e) => set('location', e.target.value)} /></Field>
        <Field label="Annual CTC (₹)" className="sm:col-span-2"><Input type="number" value={d.ctc} onChange={(e) => set('ctc', e.target.value)} /></Field>
      </div>
      <p className="text-xs text-slate-400 mt-4">Salary components are recalculated from the CTC, and PF/ESIC/TDS are switched on (editable afterwards).</p>
    </Modal>
  );
}

// ---------- Edit Employee Modal (Personal / Professional / Compensation) ----------
const DEPTS = ['Leadership', 'Design', 'Engineering', 'Marketing', 'People', 'Finance', 'Operations']
const ETYPES = ['Full Time', 'Intern', 'Freelancer', 'Contractor']

function Toggle({ on, onChange, label }) {
  return (
    <button type="button" onClick={() => onChange(!on)}
      className={`flex items-center gap-2 text-sm font-medium ${on ? 'text-slate-700 dark:text-slate-200' : 'text-slate-400'}`}>
      <span className={`relative inline-flex h-5 w-9 items-center rounded-full transition ${on ? 'bg-brand-600' : 'bg-slate-300 dark:bg-slate-600'}`}>
        <span className={`inline-block h-4 w-4 rounded-full bg-white transition ${on ? 'translate-x-4' : 'translate-x-0.5'}`} />
      </span>
      {label}
    </button>
  )
}

function EditEmployeeModal({ emp, open, onClose, section = 'all' }) {
  const { updateEmployee } = useStore()
  const [f, setF] = useState(emp)
  useEffect(() => { setF(emp) }, [emp, open])
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }))
  const c = f.compensation || {}
  const setC = (k, v) => setF((p) => ({ ...p, compensation: { ...p.compensation, [k]: v } }))
  const enabled = (k) => c[k] !== false
  const show = (s) => section === 'all' || section === s

  const save = () => {
    const comp = { ...c, ctc: +c.ctc, basic: +c.basic, hra: +c.hra, special: +c.special, other: +c.other, bonus: +c.bonus, pf: +c.pf, esic: +c.esic, tax: +c.tax }
    updateEmployee(emp.id, {
      name: f.name, email: f.email, mobile: f.mobile, address: f.address, dob: f.dob, emergencyContact: f.emergencyContact,
      designation: f.designation, department: f.department, joiningDate: f.joiningDate, manager: f.manager,
      location: f.location, type: f.type, status: f.status, compensation: comp,
    })
    onClose()
  }
  const titles = { all: 'Edit', personal: 'Edit Personal', professional: 'Edit Professional', compensation: 'Edit Compensation' }

  return (
    <Modal open={open} onClose={onClose} title={`${titles[section]} — ${emp.name}`} size="lg"
      footer={<><Button onPress={onClose} variant='secondary'>Cancel</Button><Button onPress={save}>Save Changes</Button></>}>
      {show('personal') && <>
      <h4 className="font-bold text-sm uppercase tracking-wide text-slate-500 mb-3">Personal</h4>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Full Name"><Input value={f.name || ''} onChange={(e) => set('name', e.target.value)} /></Field>
        <Field label="Email"><Input value={f.email || ''} onChange={(e) => set('email', e.target.value)} /></Field>
        <Field label="Mobile"><Input value={f.mobile || ''} onChange={(e) => set('mobile', e.target.value)} /></Field>
        <Field label="Date of Birth"><Input type="date" value={f.dob || ''} onChange={(e) => set('dob', e.target.value)} /></Field>
        <Field label="Address"><Input value={f.address || ''} onChange={(e) => set('address', e.target.value)} /></Field>
        <Field label="Emergency Contact"><Input value={f.emergencyContact || ''} onChange={(e) => set('emergencyContact', e.target.value)} /></Field>
      </div>
      </>}

      {show('professional') && <>
      <h4 className="font-bold text-sm uppercase tracking-wide text-slate-500 mt-6 mb-3">Professional</h4>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Designation"><Input value={f.designation || ''} onChange={(e) => set('designation', e.target.value)} /></Field>
        <Field label="Department"><Select value={f.department} onChange={(e) => set('department', e.target.value)}>{DEPTS.map((d) => <option key={d}>{d}</option>)}</Select></Field>
        <Field label="Joining Date"><Input type="date" value={f.joiningDate || ''} onChange={(e) => set('joiningDate', e.target.value)} /></Field>
        <Field label="Reporting Manager"><Input value={f.manager || ''} onChange={(e) => set('manager', e.target.value)} /></Field>
        <Field label="Work Location"><Input value={f.location || ''} onChange={(e) => set('location', e.target.value)} /></Field>
        <Field label="Employment Type"><Select value={f.type} onChange={(e) => set('type', e.target.value)}>{ETYPES.map((t) => <option key={t}>{t}</option>)}</Select></Field>
        <Field label="Status"><Select value={f.status} onChange={(e) => set('status', e.target.value)}><option>Active</option><option>Resigned</option><option>Inactive</option></Select></Field>
      </div>
      </>}

      {show('compensation') && <>
      <h4 className="font-bold text-sm uppercase tracking-wide text-slate-500 mt-6 mb-3">Compensation</h4>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <Field label="Annual CTC"><Input type="number" value={c.ctc} onChange={(e) => setC('ctc', e.target.value)} /></Field>
        <Field label="Basic"><Input type="number" value={c.basic} onChange={(e) => setC('basic', e.target.value)} /></Field>
        <Field label="HRA"><Input type="number" value={c.hra} onChange={(e) => setC('hra', e.target.value)} /></Field>
        <Field label="Special Allowance"><Input type="number" value={c.special} onChange={(e) => setC('special', e.target.value)} /></Field>
        <Field label="Other Allowances"><Input type="number" value={c.other} onChange={(e) => setC('other', e.target.value)} /></Field>
        <Field label="Bonus"><Input type="number" value={c.bonus} onChange={(e) => setC('bonus', e.target.value)} /></Field>
      </div>
      <div className="mt-4 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
        <p className="label">Statutory Deductions — enable / disable</p>
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="space-y-2"><Toggle on={enabled('pfEnabled')} onChange={(v) => setC('pfEnabled', v)} label="PF" /><Input type="number" value={c.pf} disabled={!enabled('pfEnabled')} onChange={(e) => setC('pf', e.target.value)} /></div>
          <div className="space-y-2"><Toggle on={enabled('esicEnabled')} onChange={(v) => setC('esicEnabled', v)} label="ESIC" /><Input type="number" value={c.esic} disabled={!enabled('esicEnabled')} onChange={(e) => setC('esic', e.target.value)} /></div>
          <div className="space-y-2"><Toggle on={enabled('taxEnabled')} onChange={(v) => setC('taxEnabled', v)} label="Tax (TDS)" /><Input type="number" value={c.tax} disabled={!enabled('taxEnabled')} onChange={(e) => setC('tax', e.target.value)} /></div>
        </div>
        <p className="text-xs text-slate-400 mt-3">Disabled deductions are excluded from payslips (shown as ₹0).</p>
      </div>
      </>}
    </Modal>
  );
}

const TL_ICON = {
  'Employee Created': RiUserLine, 'Offer Letter Generated': RiQuillPenLine, 'Offer Accepted': RiFileTextLine,
  'Appointment Letter Generated': RiFileAddLine, 'Salary Revision': RiWallet3Line, Promotion: RiAwardLine,
  'Department Change': RiBriefcaseLine, 'Manager Change': RiUserLine, Resignation: RiArrowLeftLine, Exit: RiArrowLeftLine,
  'Payslip Generated': RiBillLine, 'Document Generated': RiFileTextLine,
  'Internship Offer Letter Generated': RiGraduationCapLine, 'Converted to Full Time': RiArrowUpCircleLine,
}

export default function EmployeeProfile() {
  const { id } = useParams()
  const nav = useNavigate()
  const { employees, timeline, documents, payslips, promotions, settings, deleteEmployee, updateEmployee } = useStore()
  const { confirm, node } = useConfirm()
  const emp = employees.find((e) => e.id === id)
  const [tab, setTab] = useState('overview')
  const [modal, setModal] = useState(null)

  if (!emp) return <Card><EmptyState title="Employee not found" action={<Link to="/employees" className="btn-primary">Back to directory</Link>} /></Card>

  const empTimeline = timeline.filter((t) => t.empId === id).sort((a, b) => new Date(b.date) - new Date(a.date))
  const empDocs = documents.filter((d) => d.empId === id)
  const empSlips = payslips.filter((p) => p.empId === id)
  const c = emp.compensation
  const isIntern = emp.type === 'Intern'

  const remove = async () => {
    if (await confirm({ title: 'Delete employee?', message: `${emp.name} and their timeline will be permanently removed.`, danger: true, confirmText: 'Delete' })) {
      deleteEmployee(id)
      nav('/employees')
    }
  }

  return (
    <div>
      {node}
      <Button
        leadingIcon={RiArrowLeftLine}
        onPress={() => nav('/employees')}
        variant='tertiary'
        className='mb-3 -ml-2'>Back to Employees</Button>

      <Card className="mb-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <Avatar name={emp.name} src={emp.photo} size={72} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{emp.name}</h1>
              <Badge>{emp.type}</Badge><Badge>{emp.status}</Badge>
            </div>
            <p className="text-slate-500 dark:text-slate-400">{emp.designation} · {emp.department} · {emp.empId}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              leadingIcon={RiEditLine}
              onPress={() => setModal('edit')}
              variant='secondary'>Edit</Button>
            {isIntern ? (
              <>
                <Button
                  leadingIcon={RiQuillPenLine}
                  onPress={() => setModal('internOffer')}
                  variant='secondary'>Internship Offer</Button>
                <Button
                  leadingIcon={RiBillLine}
                  onPress={() => setModal('payslip')}
                  variant='secondary'>Payslip</Button>
                <Button leadingIcon={RiArrowUpCircleLine} onPress={() => setModal('convert')}>Convert to Full Time</Button>
              </>
            ) : (
              <>
                <Button
                  leadingIcon={RiQuillPenLine}
                  onPress={() => setModal('offer')}
                  variant='secondary'>Offer Letter</Button>
                <Button
                  leadingIcon={RiFileAddLine}
                  onPress={() => setModal('appointment')}
                  variant='secondary'>Appointment</Button>
                <Button
                  leadingIcon={RiAwardLine}
                  onPress={() => setModal('promote')}
                  variant='secondary'>Promote</Button>
                <Button leadingIcon={RiBillLine} onPress={() => setModal('payslip')}>Payslip</Button>
              </>
            )}
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-400">
          {emp.internId && (
            <span className="rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 px-2 py-1 font-medium">
              <RiGraduationCapLine size={11} className="inline mb-0.5 mr-1" />
              Converted from internship {emp.internId}{emp.convertedOn ? ` on ${fmtDate(emp.convertedOn)}` : ''}
            </span>
          )}
          {isIntern && emp.internDuration && (
            <span className="rounded-md bg-violet-500/10 text-violet-700 dark:text-violet-300 px-2 py-1 font-medium">Duration: {emp.internDuration}</span>
          )}
          <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-1">Every action is independent — generate documents in any order.</span>
        </div>
      </Card>

      <div className="mb-4"><Tabs active={tab} onChange={setTab} tabs={[
        { value: 'overview', label: 'Overview' }, { value: 'timeline', label: `Timeline (${empTimeline.length})` },
        { value: 'documents', label: `Documents (${empDocs.length})` }, { value: 'payslips', label: `Payslips (${empSlips.length})` },
      ]} /></div>

      {tab === 'overview' && (
        <div className="grid lg:grid-cols-3 gap-4">
          <Card>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-bold flex items-center gap-2"><RiUserLine size={16} className="text-brand-600" /> Personal</h3>
              <IconButton
                icon={RiEditLine}
                onPress={() => setModal('edit:personal')}
                variant='ghost'
                size='sm'
                aria-label='Edit personal details' />
            </div>
            <InfoRow icon={RiMailLine} label="Email" value={emp.email} />
            <InfoRow icon={RiPhoneLine} label="Mobile" value={emp.mobile} />
            <InfoRow icon={RiMapPinLine} label="Address" value={emp.address} />
            <InfoRow icon={RiCalendarLine} label="Date of Birth" value={emp.dob && fmtDate(emp.dob)} />
            <InfoRow icon={RiPhoneLine} label="Emergency Contact" value={emp.emergencyContact} />
          </Card>
          <Card>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-bold flex items-center gap-2"><RiBriefcaseLine size={16} className="text-brand-600" /> Professional</h3>
              <IconButton
                icon={RiEditLine}
                onPress={() => setModal('edit:professional')}
                variant='ghost'
                size='sm'
                aria-label='Edit professional details' />
            </div>
            <InfoRow icon={RiBriefcaseLine} label="Designation" value={emp.designation} />
            <InfoRow icon={RiBriefcaseLine} label="Department" value={emp.department} />
            <InfoRow icon={RiCalendarLine} label="Joining Date" value={fmtDate(emp.joiningDate)} />
            <InfoRow icon={RiUserLine} label="Reporting Manager" value={emp.manager} />
            <InfoRow icon={RiMapPinLine} label="Work Location" value={emp.location} />
          </Card>
          <Card>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold flex items-center gap-2"><RiWallet3Line size={16} className="text-brand-600" /> Compensation</h3>
              <IconButton
                icon={RiEditLine}
                onPress={() => setModal('edit:compensation')}
                variant='ghost'
                size='sm'
                aria-label='Edit compensation' />
            </div>
            <SalaryRow label="Annual CTC" value={c.ctc} />
            <div className="my-2 border-t border-slate-100 dark:border-slate-800" />
            <SalaryRow label="Basic" value={c.basic} />
            <SalaryRow label="HRA" value={c.hra} />
            <SalaryRow label="Special Allowance" value={c.special} />
            <SalaryRow label="Other Allowances" value={c.other} />
            <SalaryRow label="Bonus" value={c.bonus} />
            <div className="my-2 border-t border-slate-100 dark:border-slate-800" />
            <SalaryRow label="PF" value={c.pf} deduction disabled={c.pfEnabled === false} />
            <SalaryRow label="ESIC" value={c.esic} deduction disabled={c.esicEnabled === false} />
            <SalaryRow label="Tax (TDS)" value={c.tax} deduction disabled={c.taxEnabled === false} />
          </Card>
        </div>
      )}

      {tab === 'timeline' && (
        <Card>
          {empTimeline.length === 0 ? <EmptyState icon={RiTimeLine} title="No timeline events yet" /> : (
            <ol className="relative border-l-2 border-slate-200 dark:border-slate-800 ml-3 space-y-5">
              {empTimeline.map((t) => {
                const Icon = TL_ICON[t.type] || RiFileTextLine
                return (
                  <li key={t.id} className="ml-6">
                    <span className="absolute -left-[13px] grid place-items-center h-6 w-6 rounded-full bg-brand-600 text-white"><Icon size={12} /></span>
                    <div className="flex items-center justify-between flex-wrap gap-1">
                      <p className="font-semibold text-sm text-slate-800 dark:text-slate-100">{t.type}</p>
                      <time className="text-xs text-slate-400">{fmtDateTime(t.date)}</time>
                    </div>
                    {t.note && <p className="text-sm text-slate-500 dark:text-slate-400">{t.note}</p>}
                  </li>
                )
              })}
            </ol>
          )}
        </Card>
      )}

      {tab === 'documents' && (
        <Card className="!p-0 overflow-hidden">
          {empDocs.length === 0 ? <div className="p-5"><EmptyState icon={RiFileTextLine} title="No documents generated" hint="Use the action buttons above to generate offer letters, payslips and more." /></div> : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {empDocs.map((d) => (
                <div key={d.id} className="flex items-center gap-3 px-5 py-3">
                  <div className="grid place-items-center h-9 w-9 rounded-lg bg-brand-600/10 text-brand-600"><RiFileTextLine size={16} /></div>
                  <div className="flex-1 min-w-0"><p className="font-semibold text-sm">{d.type}</p><p className="text-xs text-slate-400">{d.format || 'PDF'} · {fmtDateTime(d.date)}</p></div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === 'payslips' && (
        <Card className="!p-0 overflow-hidden">
          {empSlips.length === 0 ? <div className="p-5"><EmptyState icon={RiBillLine} title="No payslips generated" action={<Button onPress={() => setModal('payslip')}>Generate Payslip</Button>} /></div> : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {empSlips.map((s) => (
                <div key={s.id} className="flex items-center justify-between px-5 py-3">
                  <div>
                    <p className="font-semibold text-sm">{s.monthLabel}</p>
                    <p className="text-xs text-slate-400">
                      Base {money(s.earnings?.basic)} · Incentive {money(s.earnings?.bonus)} · Deductions {money(s.totalDeductions)}
                      {s.totalPay != null && <span className="ml-1.5 text-brand-500 font-medium">custom</span>}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="font-bold text-emerald-600">{money(s.net)}</p>
                    <IconButton
                      icon={RiDownloadLine}
                      onPress={() => exportPDF(payslipHTML(emp, s, settings.company), 'Payslip')}
                      variant='ghost'
                      size='sm'
                      aria-label='Download' />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      <div className="mt-6">
        <Button
          leadingIcon={RiDeleteBinLine}
          onPress={remove}
          variant='tertiary'
          className='text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20'>Delete Employee</Button>
      </div>

      <EditEmployeeModal emp={emp} open={(modal || '').startsWith('edit')} section={(modal || '').split(':')[1] || 'all'} onClose={() => setModal(null)} />
      <InternshipOfferModal emp={emp} open={modal === 'internOffer'} onClose={() => setModal(null)} />
      <ConvertInternModal emp={emp} open={modal === 'convert'} onClose={() => setModal(null)} />
      <OfferModal emp={emp} open={modal === 'offer'} onClose={() => setModal(null)} />
      <AppointmentModal emp={emp} open={modal === 'appointment'} onClose={() => setModal(null)} />
      <PromoteModal emp={emp} open={modal === 'promote'} onClose={() => setModal(null)} />
      <PayslipModal emp={emp} open={modal === 'payslip'} onClose={() => setModal(null)} />
    </div>
  );
}
