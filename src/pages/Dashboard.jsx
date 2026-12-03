import { useNavigate } from 'react-router-dom'
import { Button, Link } from '@windesign-ds/react'
import {
  RiAddLine, RiArrowRightDownLine, RiArrowRightUpLine, RiAwardLine, RiBillLine, RiFileTextLine, RiGraduationCapLine,
  RiGroupLine, RiLineChartLine, RiMoneyDollarCircleLine, RiMoneyRupeeCircleLine, RiTimeLine, RiUserFollowLine, RiWallet3Line,
} from '@remixicon/react'
import { useStore } from '../store/StoreContext'
import { StatCard, StatGroup, Card, PageHeader, Avatar, Badge } from '../components/ui'
import { AreaTrend, BarTrend, LineTrend } from '../components/Charts'
import { money, compactMoney, fmtDate, relativeTime, monthLabel } from '../lib/format'

// A framed list card with a "View all" link in the shell.
function Section({ title, to, children }) {
  return (
    <Card
      title={title}
      action={to && <Link href={to} variant="quiet" className="inline-flex items-center gap-0.5 text-body-sm-strong">View all <RiArrowRightUpLine className="size-3.5" aria-hidden /></Link>}
      panelClassName="overflow-hidden"
    >
      {children}
    </Card>
  )
}

function ChartCard({ title, children }) {
  return (
    <Card title={title} panelClassName="p-4">
      {children}
    </Card>
  )
}

