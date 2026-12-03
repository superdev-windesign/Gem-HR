import { useState } from 'react'
import { RiAwardLine, RiBankCardLine, RiBarChartBoxLine, RiBillLine, RiBuilding2Line, RiDownloadLine, RiFileTextLine, RiGroupLine, RiLineChartLine, RiPulseLine } from '@remixicon/react'
import { useStore, toINR } from '../store/StoreContext'
import { PageHeader, Card, Badge, EmptyState } from '../components/ui'
import { exportCSV, exportExcel, exportJSON } from '../lib/export'
import { money, compactMoney, fmtDate, fmtDateTime, relativeTime } from '../lib/format'

import { Button, Tab, TabList, Tabs, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@windesign-ds/react'

const REPORTS = [
  { value: 'employees', label: 'Employees', icon: RiGroupLine },
  { value: 'payroll', label: 'Payroll', icon: RiBankCardLine },
  { value: 'promotions', label: 'Promotions', icon: RiAwardLine },
  { value: 'invoices', label: 'Invoices', icon: RiBillLine },
  { value: 'revenue', label: 'Revenue', icon: RiLineChartLine },
  { value: 'expenses', label: 'Expenses', icon: RiBankCardLine },
  { value: 'clients', label: 'Clients', icon: RiBuilding2Line },
  { value: 'cashflow', label: 'Cash Flow', icon: RiLineChartLine },
  { value: 'activity', label: 'Activity Log', icon: RiPulseLine },
]

export default function Reports() {
  const store = useStore()
  const { employees, payslips, promotions, invoices, clients, expenses, activity, finance } = store
  const [report, setReport] = useState('employees')

  const clientName = (id) => clients.find((c) => c.id === id)?.company || '—'
  const empName = (id) => employees.find((e) => e.id === id)?.name || '—'

  const data = {
    employees: { rows: employees, cols: [{ key: 'empId', label: 'ID' }, { key: 'name', label: 'Name' }, { key: 'designation', label: 'Designation' }, { key: 'department', label: 'Department' }, { key: 'type', label: 'Type' }, { key: 'ctc', label: 'CTC', value: (e) => e.compensation?.ctc }, { key: 'status', label: 'Status' }] },
    payroll: { rows: payslips, cols: [{ key: 'monthLabel', label: 'Month' }, { key: 'emp', label: 'Employee', value: (p) => empName(p.empId) }, { key: 'gross', label: 'Gross' }, { key: 'totalDeductions', label: 'Deductions' }, { key: 'net', label: 'Net' }] },
    promotions: { rows: promotions, cols: [{ key: 'emp', label: 'Employee', value: (p) => empName(p.empId) }, { key: 'fromDesignation', label: 'From' }, { key: 'toDesignation', label: 'To' }, { key: 'fromSalary', label: 'Old CTC' }, { key: 'toSalary', label: 'New CTC' }, { key: 'effectiveDate', label: 'Effective', value: (p) => fmtDate(p.effectiveDate) }] },
    invoices: { rows: invoices, cols: [{ key: 'number', label: 'Number' }, { key: 'client', label: 'Client', value: (i) => clientName(i.clientId) }, { key: 'date', label: 'Date', value: (i) => fmtDate(i.date) }, { key: 'total', label: 'Total' }, { key: 'amountPaid', label: 'Paid' }, { key: 'currency', label: 'Currency' }, { key: 'status', label: 'Status' }] },
    revenue: { rows: invoices.filter((i) => i.amountPaid > 0), cols: [{ key: 'number', label: 'Number' }, { key: 'client', label: 'Client', value: (i) => clientName(i.clientId) }, { key: 'amountPaid', label: 'Collected' }, { key: 'inr', label: 'INR Equiv', value: (i) => Math.round(toINR(i.amountPaid, i.currency)) }, { key: 'currency', label: 'Currency' }] },
    expenses: { rows: expenses, cols: [{ key: 'date', label: 'Date', value: (e) => fmtDate(e.date) }, { key: 'name', label: 'Name' }, { key: 'category', label: 'Category' }, { key: 'vendor', label: 'Vendor' }, { key: 'amount', label: 'Amount' }, { key: 'paymentMethod', label: 'Method' }] },
    clients: { rows: clients, cols: [{ key: 'company', label: 'Company' }, { key: 'name', label: 'Contact' }, { key: 'email', label: 'Email' }, { key: 'country', label: 'Country' }, { key: 'currency', label: 'Currency' }] },
    cashflow: { rows: finance.trend, cols: [{ key: 'month', label: 'Month' }, { key: 'revenue', label: 'Revenue' }, { key: 'expense', label: 'Expense' }, { key: 'payroll', label: 'Payroll' }, { key: 'profit', label: 'Profit' }] },
    activity: { rows: activity, cols: [{ key: 'date', label: 'Date', value: (a) => fmtDateTime(a.date) }, { key: 'type', label: 'Type' }, { key: 'message', label: 'Detail' }] },
  }

  const current = data[report]
  const meta = REPORTS.find((r) => r.value === report)

  return (
    <div>
      <PageHeader title="Reports & Analytics" subtitle="Generate and export reports across every module" icon={RiBarChartBoxLine}
        actions={<>
          <Button
            leadingIcon={RiDownloadLine}
            onPress={() => exportCSV(current.rows, current.cols, `${report}-report.csv`)}
            variant='secondary'>CSV</Button>
          <Button
            leadingIcon={RiDownloadLine}
            onPress={() => exportExcel(current.rows, current.cols, `${report}-report.xls`, meta.label + ' Report')}
            variant='secondary'>Excel</Button>
          <Button
            leadingIcon={RiDownloadLine}
            onPress={() => exportJSON(current.rows, `${report}-report.json`)}
            variant='secondary'>JSON</Button>
          <Button leadingIcon={RiFileTextLine} onPress={() => window.print()}>Print / PDF</Button>
        </>} />

      <Card
        id="print-area"
        title={`${meta.label} report`}
        description={`${current.rows.length} records · generated ${fmtDate(new Date())}`}
        toolbar={
          <div className="-mx-1 w-full overflow-x-auto px-1 print:hidden">
            <Tabs selectedKey={report} onSelectionChange={(k) => setReport(String(k))}>
              <TabList aria-label="Report">
                {REPORTS.map((r) => <Tab key={r.value} id={r.value} icon={r.icon} count={data[r.value].rows.length}>{r.label}</Tab>)}
              </TabList>
            </Tabs>
          </div>
        }
        panelClassName="overflow-hidden"
      >
        {current.rows.length === 0 ? (
          <EmptyState icon={meta.icon} title="No data for this report yet" />
        ) : (
          <Table aria-label={`${meta.label} report`} key={report}>
            <TableHeader columns={current.cols.map((c, i) => ({ ...c, id: c.key, isRowHeader: i === 0 }))}>
              {(c) => <TableHead id={c.id} label={c.label} isRowHeader={c.isRowHeader} />}
            </TableHeader>
            <TableBody items={current.rows.map((row, i) => ({ row, id: row.id || i }))}>
              {({ row, id }) => (
                <TableRow id={id} columns={current.cols.map((c) => ({ ...c, id: c.key }))}>
                  {(c) => {
                    const v = typeof c.value === 'function' ? c.value(row) : row[c.key]
                    const isMoney = ['ctc', 'gross', 'net', 'totalDeductions', 'total', 'amountPaid', 'amount', 'fromSalary', 'toSalary', 'revenue', 'expense', 'payroll', 'profit', 'inr', 'Collected'].includes(c.key)
                    return (
                      <TableCell textValue={String(v ?? '')} className={isMoney ? 'tabular-nums' : undefined}>
                        {c.key === 'status' || c.key === 'type' ? <Badge tone="Draft">{v}</Badge> : <span className="block max-w-80 truncate" title={String(v ?? '')}>{isMoney ? money(v) : v}</span>}
                      </TableCell>
                    )
                  }}
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
