import { useMemo, useState } from 'react'
import { RiAwardLine, RiBillLine, RiDownloadLine, RiEyeLine, RiFileList2Line, RiFileShieldLine, RiFileTextLine, RiQuillPenLine } from '@remixicon/react'
import { useStore } from '../store/StoreContext'
import { PageHeader, Card, SearchInput, Badge, EmptyState, Modal } from '../components/ui'
import { fmtDateTime } from '../lib/format'
import { invoiceHTML, payslipHTML } from '../lib/documents'
import { exportPDF, exportDOC } from '../lib/export'

import { Button, IconButton, Tab, TabList, Tabs, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@windesign-ds/react'

const TYPE_ICON = {
  'Offer Letter': RiQuillPenLine, 'Appointment Letter': RiFileShieldLine, 'Promotion Letter': RiAwardLine,
  Payslip: RiBillLine, Invoice: RiBillLine, Contract: RiFileList2Line, Certificate: RiFileTextLine,
}
const TYPES = ['All', 'Offer Letter', 'Appointment Letter', 'Promotion Letter', 'Payslip', 'Invoice', 'Contract', 'Certificate']

export default function Documents() {
  const { documents, employees, invoices, payslips, clients, settings } = useStore()
  const [q, setQ] = useState('')
  const [type, setType] = useState('All')
  const [preview, setPreview] = useState(null) // { name, html }

  const company = settings.company

  // Aggregate every document-like record into one repository, each with its renderable HTML.
  const all = useMemo(() => {
    const emp = (id) => employees.find((e) => e.id === id)
    const list = []

    documents.forEach((d) =>
      list.push({ id: d.id, type: d.type, name: d.name || d.type, owner: emp(d.empId)?.name || '—', date: d.date, format: d.format || 'PDF', html: d.html || null })
    )
    invoices.forEach((i) => {
      const cl = clients.find((c) => c.id === i.clientId)
      list.push({ id: 'inv-' + i.id, type: 'Invoice', name: i.number, owner: cl?.company || '—', date: i.date, format: 'PDF', html: invoiceHTML(i, cl, company) })
    })
    payslips.forEach((p) => {
      const e = emp(p.empId)
      list.push({ id: 'ps-' + p.id, type: 'Payslip', name: `${e?.name || 'Payslip'} — ${p.monthLabel}`, owner: e?.name || '—', date: p.payDate, format: 'PDF', html: e ? payslipHTML(e, p, company) : null })
    })
    return list.sort((a, b) => new Date(b.date) - new Date(a.date))
  }, [documents, invoices, payslips, employees, clients, company])

  const filtered = all.filter((d) => {
    if (type !== 'All' && d.type !== type) return false
    if (q && ![d.name, d.type, d.owner].join(' ').toLowerCase().includes(q.toLowerCase())) return false
    return true
  })

  const counts = TYPES.slice(1).map((t) => ({ type: t, n: all.filter((d) => d.type === t).length }))
  const fileBase = (name) => name.replace(/[^a-z0-9]+/gi, '-')

  return (
    <div>
      <PageHeader title="Document Center" subtitle={`${all.length} documents across the company`} icon={RiFileTextLine} />

      <Card
        toolbar={
          <div className="flex w-full min-w-0 flex-col gap-2">
            <div className="-mx-1 overflow-x-auto px-1">
              <Tabs selectedKey={type} onSelectionChange={(k) => setType(String(k))}>
                <TabList aria-label="Document type">
                  <Tab id="All" count={all.length}>All</Tab>
                  {counts.map((c) => <Tab key={c.type} id={c.type} icon={TYPE_ICON[c.type]} count={c.n}>{c.type}</Tab>)}
                </TabList>
              </Tabs>
            </div>
            <SearchInput value={q} onChange={setQ} placeholder="Search by name, owner, type…" className="sm:max-w-sm" />
          </div>
        }
        panelClassName="overflow-hidden"
      >
        {filtered.length === 0 ? (
          <EmptyState icon={RiFileTextLine} title="No documents found" hint="Generate offer letters, payslips and invoices. They all land here automatically." />
        ) : (
          <Table aria-label="Documents">
            <TableHeader>
              <TableHead id="name" label="Document" isRowHeader />
              <TableHead id="type" label="Type" />
              <TableHead id="owner" label="Owner" />
              <TableHead id="format" label="Format" />
              <TableHead id="date" label="Date" />
              <TableHead id="actions" label="Actions" className="text-end" />
            </TableHeader>
            <TableBody items={filtered}>
              {(d) => {
                const Icon = TYPE_ICON[d.type] || RiFileTextLine
                return (
                  <TableRow id={d.id}>
                    <TableCell textValue={d.name}>
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="grid size-8 shrink-0 place-items-center rounded-control-md border border-line bg-surface text-accent-600 shadow-raised"><Icon className="size-4" aria-hidden /></div>
                        <span className="truncate text-body-sm-strong text-fg" title={d.name}>{d.name}</span>
                      </div>
                    </TableCell>
                    <TableCell><Badge tone="Draft">{d.type}</Badge></TableCell>
                    <TableCell><span className="block truncate" title={d.owner}>{d.owner}</span></TableCell>
                    <TableCell className="text-fg-tertiary">{d.format}</TableCell>
                    <TableCell className="whitespace-nowrap text-fg-tertiary">{fmtDateTime(d.date)}</TableCell>
                    <TableCell>
                      {d.html ? (
                        <div className="flex justify-end gap-1">
                          <IconButton icon={RiEyeLine} variant="ghost" size="sm" aria-label={`View ${d.name}`} onPress={() => setPreview({ name: d.name, html: d.html })} />
                          <IconButton icon={RiDownloadLine} variant="ghost" size="sm" aria-label={`Download ${d.name} as PDF`} onPress={() => exportPDF(d.html, d.name)} />
                          <Button variant="tertiary" size="sm" onPress={() => exportDOC(d.html, fileBase(d.name) + '.doc')}>DOC</Button>
                        </div>
                      ) : <span className="block text-end text-caption text-fg-tertiary">No preview</span>}
                    </TableCell>
                  </TableRow>
                )
              }}
            </TableBody>
          </Table>
        )}
      </Card>

      <Modal open={!!preview} onClose={() => setPreview(null)} title={preview?.name || 'Document'} size="lg"
        footer={preview && <>
          <Button onPress={() => exportDOC(preview.html, fileBase(preview.name) + '.doc')} variant='secondary'>Save DOCX</Button>
          <Button leadingIcon={RiDownloadLine} onPress={() => exportPDF(preview.html, preview.name)}>Download PDF</Button>
        </>}>
        {preview && <div data-theme="light" className="overflow-x-auto rounded-control-md border border-line bg-surface p-4 text-fg" dangerouslySetInnerHTML={{ __html: preview.html }} />}
      </Modal>
    </div>
  );
}