export default function Dashboard() {
  const { finance, employees, invoices, expenses, promotions, activity, clients } = useStore()
  const f = finance
  const e = f.empStats

  const recentInvoices = [...invoices].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5)
  const recentExpenses = [...expenses].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5)
  const upcomingPayroll = employees.filter((x) => x.status === 'Active').slice(0, 5)
  const recentPromotions = [...promotions].sort((a, b) => new Date(b.effectiveDate) - new Date(a.effectiveDate)).slice(0, 4)
  const clientName = (id) => clients.find((c) => c.id === id)?.company || '—'
  const nav = useNavigate()

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle="Your complete business at a glance"
        icon={RiLineChartLine}
        actions={
          <>
            <Button variant="secondary" leadingIcon={RiAddLine} onPress={() => nav('/invoices')}>Invoice</Button>
            <Button leadingIcon={RiAddLine} onPress={() => nav('/employees')}>Employee</Button>
          </>
        }
      />

      {/* KPI row */}
      <StatGroup className="mb-4">
        <StatCard label="Revenue (This Month)" value={compactMoney(f.thisMonthRevenue)} sub="Booked invoices" icon={RiMoneyRupeeCircleLine} tone="brand" />
        <StatCard label="Expenses (This Month)" value={compactMoney(f.thisMonthExpense)} sub="Operating spend" icon={RiArrowRightDownLine} tone="red" />
        <StatCard label="Net Profit (Month)" value={compactMoney(f.monthProfit)} sub="Revenue − Exp − Payroll" icon={f.monthProfit >= 0 ? RiLineChartLine : RiArrowRightDownLine} tone={f.monthProfit >= 0 ? 'green' : 'red'} />
        <StatCard label="Collected (All-time)" value={compactMoney(f.collected)} sub="Cash received" icon={RiMoneyDollarCircleLine} tone="violet" />
      </StatGroup>
      <StatGroup className="mb-6">
        <StatCard label="Pending Invoices" value={f.pendingCount} sub={compactMoney(f.outstanding) + ' outstanding'} icon={RiTimeLine} tone="amber" />
        <StatCard label="Paid Invoices" value={f.paidCount} sub="Settled in full" icon={RiBillLine} tone="green" />
        <StatCard label="Total Employees" value={e.total} sub={`${e.active} active`} icon={RiGroupLine} tone="brand" />
        <StatCard label="Interns" value={e.interns} sub={`${e.freelancers} freelancers · ${e.contractors} contractors`} icon={RiGraduationCapLine} tone="violet" />
      </StatGroup>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-4 mb-4">
        <ChartCard title="Revenue vs Expense">
          <BarTrend data={f.trend} keys={[{ key: 'revenue', label: 'Revenue', tone: 'accent' }, { key: 'expense', label: 'Expense', tone: 'danger' }]} />
        </ChartCard>
        <ChartCard title="Profit Trend">
          <AreaTrend data={f.trend} keys={[{ key: 'profit', label: 'Profit', tone: 'accent' }]} />
        </ChartCard>
      </div>
      <div className="grid lg:grid-cols-3 gap-4 mb-6">
        <ChartCard title="Revenue Trend">
          <AreaTrend data={f.trend} keys={[{ key: 'revenue', label: 'Revenue' }]} height={200} />
        </ChartCard>
        <ChartCard title="Expense Trend">
          <AreaTrend data={f.trend} keys={[{ key: 'expense', label: 'Expense', tone: 'danger' }]} height={200} />
        </ChartCard>
        <ChartCard title="Invoice Collection Trend">
          <LineTrend data={f.trend} keys={[{ key: 'collection', label: 'Collected', tone: 'accent' }]} height={200} />
        </ChartCard>
      </div>

      {/* Activity grid */}
      <div className="grid lg:grid-cols-2 gap-4 mb-4">
        <Section title="Recent Invoices" to="/invoices">
          <div className="divide-y divide-line">
            {recentInvoices.map((inv) => (
              <div key={inv.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-body-sm-strong text-fg">{inv.number}</p>
                  <p className="text-caption text-fg-tertiary truncate">{clientName(inv.clientId)} · {fmtDate(inv.date)}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1 text-right">
                  <p className="text-body-sm-strong">{money(inv.total, inv.currency)}</p>
                  <Badge>{inv.status}</Badge>
                </div>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Recent Expenses" to="/expenses">
          <div className="divide-y divide-line">
            {recentExpenses.map((ex) => (
              <div key={ex.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-body-sm-strong text-fg truncate">{ex.name}</p>
                  <p className="text-caption text-fg-tertiary truncate">{ex.category} · {ex.vendor || '—'} · {fmtDate(ex.date)}</p>
                </div>
                <p className="shrink-0 text-body-sm-strong tabular-nums text-fg-danger">− {money(ex.amount)}</p>
              </div>
            ))}
          </div>
        </Section>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <Section title="Upcoming Salary Payments" to="/payroll">
          <div className="divide-y divide-line">
            {upcomingPayroll.map((emp) => (
              <div key={emp.id} className="flex items-center gap-3 px-4 py-3">
                <Avatar name={emp.name} size={36} />
                <div className="min-w-0 flex-1">
                  <p className="text-body-sm-strong text-fg truncate">{emp.name}</p>
                  <p className="text-caption text-fg-tertiary">{emp.designation}</p>
                </div>
                <p className="shrink-0 text-body-sm-strong tabular-nums">{compactMoney((emp.compensation?.ctc || 0) / 12)}</p>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Recent Promotions" to="/employees">
          {recentPromotions.length === 0 ? (
            <p className="px-5 py-8 text-center text-body-sm text-fg-tertiary">No promotions yet.</p>
          ) : (
            <div className="divide-y divide-line">
              {recentPromotions.map((p) => {
                const emp = employees.find((x) => x.id === p.empId)
                return (
                  <div key={p.id} className="flex items-center gap-3 px-4 py-3">
                    <div className="grid size-9 shrink-0 place-items-center rounded-control-md border border-line bg-surface text-status-warning-text shadow-raised"><RiAwardLine className="size-4" aria-hidden /></div>
                    <div className="min-w-0 flex-1">
                      <p className="text-body-sm-strong text-fg truncate">{emp?.name}</p>
                      <p className="text-caption text-fg-tertiary truncate">→ {p.toDesignation} · {fmtDate(p.effectiveDate)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Section>

        <Section title="Recent Activity" to="/reports">
          <div className="divide-y divide-line">
            {activity.slice(0, 6).map((a) => (
              <div key={a.id} className="px-4 py-3">
                <p className="line-clamp-2 break-words text-body-sm text-fg" title={a.message}>{a.message}</p>
                <p className="text-caption text-fg-tertiary mt-0.5">{a.type} · {relativeTime(a.date)}</p>
              </div>
            ))}
          </div>
        </Section>
      </div>
    </div>
  );
}
