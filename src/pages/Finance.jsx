import { RiArrowRightDownLine, RiBillLine, RiCashLine, RiDownloadLine, RiLineChartLine, RiMoneyDollarCircleLine, RiWallet3Line } from '@remixicon/react'
import { useStore } from '../store/StoreContext'
import { PageHeader, Card, StatCard, StatGroup } from '../components/ui'
import { AreaTrend, BarTrend, Donut } from '../components/Charts'
import { money, compactMoney, monthLabel } from '../lib/format'
import { exportCSV } from '../lib/export'

import { Button, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@windesign-ds/react'

function Row({ label, value, tone }) {
  const tones = { green: 'text-status-success-text', red: 'text-fg-danger', brand: 'text-accent-600' }
  return (
    <div className="flex justify-between gap-3 border-b border-line py-2.5 last:border-0">
      <span className="text-body-sm text-fg-tertiary">{label}</span>
      <span className={`text-body-sm-strong tabular-nums ${tones[tone] || 'text-fg'}`}>{value}</span>
    </div>
  )
}

export default function Finance() {
  const { finance } = useStore()
  const f = finance

  const cashflow = f.trend.map((t) => ({ ...t, label: monthLabel(t.month) }))
  const catData = Object.entries(f.expByCategory).map(([name, value]) => ({ name, value }))
  const annualPayroll = f.monthlyPayroll * 12

  return (
    <div>
      <PageHeader title="Finance Dashboard" subtitle="Unified view of revenue, expenses & payroll" icon={RiLineChartLine}
        actions={<Button
          leadingIcon={RiDownloadLine}
          onPress={() => exportCSV(cashflow, [{ key: 'label', label: 'Month' }, { key: 'revenue', label: 'Revenue' }, { key: 'expense', label: 'Expense' }, { key: 'payroll', label: 'Payroll' }, { key: 'profit', label: 'Profit' }], 'cashflow.csv')}
          variant='secondary'>Cash Flow CSV</Button>} />

      <StatGroup className="mb-4">
        <StatCard label="Total Revenue (Booked)" value={compactMoney(f.revenueBooked)} icon={RiMoneyDollarCircleLine} tone="brand" />
        <StatCard label="Total Expenses" value={compactMoney(f.expenseTotal)} icon={RiArrowRightDownLine} tone="red" />
        <StatCard label="Payroll (Annual)" value={compactMoney(annualPayroll)} sub={compactMoney(f.monthlyPayroll) + '/mo'} icon={RiWallet3Line} tone="violet" />
        <StatCard label="Net Profit" value={compactMoney(f.netProfit)} sub="Revenue − Expenses" icon={f.netProfit >= 0 ? RiLineChartLine : RiArrowRightDownLine} tone={f.netProfit >= 0 ? 'green' : 'red'} />
      </StatGroup>
      <StatGroup className="mb-6">
        <StatCard label="Collected Revenue" value={compactMoney(f.collected)} sub="Cash in bank" icon={RiCashLine} tone="green" />
        <StatCard label="Outstanding Invoices" value={compactMoney(f.outstanding)} sub={`${f.pendingCount} pending`} icon={RiBillLine} tone="amber" />
        <StatCard label="Pending Payments" value={f.pendingCount} icon={RiBillLine} tone="amber" />
        <StatCard label="Profit Margin" value={f.revenueBooked ? Math.round((f.netProfit / f.revenueBooked) * 100) + '%' : '—'} icon={RiLineChartLine} tone="brand" />
      </StatGroup>

      <div className="grid lg:grid-cols-3 gap-4 mb-4">
        <Card className="lg:col-span-2" title="Revenue vs expense" panelClassName="p-4">
          <BarTrend data={f.trend} keys={[{ key: 'revenue', label: 'Revenue', tone: 'accent' }, { key: 'expense', label: 'Expense', tone: 'danger' }]} height={280} />
        </Card>
        <Card title="Expense breakdown" panelClassName="p-4">
          <Donut data={catData} height={280} />
        </Card>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2" title="Profit trend" panelClassName="p-4">
          <AreaTrend data={f.trend} keys={[{ key: 'profit', label: 'Net Profit', tone: 'accent' }]} height={260} />
        </Card>
        <Card title="Profit & loss summary" panelClassName="px-4 py-2">
          <Row label="Revenue (booked)" value={money(f.revenueBooked)} tone="brand" />
          <Row label="Operating Expenses" value={'− ' + money(f.expenseTotal)} tone="red" />
          <Row label="Payroll (annual)" value={'− ' + money(annualPayroll)} tone="red" />
          <div className="mt-1 border-t border-line-field pt-1">
            <Row label="Net Profit" value={money(f.netProfit - annualPayroll)} tone={f.netProfit - annualPayroll >= 0 ? 'green' : 'red'} />
          </div>
          <div className="my-2 rounded-control-md bg-muted p-3">
            <p className="text-caption text-fg-tertiary">Cash position (collected − expenses)</p>
            <p className="mt-1 truncate text-title-md-strong tabular-nums text-fg">{money(f.collected - f.expenseTotal)}</p>
          </div>
        </Card>
      </div>

      <Card className="mt-4" title="Cash flow report" description="Monthly" panelClassName="overflow-hidden">
        <Table aria-label="Cash flow report">
          <TableHeader>
            <TableHead id="month" label="Month" isRowHeader />
            <TableHead id="revenue" label="Revenue" className="text-end" />
            <TableHead id="expense" label="Expense" className="text-end" />
            <TableHead id="payroll" label="Payroll" className="text-end" />
            <TableHead id="profit" label="Profit" className="text-end" />
          </TableHeader>
          <TableBody items={cashflow.map((m) => ({ ...m, id: m.month }))}>
            {(m) => (
              <TableRow id={m.id}>
                <TableCell className="text-body-sm-strong text-fg">{m.label}</TableCell>
                <TableCell className="text-end tabular-nums">{money(m.revenue)}</TableCell>
                <TableCell className="text-end tabular-nums text-fg-danger">{money(m.expense - m.payroll)}</TableCell>
                <TableCell className="text-end tabular-nums">{money(m.payroll)}</TableCell>
                <TableCell className={`text-end tabular-nums text-body-sm-strong ${m.profit >= 0 ? 'text-status-success-text' : 'text-fg-danger'}`}>{money(m.profit)}</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
