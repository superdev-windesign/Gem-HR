import {useState} from 'react'
import {useStore} from '../store/StoreContext'
import {Modal,Select} from './ui'
import {fyLabel} from '../lib/invoicing'
import {money} from '../lib/format'
import { Button, Checkbox, Disclosure } from '@windesign-ds/react'
import { FileTrigger } from 'react-aria-components'
import { RiUploadLine } from '@remixicon/react'
export default function InvoiceImport({open,onClose}) {
 const {importInvoices,invoices}=useStore()
 const [entries,setEntries]=useState([]),[errors,setErrors]=useState([]),[busy,setBusy]=useState(false),[paid,setPaid]=useState(false),[result,setResult]=useState(null),[reviewed,setReviewed]=useState(false)
 const read=async files=>{
  setBusy(true);setEntries([]);setErrors([]);setResult(null);setReviewed(false)
  const good=[],bad=[]
  try {
   const {readInvoicePdf}=await import('../lib/readInvoicePdf')
   for(const file of files){try{good.push(await readInvoicePdf(file))}catch(e){bad.push(`${file.name}: ${e.message}`)}}
  } catch(e){bad.push(e.message)}
  setEntries(good);setErrors(bad);setBusy(false)
 }
 const submit=()=>{try{setResult(importInvoices(entries,paid));setEntries([])}catch(e){setErrors([e.message])}}
 return (
  <Modal open={open} onClose={onClose} title="Import existing invoices" size="xl" footer={<><Button onPress={onClose} variant='secondary'>Close</Button><Button isDisabled={busy||!entries.length||!reviewed} onPress={submit}>Import {entries.length} invoices</Button></>}>
  <div className="flex flex-col items-center rounded-control-md border border-dashed border-line-field bg-sunken p-6 text-center" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(!busy)read([...e.dataTransfer.files])}}>
  <p className="mb-1 text-body-md-strong text-fg">Drop invoice PDFs here</p><p className="mb-3 max-w-prose text-body-sm text-fg-tertiary">Reads the supplied one-page Windesign / Figma layout, including customer details, services and taxes. Scanned or other layouts need manual entry.</p>
  <FileTrigger acceptedFileTypes={['application/pdf','.pdf']} allowsMultiple onSelect={files=>files&&read([...files])}><Button variant="secondary" leadingIcon={RiUploadLine} isDisabled={busy}>Choose PDF files</Button></FileTrigger>
  </div>
  {busy&&<p role="status" className="mt-3">Reading PDFs…</p>}
  {errors.map((e,i)=><p key={i} role="alert" className="text-fg-danger mt-2">{e}</p>)}
  {result&&<div role="status" className="my-4 rounded-control-md bg-status-success text-status-success-text p-4">Imported {result.added.length} invoices and {result.clientsAdded} clients. {result.skipped.length} identical files skipped.{result.conflicts.length>0&&<p>Conflicts left unchanged: {result.conflicts.join(', ')}. Review these existing invoices separately.</p>}<p>Use All financial years to see older invoices.</p></div>}
  {entries.length>0&&<>
  <div className="my-4 max-w-xs"><Select label="Payment status" value={paid?'paid':'unpaid'} onChange={e=>setPaid(e.target.value==='paid')}><option value="unpaid">Unpaid / Sent</option><option value="paid">All paid</option></Select></div>
  {paid&&<p className="text-body-sm text-fg-tertiary mb-3">Paid amounts will match invoice totals. Payment dates remain unknown; no receipt dates are invented.</p>}
  <div className="flex flex-col">{entries.map((e,i)=><Disclosure key={i} title={<>{e.invoice.number} · {e.client.company} · {money(e.invoice.total,e.invoice.currency)} <span className="text-fg-tertiary">· FY {fyLabel(e.invoice.date)}</span></>}>
  <div className="text-body-sm mt-3 space-y-2"><p>{e.invoice.date} · due {e.invoice.dueDate} · {e.invoice.currency}</p><p>{e.client.address} · {e.client.country}</p><p>{e.client.gst||e.client.taxNumber}</p>{e.invoice.items.map((it,j)=><p key={j}>{it.description} · {it.qty} × {money(it.rate,e.invoice.currency)}</p>)}{e.invoice.taxLines.map((t,j)=><p key={j}>{t.label}: {money(t.amount,e.invoice.currency)}</p>)}</div>
  {e.invoice.importWarnings.map(w=><p key={w} className="text-body-sm text-status-warning-text mt-2">{w}</p>)}
  {invoices.some(x=>x.number===e.invoice.number)&&<p className="text-body-sm text-status-warning-text mt-2">This number already exists: identical source files are skipped; differing records are left unchanged.</p>}
  </Disclosure>)}</div>
  <Checkbox className="mt-4" isSelected={reviewed} onChange={setReviewed}>I have reviewed customer details, invoice dates, amounts and any warnings.</Checkbox>
  </>}
  </Modal>
 );
}
