// App-level wrappers over the Windesign design system (@windesign-ds/react).
// Pages keep their familiar props (value + onChange(event), <option> children,
// open/onClose), and everything renders through the design system's own
// components in the Cawar card style. Nothing here draws its own control.
import { Children, cloneElement, createContext, isValidElement, useContext, useState } from 'react'
import { CalendarDate, parseDate } from '@internationalized/date'
import {
  AlertDialog,
  Avatar as DsAvatar,
  Button,
  Card as DsCard,
  CardHeader,
  CardPanel,
  Chip,
  DatePickerField,
  Dialog,
  EmptyState as DsEmptyState,
  Input as DsInput,
  Modal as DsModal,
  MonthField,
  SearchField,
  Select as DsSelect,
  SelectItem,
  Skeleton as DsSkeleton,
  Tab,
  TabList,
  Tabs as DsTabs,
  Textarea as DsTextarea,
} from '@windesign-ds/react'
import { RiInboxLine } from '@remixicon/react'
import { initials } from '../lib/format'

// ---------------------------------------------------------------- cards

// Padding classes passed in `className` (p-*, !p-*) and overflow-* belong to the
// panel, so call sites written for the old single-box card keep working.
const PANEL_CLASS = /^!?(p|px|py|pt|pb|pl|pr|ps|pe)-|^!?overflow-/
function splitClasses(className = '') {
  const shell = []
  const panel = []
  for (const c of className.split(/\s+/).filter(Boolean)) (PANEL_CLASS.test(c) ? panel : shell).push(c.replace(/^!/, ''))
  return { shell: shell.join(' '), panel: panel.join(' ') }
}

/**
 * A framed card: a soft grey shell holding the title row, content in an inset
 * white panel. Filters (`toolbar`) and `footer` sit in the shell around the panel.
 */
export function Card({ title, description, action, toolbar, footer, className = '', panelClassName, children, ...rest }) {
  const { shell, panel } = splitClasses(className)
  return (
    <DsCard variant="framed" className={`min-w-0 ${shell}`} {...rest}>
      {(title || action) && <CardHeader title={title} description={description} action={action} />}
      {toolbar && <div className="flex min-w-0 flex-wrap items-center gap-2 px-1 pt-1 pb-2">{toolbar}</div>}
      <CardPanel className={`min-w-0 flex-1 ${panelClassName ?? (panel || 'p-5')}`}>{children}</CardPanel>
      {footer && <div className="flex min-w-0 items-center gap-2 px-3 pt-2 pb-1.5">{footer}</div>}
    </DsCard>
  )
}

