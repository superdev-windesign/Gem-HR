import { useNavigate } from 'react-router-dom'
import { RiBillLine, RiBuilding2Line, RiFileTextLine, RiGroupLine, RiWallet3Line } from '@remixicon/react'
import { CommandGroup, CommandItem, CommandPalette } from '@windesign-ds/react'
import { useStore } from '../store/StoreContext'
import { money } from '../lib/format'

// Workspace search in the design system's command palette (⌘K / Ctrl K).
export default function GlobalSearch({ open, onClose, onOpenChange }) {
  const { employees, clients, invoices, expenses, documents } = useStore()
  const nav = useNavigate()

  const groups = [
    { title: 'Employees', icon: RiGroupLine, items: employees.map((e) => ({ id: `e-${e.id}`, label: e.name, sub: `${e.empId} · ${e.designation || ''}`, keys: [e.empId, e.designation, e.department, e.email], to: `/employees/${e.id}` })) },
    { title: 'Clients', icon: RiBuilding2Line, items: clients.map((c) => ({ id: `c-${c.id}`, label: c.company || c.name, sub: c.email, keys: [c.name, c.email, c.country], to: `/clients/${c.id}` })) },
    { title: 'Invoices', icon: RiBillLine, items: invoices.map((i) => ({ id: `i-${i.id}`, label: i.number, sub: `${i.status} · ${money(i.total, i.currency)}`, keys: [i.status], to: `/invoices?focus=${i.id}` })) },
    { title: 'Expenses', icon: RiWallet3Line, items: expenses.map((e) => ({ id: `x-${e.id}`, label: e.name, sub: `${e.category} · ${money(e.amount)}`, keys: [e.category, e.vendor], to: '/expenses' })) },
    { title: 'Documents', icon: RiFileTextLine, items: documents.map((d) => ({ id: `d-${d.id}`, label: d.name || d.type, sub: d.type, keys: [d.type], to: '/documents' })) },
  ].filter((g) => g.items.length)
  const routes = new Map(groups.flatMap((g) => g.items.map((it) => [it.id, it.to])))

  return (
    <CommandPalette
      isOpen={open}
      onOpenChange={(o) => (o ? onOpenChange?.(true) : onClose())}
      shortcut="k"
      aria-label="Search the workspace"
      placeholder="Search employees, clients, invoices, expenses, documents…"
      onAction={(key) => routes.has(key) && nav(routes.get(key))}
      renderEmptyState={(q) => (q ? `No results for “${q}”.` : 'Type to search across the workspace.')}
    >
      {groups.map((g) => (
        <CommandGroup key={g.title} title={g.title}>
          {g.items.map((it) => (
            <CommandItem key={it.id} id={it.id} icon={g.icon} description={it.sub} keywords={it.keys.filter(Boolean).map(String)} textValue={it.label || ''}>
              {it.label || '—'}
            </CommandItem>
          ))}
        </CommandGroup>
      ))}
    </CommandPalette>
  )
}
