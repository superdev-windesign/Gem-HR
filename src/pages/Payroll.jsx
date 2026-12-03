import { useMemo, useState } from 'react'
import { RiBillLine, RiDownloadLine, RiLineChartLine, RiPlayLine, RiWallet3Line } from '@remixicon/react'
import { useStore } from '../store/StoreContext'
import { PageHeader, Card, StatCard, StatGroup, Modal, Field, Input, Avatar, Badge, EmptyState, Tabs } from '../components/ui'
import { BarTrend } from '../components/Charts'
import { money, compactMoney, fmtDate, monthLabel } from '../lib/format'
import { exportPDF } from '../lib/export'
import { payslipHTML } from '../lib/documents'

import { Button, IconButton, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@windesign-ds/react'

export default function Payroll() {
  const { employees, payslips, runPayroll, generatePayslip, settings, finance } = useStore()
  const [tab, setTab] = useState('overview')
  const [runOpen, setRunOpen] = useState(false)
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7))
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10))

  const active = employees.filter((e) => e.status === 'Active')
  const monthlyCost = active.reduce((s, e) => s + (e.compensation?.ctc || 0) / 12, 0)
  const netMonthly = active.reduce((s, e) => {
    const c = e.compensation
    return s + (c.basic + c.hra + c.special + c.other + c.bonus - c.pf - c.esic - c.tax)
  }, 0)

  // Payroll trend = monthly payroll constant across the finance trend
  const payrollTrend = finance.trend.map((t) => ({ month: t.month, payroll: t.payroll }))

  const ledger = useMemo(() => {
    const byMonth = {}
    payslips.forEach((p) => {
      byMonth[p.month] = byMonth[p.month] || { month: p.month, label: p.monthLabel, count: 0, gross: 0, deductions: 0, net: 0 }
      byMonth[p.month].count++
      byMonth[p.month].gross += p.gross
      byMonth[p.month].deductions += p.totalDeductions
      byMonth[p.month].net += p.net
    })
    return Object.values(byMonth).sort((a, b) => b.month.localeCompare(a.month))
  }, [payslips])

  const doRun = () => { runPayroll(month, payDate); setRunOpen(false); setTab('history') }

  return (
    <div>
      <PageHeader title="Payroll Management" subtitle="Run payroll, generate payslips & track salary spend" icon={RiWallet3Line}
        actions={<Button leadingIcon={RiPlayLine} onPress={() => setRunOpen(true)}>Run Monthly Payroll</Button>} />

      <StatGroup className="mb-6">
        <StatCard label="Monthly Payroll" value={compactMoney(monthlyCost)} sub="Gross CTC basis" icon={RiWallet3Line} tone="brand" />
        <StatCard label="Net Disbursed / mo" value={compactMoney(netMonthly)} sub="After deductions" icon={RiLineChartLine} tone="green" />
        <StatCard label="Active Headcount" value={active.length} sub={`${employees.length} total`} icon={RiBillLine} tone="violet" />
        <StatCard label="Payslips Generated" value={payslips.length} sub={`${ledger.length} pay cycles`} icon={RiBillLine} tone="amber" />
      </StatGroup>

      <div className="mb-4"><Tabs active={tab} onChange={setTab} tabs={[
        { value: 'overview', label: 'Salary Register' }, { value: 'history', label: 'Salary Ledger' }, { value: 'trend', label: 'Payroll Trend' },
      ]} /></div>

      {tab === 'overview' && (
        <Card panelClassName="overflow-hidden">
          <Table aria-label="Salary register">
            <TableHeader>
              <TableHead id="emp" label="Employee" isRowHeader />
              <TableHead id="basic" label="Basic" className="text-end" />
              <TableHead id="hra" label="HRA" className="text-end" />
              <TableHead id="allow" label="Allowances" className="text-end" />
              <TableHead id="ded" label="Deductions" className="text-end" />
              <TableHead id="net" label="Net / mo" className="text-end" />
              <TableHead id="actions" label="Actions" hideLabel className="w-14" />
            </TableHeader>
            <TableBody items={active}>
              {(e) => {
                const c = e.compensation
                const allow = c.special + c.other + c.bonus
                const ded = c.pf + c.esic + c.tax
                const net = c.basic + c.hra + allow - ded
                return (
                  <TableRow id={e.id}>
                    <TableCell textValue={e.name}>
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar name={e.name} size={32} />
                        <div className="min-w-0"><p className="truncate text-body-sm-strong text-fg">{e.name}</p><p className="truncate text-caption text-fg-tertiary">{e.designation}</p></div>
                      </div>
                    </TableCell>
                    <TableCell className="text-end tabular-nums">{money(c.basic)}</TableCell>
                    <TableCell className="text-end tabular-nums">{money(c.hra)}</TableCell>
                    <TableCell className="text-end tabular-nums">{money(allow)}</TableCell>
                    <TableCell className="text-end tabular-nums text-fg-danger">− {money(ded)}</TableCell>
                    <TableCell className="text-end tabular-nums text-body-sm-strong text-fg">{money(net)}</TableCell>
                    <TableCell>
                      <IconButton icon={RiDownloadLine} variant="ghost" size="sm" aria-label={`Payslip for ${e.name}`}
                        onPress={() => { const s = generatePayslip(e.id, month, payDate); if (s) exportPDF(payslipHTML(e, s, settings.company), 'Payslip') }} />
                    </TableCell>
                  </TableRow>
                )
              }}
            </TableBody>
          </Table>
        </Card>
      )}

      {tab === 'history' && (
        ledger.length === 0 ? <Card><EmptyState icon={RiBillLine} title="No payroll runs yet" hint="Run monthly payroll to populate the salary ledger." action={<Button onPress={() => setRunOpen(true)}>Run Payroll</Button>} /></Card> : (
          <div className="space-y-4">
            {ledger.map((m) => (
              <Card
                key={m.month}
                title={m.label}
                action={
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-body-sm text-fg-secondary">
                    <span className="text-fg-tertiary">{m.count} slips</span>
                    <span>Gross <b className="tabular-nums text-fg">{money(m.gross)}</b></span>
                    <span>Net <b className="tabular-nums text-status-success-text">{money(m.net)}</b></span>
                  </div>
                }
                panelClassName="overflow-hidden"
              >
                <ul className="divide-y divide-line">
                  {payslips.filter((p) => p.month === m.month).map((p) => {
                    const emp = employees.find((e) => e.id === p.empId)
                    return (
                      <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                        <div className="flex min-w-0 items-center gap-3"><Avatar name={emp?.name || '?'} size={28} /><span className="truncate text-body-sm-strong text-fg">{emp?.name}</span></div>
                        <div className="flex shrink-0 items-center gap-3">
                          <span className="text-body-sm-strong tabular-nums text-fg">{money(p.net)}</span>
                          <IconButton icon={RiDownloadLine} variant="ghost" size="sm" aria-label={`Download payslip for ${emp?.name || 'employee'}`} onPress={() => emp && exportPDF(payslipHTML(emp, p, settings.company), 'Payslip')} />
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </Card>
            ))}
          </div>
        )
      )}

      {tab === 'trend' && (
        <Card title="Payroll cost" description="Last 12 months" panelClassName="p-4">
          <BarTrend data={payrollTrend} keys={[{ key: 'payroll', label: 'Payroll', tone: 'accent' }]} height={300} />
        </Card>
      )}

      <Modal open={runOpen} onClose={() => setRunOpen(false)} title="Run Monthly Payroll" size="sm"
        footer={<><Button onPress={() => setRunOpen(false)} variant='secondary'>Cancel</Button><Button leadingIcon={RiPlayLine} onPress={doRun}>Generate {active.length} payslips</Button></>}>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Pay Month"><Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} /></Field>
          <Field label="Pay Date"><Input type="date" value={payDate} onChange={(e) => setPayDate(e.target.value)} /></Field>
        </div>
        <p className="mt-4 text-body-sm text-fg-secondary">This generates payslips for all <b>{active.length} active employees</b> and records them in the ledger, each employee's profile, and the activity log.</p>
      </Modal>
    </div>
  );
}