export function PageHeader({ title, subtitle, actions, icon: Icon, stackActions = false }) {
  return (
    <div className={`mb-6 flex flex-col gap-3 ${stackActions ? '' : 'sm:flex-row sm:items-center sm:justify-between'}`}>
      <div className="flex min-w-0 items-center gap-3">
        {Icon && (
          <div className="grid size-11 shrink-0 place-items-center rounded-control-md border border-line bg-surface text-accent-600 shadow-raised">
            <Icon className="size-5" aria-hidden />
          </div>
        )}
        <div className="min-w-0">
          <h1 className="truncate text-title-md-strong text-fg" title={typeof title === 'string' ? title : undefined}>{title}</h1>
          {subtitle && <p className="truncate text-body-sm text-fg-tertiary">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

// ---------------------------------------------------------------- metrics

const StatGroupCtx = createContext(false)

/** A KPI row: one framed card, the metrics divided by hairlines. */
export function StatGroup({ title, action, className = '', cols = 'grid-cols-2 lg:grid-cols-4', children }) {
  return (
    <Card title={title} action={action} className={className} panelClassName="overflow-hidden">
      <div className={`grid gap-px bg-line ${cols}`}>
        <StatGroupCtx.Provider value={true}>{children}</StatGroupCtx.Provider>
      </div>
    </Card>
  )
}

// Big numbers step down a size as they get longer, so they never spill.
const valueSize = (v) => {
  const len = String(v ?? '').length
  return len > 12 ? 'text-title-sm-strong' : len > 9 ? 'text-title-md-strong' : 'text-title-lg-strong'
}

const TONE_TEXT = {
  brand: 'text-accent-600',
  green: 'text-status-success-text',
  red: 'text-fg-danger',
  amber: 'text-status-warning-text',
  violet: 'text-accent-600',
  slate: 'text-fg-tertiary',
}

export function StatCard({ label, value, sub, icon: Icon, tone = 'brand' }) {
  const grouped = useContext(StatGroupCtx)
  const body = (
    <div className="flex min-w-0 items-start justify-between gap-3 bg-surface p-4">
      <div className="min-w-0 animate-reveal">
        <p className="truncate text-body-sm-strong text-fg-tertiary" title={label}>{label}</p>
        <p className={`mt-1 truncate tabular-nums text-fg ${valueSize(value)}`} title={String(value)}>{value}</p>
        {sub && <p className="mt-0.5 truncate text-caption text-fg-tertiary" title={typeof sub === 'string' ? sub : undefined}>{sub}</p>}
      </div>
      {Icon && (
        <div className={`grid size-9 shrink-0 place-items-center rounded-control-md border border-line bg-surface shadow-raised ${TONE_TEXT[tone] || TONE_TEXT.brand}`}>
          <Icon className="size-4.5" aria-hidden />
        </div>
      )}
    </div>
  )
  return grouped ? body : <Card panelClassName="overflow-hidden">{body}</Card>
}

// ---------------------------------------------------------------- status

const STATUS_COLOR = {
  Active: 'lime',
  Paid: 'lime',
  Approved: 'lime',
  Received: 'lime',
  Sent: 'cyan',
  Viewed: 'blue',
  'Full Time': 'blue',
  'Partially Paid': 'yellow',
  Freelancer: 'yellow',
  Pending: 'yellow',
  Contractor: 'orange',
  Intern: 'purple',
  Overdue: 'rose',
  Resigned: 'rose',
  Rejected: 'rose',
  Inactive: 'gray',
  Draft: 'gray',
  Cancelled: 'gray',
}
const TONE_COLOR = { green: 'lime', red: 'rose', amber: 'yellow', brand: 'blue', violet: 'purple', slate: 'gray', sky: 'cyan' }

export function Badge({ children, tone, className = '' }) {
  const color = STATUS_COLOR[children] || TONE_COLOR[tone] || STATUS_COLOR[tone] || 'neutral'
  return (
    <Chip variant="compact" color={color} className={`max-w-full ${className}`}>
      <span className="truncate">{children}</span>
    </Chip>
  )
}

const AVATAR_COLORS = ['blue', 'lime', 'pink', 'neutral']
const hash = (s = '') => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)

/** The design system's avatar; sizes past 36px scale the same circle up. */
export function Avatar({ name = '', src, size = 40 }) {
  const ds = size <= 20 ? 'xs' : size <= 24 ? 'sm' : size <= 32 ? 'md' : 'lg'
  const big = size > 36 ? { width: size, height: size, fontSize: Math.round(size * 0.36) } : undefined
  return (
    <DsAvatar
      size={ds}
      color={AVATAR_COLORS[Math.abs(hash(name)) % AVATAR_COLORS.length]}
      src={src || undefined}
      alt={src ? name : ''}
      initials={initials(name)}
      style={big}
      className={`font-sans ${size <= 24 ? "text-micro-emphasis" : size <= 36 ? "text-caption-strong" : "text-body-md-strong"}`}
    />
  )
}

// ---------------------------------------------------------------- overlays

const MODAL_SIZE = { sm: 'sm', md: 'lg', lg: 'xl', xl: 'xl' }

export function Modal({ open, onClose, title, children, size = 'md', footer }) {
  return (
    <DsModal isOpen={!!open} onOpenChange={(o) => !o && onClose?.()} size={MODAL_SIZE[size] || 'lg'} className={size === 'xl' ? '!max-w-6xl' : undefined}>
      <Dialog title={title} footer={footer}>{children}</Dialog>
    </DsModal>
  )
}

/** `const { confirm, node } = useConfirm()`; `await confirm({ title, message, danger, confirmText })`. */
export function useConfirm() {
  const [state, setState] = useState(null)
  const confirm = (opts) => new Promise((resolve) => setState({ ...opts, resolve }))
  const finish = (ok) => {
    state?.resolve(ok)
    setState(null)
  }
  const node = (
    <AlertDialog
      isOpen={!!state}
      onOpenChange={(o) => !o && finish(false)}
      title={state?.title || 'Confirm'}
      variant={state?.danger ? 'danger' : undefined}
      primaryActionLabel={state?.confirmText || 'Confirm'}
      onPrimaryAction={() => finish(true)}
    >
      {state?.message}
    </AlertDialog>
  )
  return { confirm, node }
}

// ---------------------------------------------------------------- form fields

// Callers were written for native inputs: onChange receives { target: { value } }.
const asEvent = (value) => ({ target: { value }, currentTarget: { value } })

/** A labelled field. Our own inputs take the label themselves; anything else gets it above. */
export function Field({ label, children, className = '' }) {
  const only = Children.toArray(children)
  if (only.length === 1 && isValidElement(only[0]) && FIELD_TYPES.has(only[0].type)) {
    return <div className={`min-w-0 ${className}`}>{cloneElement(only[0], { label })}</div>
  }
  return (
    <div className={`flex min-w-0 flex-col gap-1 ${className}`}>
      {label && <span className="text-body-md-strong text-fg">{label}</span>}
      {children}
    </div>
  )
}

const toDate = (s) => {
  try { return s ? parseDate(String(s).slice(0, 10)) : null } catch { return null }
}
const toMonth = (s) => {
  const m = /^(\d{4})-(\d{2})/.exec(s || '')
  return m ? new CalendarDate(+m[1], +m[2], 1) : null
}
const pad = (n) => String(n).padStart(2, '0')

export function Input({ type = 'text', value, onChange, label, placeholder, disabled, required, readOnly, className = '', 'aria-label': ariaLabel, autoFocus, min, max, step, name, id, maxLength }) {
  if (type === 'date') {
    return (
      <DatePickerField
        label={label}
        aria-label={label ? undefined : (ariaLabel || placeholder || 'Date')}
        value={toDate(value)}
        onChange={(d) => onChange?.(asEvent(d ? d.toString() : ''))}
        isDisabled={disabled}
        isRequired={required}
        className={className}
      />
    )
  }
  if (type === 'month') {
    return (
      <MonthField
        label={label}
        aria-label={ariaLabel || placeholder || 'Month'}
        value={toMonth(value)}
        onChange={(d) => onChange?.(asEvent(`${d.year}-${pad(d.month)}`))}
        isDisabled={disabled}
        isRequired={required}
        className={className}
      />
    )
  }
  return (
    <DsInput
      type={type}
      label={label}
      aria-label={label ? undefined : (ariaLabel || placeholder)}
      value={value == null ? '' : String(value)}
      onChange={(v) => onChange?.(asEvent(v))}
      placeholder={placeholder}
      isDisabled={disabled}
      isRequired={required}
      isReadOnly={readOnly}
      autoFocus={autoFocus}
      min={min}
      max={max}
      step={step}
      name={name}
      id={id}
      maxLength={maxLength}
      className={`w-full ${className}`}
    />
  )
}

export function Textarea({ value, onChange, label, placeholder, rows = 3, disabled, className = '', 'aria-label': ariaLabel }) {
  return (
    <DsTextarea
      label={label}
      aria-label={label ? undefined : (ariaLabel || placeholder)}
      value={value ?? ''}
      onChange={(v) => onChange?.(asEvent(v))}
      placeholder={placeholder}
      rows={rows}
      isDisabled={disabled}
      className={`w-full ${className}`}
    />
  )
}

// React Aria keys can't be empty strings; '' (the usual "none" option) maps to this.
const EMPTY = '__empty__'
function flattenOptions(children, out = []) {
  Children.forEach(children, (c) => {
    if (!isValidElement(c)) return
    if (c.type === 'option') {
      const label = Children.toArray(c.props.children).join('')
      const value = c.props.value !== undefined ? String(c.props.value) : label
      out.push({ value, label, disabled: c.props.disabled })
    } else if (c.props?.children) flattenOptions(c.props.children, out)
  })
  return out
}

/** Takes native <option> children and renders the design system's Select. */
export function Select({ children, value, onChange, label, disabled, className = '', 'aria-label': ariaLabel, placeholder }) {
  const options = flattenOptions(children)
  const key = (v) => (v === '' ? EMPTY : v)
  const current = value == null ? null : key(String(value))
  return (
    <DsSelect
      label={label}
      aria-label={label ? undefined : (ariaLabel || placeholder || options[0]?.label || 'Select')}
      selectedKey={options.some((o) => key(o.value) === current) ? current : null}
      onSelectionChange={(k) => k != null && onChange?.(asEvent(k === EMPTY ? '' : String(k)))}
      disabledKeys={options.filter((o) => o.disabled).map((o) => key(o.value))}
      isDisabled={disabled}
      placeholder={placeholder}
      className={`w-full min-w-0 ${className}`}
    >
      {options.map((o) => (
        <SelectItem key={key(o.value)} id={key(o.value)} textValue={o.label}>
          {o.label}
        </SelectItem>
      ))}
    </DsSelect>
  )
}

export function SearchInput({ value, onChange, placeholder = 'Search…', className = '' }) {
  return <SearchField aria-label={placeholder.replace(/…$/, '')} value={value} onChange={onChange} placeholder={placeholder} className={`w-full ${className}`} />
}

const FIELD_TYPES = new Set([Input, Textarea, Select])

// ---------------------------------------------------------------- tabs

/** Section tabs with the design system's sliding underline. Panels stay with the caller. */
export function Tabs({ tabs, active, onChange, 'aria-label': ariaLabel = 'Sections' }) {
  return (
    // Scrolls sideways on narrow screens instead of pushing the page wider.
    <DsTabs selectedKey={active} onSelectionChange={(k) => onChange(k)} className="-mx-4 overflow-x-auto px-4 pb-px [scrollbar-width:none] sm:mx-0 sm:px-0">
      <TabList aria-label={ariaLabel} className="w-max min-w-full">
        {tabs.map((t) => (
          <Tab key={t.value} id={t.value}>
            {t.label}
          </Tab>
        ))}
      </TabList>
    </DsTabs>
  )
}

// ---------------------------------------------------------------- loading and empty

export function Skeleton({ className = '' }) {
  return <DsSkeleton className={className} />
}

const rng = (n) => Array.from({ length: n }, (_, i) => i)

// Page-level loading placeholder shaped like the page that's coming.
export function PageSkeleton({ variant = 'table' }) {
  const stats = (
    <Card className="mb-4" panelClassName="grid grid-cols-2 gap-4 p-4 lg:grid-cols-4">
      {rng(4).map((i) => (
        <div key={i} className="flex flex-col gap-2">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-7 w-28" />
        </div>
      ))}
    </Card>
  )
  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Skeleton className="size-11 rounded-control-md" />
          <div className="flex flex-col gap-2">
            <Skeleton className="h-5 w-52" />
            <Skeleton className="h-3 w-32" />
          </div>
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-10 w-24 rounded-control-md" />
          <Skeleton className="h-10 w-32 rounded-control-md" />
        </div>
      </div>

      {variant === 'dashboard' && (
        <>
          {stats}
          <div className="grid gap-4 lg:grid-cols-2">
            {rng(2).map((i) => (
              <Card key={i} title={<Skeleton className="h-4 w-36" />} panelClassName="p-4">
                <Skeleton className="h-60 w-full rounded-control-md" />
              </Card>
            ))}
          </div>
        </>
      )}

      {variant === 'stats' && stats}

      {(variant === 'table' || variant === 'stats') && (
        <Card panelClassName="flex flex-col gap-3 p-4">
          {rng(7).map((i) => (
            <Skeleton key={i} className="h-9 w-full rounded-control-md" />
          ))}
        </Card>
      )}

      {variant === 'cards' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rng(6).map((i) => (
            <Card key={i} panelClassName="flex flex-col gap-3 p-4">
              <Skeleton className="size-10 rounded-full" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </Card>
          ))}
        </div>
      )}

      {variant === 'profile' && (
        <>
          <Card className="mb-4" panelClassName="flex items-center gap-4 p-5">
            <Skeleton className="size-16 rounded-full" />
            <div className="flex flex-col gap-2">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-3 w-32" />
            </div>
          </Card>
          <div className="grid gap-4 lg:grid-cols-3">
            {rng(3).map((i) => (
              <Card key={i} panelClassName="flex flex-col gap-3 p-4">
                {rng(5).map((j) => (
                  <Skeleton key={j} className="h-4 w-full" />
                ))}
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

export function EmptyState({ icon = RiInboxLine, title, hint, action }) {
  return <DsEmptyState icon={icon} title={title} description={hint} actions={action} className="py-10" />
}

export { Button }
