import { type CSSProperties, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import { Users, Search, Loader2, ChevronLeft, ChevronRight, ArrowLeft, Plus, Pencil, Trash2, Download, Upload } from 'lucide-react'
import { useThemeStore } from '../store/theme'
import { useAuthStore } from '../store/auth'
import Modal from '../components/Modal'
import ExcelImport from '../components/ExcelImport'
import { api, downloadXlsx } from '../lib/api'

const EMPLOYEE_FIELD_LABELS: Record<string, string> = {
  fullname: 'F.I.Sh.', lavozim: 'Lavozim', bolim: "Bo'lim",
  tugilgan: "Tug'ilgan sana", manzil: 'Manzil', telefon: 'Telefon',
  kocha: "Biriktirilgan ko'cha", masofa: 'Masofa (metr)',
}

// dd.mm.yyyy — O'zbekistonda odatiy sana formati (native <input type="date"> brauzer tiliga qarab o'zgarib turadi)
function isoToDisplayDate(iso: string): string {
  const [y, m, d] = iso.split('-')
  if (!y || !m || !d) return ''
  return `${d}.${m}.${y}`
}
function formatDateTyping(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8)
  const parts: string[] = []
  if (digits.length > 0) parts.push(digits.slice(0, 2))
  if (digits.length > 2) parts.push(digits.slice(2, 4))
  if (digits.length > 4) parts.push(digits.slice(4, 8))
  return parts.join('.')
}
function displayToIsoDate(display: string): string {
  const digits = display.replace(/\D/g, '')
  if (digits.length !== 8) return ''
  const d = digits.slice(0, 2), m = digits.slice(2, 4), y = digits.slice(4, 8)
  const dNum = Number(d), mNum = Number(m), yNum = Number(y)
  if (dNum < 1 || dNum > 31 || mNum < 1 || mNum > 12 || yNum < 1900 || yNum > 2100) return ''
  return `${y}-${m}-${d}`
}

interface Employee {
  id: number
  orgId: number
  orgName: string
  fullName: string
  position: string
  department: string
  birthDate?: string
  address?: string
  phoneNumber?: string
}
interface OrgLookup { id: number; name: string; district?: string | null; typeId?: number; sector?: string }
interface EmployeePage {
  total: number
  page: number
  pageSize: number
  items: Employee[]
}
interface Stats {
  total: number
  byDepartment: { department: string; count: number }[]
}

type EmpForm = { orgId: number; fullName: string; position: string; department: string; birthDate: string | null; address: string; phoneNumber: string }
const EMPFORM0: EmpForm = { orgId: 0, fullName: '', position: '', department: '', birthDate: '', address: '', phoneNumber: '' }

function calcAge(birthDate?: string) {
  if (!birthDate) return null
  const diff = Date.now() - new Date(birthDate).getTime()
  return Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25))
}

export default function EmployeesPage() {
  const { theme } = useThemeStore()
  const dark = theme === 'dark' || theme === 'night'

  const [searchParams] = useSearchParams()
  const lockedOrgId   = Number(searchParams.get('orgId') || 0) || 0
  const lockedOrgName = searchParams.get('orgName') || ''

  const [search, setSearch]   = useState('')
  const [sectorFilter, setSectorFilter]     = useState('')
  const [districtFilter, setDistrictFilter] = useState('')
  const [orgFilter, setOrgFilter] = useState(lockedOrgId)
  const [sortBy, setSortBy]   = useState('')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const [page, setPage]       = useState(1)
  const [importError, setImportError] = useState<string | null>(null)
  const PAGE_SIZE = 20

  const toggleSort = (key: string) => {
    setSortBy(prev => {
      if (prev === key) { setSortDir(d => d === 'asc' ? 'desc' : 'asc'); return key }
      setSortDir('asc')
      return key
    })
    setPage(1)
  }
  const sortIndicator = (key: string) => sortBy === key ? (sortDir === 'asc' ? ' ▲' : ' ▼') : ''

  const { isGlobalAdmin, hasRole, user } = useAuthStore()
  const canManage = hasRole(['developer', 'superadmin', 'admin', 'orgresponsible'])
  const myOrgId = user?.orgId
  const qc = useQueryClient()
  type ModalT = 'create' | 'edit' | 'delete' | null
  const [modal, setModal]       = useState<ModalT>(null)
  const [editItem, setEditItem] = useState<Employee | null>(null)
  const [form, setForm]         = useState<EmpForm>(EMPFORM0)
  const [saveError, setSaveError] = useState('')
  const [birthDateText, setBirthDateText] = useState('')
  const [modalSectorFilter, setModalSectorFilter] = useState('')
  const [modalDistrictFilter, setModalDistrictFilter] = useState('')
  const [showImport, setShowImport] = useState(false)
  const importOrgId = isGlobalAdmin() ? orgFilter : (myOrgId ?? 0)

  const handleImportClick = () => {
    if (!importOrgId) { setImportError('Import qilishdan oldin yuqoridagi ro\'yxatdan tashkilotni tanlang'); return }
    setImportError(null)
    setShowImport(true)
  }

  const { data: orgs = [] } = useQuery<OrgLookup[]>({
    queryKey: ['org-lookup'],
    queryFn: () => api.get('/organizations/lookup').then(r => r.data),
  })

  const sectorOptions = Array.from(new Set(orgs.map(o => o.sector).filter((s): s is string => !!s))).sort()
  const districtOptions = Array.from(new Set(
    orgs.filter(o => !sectorFilter || o.sector === sectorFilter)
      .map(o => o.district)
      .filter((d): d is string => !!d)
  )).sort()
  const modalDistrictOptions = Array.from(new Set(
    orgs.filter(o => !modalSectorFilter || o.sector === modalSectorFilter)
      .map(o => o.district)
      .filter((d): d is string => !!d)
  )).sort()
  const orgOptions = orgs.filter(o =>
    (!sectorFilter || o.sector === sectorFilter) &&
    (!districtFilter || o.district === districtFilter)
  )

  const { data: stats } = useQuery<Stats>({
    queryKey: ['employees-stats'],
    queryFn: () => api.get('/employees/stats').then(r => r.data),
  })

  const { data, isLoading } = useQuery<EmployeePage>({
    queryKey: ['employees', page, search, orgFilter, sectorFilter, districtFilter, sortBy, sortDir],
    queryFn: () => api.get('/employees', {
      params: {
        page, pageSize: PAGE_SIZE, search: search || undefined,
        orgId: orgFilter || undefined, sector: sectorFilter || undefined, district: districtFilter || undefined,
        sortBy: sortBy || undefined, sortDir: sortBy ? sortDir : undefined,
      }
    }).then(r => r.data),
    placeholderData: prev => prev,
  })

  const totalPages = data ? Math.ceil(data.total / PAGE_SIZE) : 1

  const bg     = dark ? '#1e293b' : '#f8fafc'
  const card   = dark ? '#0f172a' : '#ffffff'
  const border = dark ? '#334155' : '#e2e8f0'
  const text   = dark ? '#f1f5f9' : '#1e293b'
  const muted  = dark ? '#94a3b8' : '#64748b'

  const expBtn: CSSProperties = { background: dark ? 'rgba(59,130,246,0.15)' : '#eff6ff', color: '#3b82f6', padding: '5px 10px', borderRadius: 6, border: 'none', cursor: 'pointer', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }
  const addBtn: CSSProperties = { background: '#3b82f6', color: '#fff', padding: '5px 10px', borderRadius: 6, border: 'none', cursor: 'pointer', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }
  const inp: CSSProperties    = { width: '100%', padding: '6px 10px', borderRadius: 6, fontSize: 13, border: `1px solid ${dark ? '#334155' : '#e2e8f0'}`, background: dark ? '#0f172a' : '#f8fafc', color: dark ? '#f1f5f9' : '#1e293b', outline: 'none', boxSizing: 'border-box' }
  const lbl: CSSProperties    = { fontSize: 12, marginBottom: 4, display: 'block', color: dark ? '#94a3b8' : '#64748b' }

  const invalidateEmps = () => {
    qc.invalidateQueries({ queryKey: ['employees'] })
    qc.invalidateQueries({ queryKey: ['employees-stats'] })
  }
  const onSaveError = (err: unknown) => {
    const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error
    setSaveError(msg || 'Saqlashda xatolik yuz berdi')
  }
  const createMut = useMutation({ mutationFn: (d: EmpForm) => api.post('/employees', d).then(r => r.data), onSuccess: () => { invalidateEmps(); setModal(null) }, onError: onSaveError })
  const editMut   = useMutation({ mutationFn: (d: Employee) => api.put(`/employees/${d.id}`, d).then(r => r.data), onSuccess: () => { invalidateEmps(); setModal(null) }, onError: onSaveError })
  const deleteMut = useMutation({ mutationFn: (id: number) => api.delete(`/employees/${id}`), onSuccess: () => { invalidateEmps(); setModal(null) } })
  const openEdit = (emp: Employee) => {
    setSaveError('')
    setEditItem(emp)
    const iso = emp.birthDate ? emp.birthDate.split('T')[0] : ''
    setForm({ orgId: emp.orgId, fullName: emp.fullName, position: emp.position, department: emp.department, birthDate: iso, address: emp.address ?? '', phoneNumber: emp.phoneNumber ?? '' })
    setBirthDateText(isoToDisplayDate(iso))
    const empOrg = orgs.find(o => o.id === emp.orgId)
    setModalSectorFilter(empOrg?.sector ?? '')
    setModalDistrictFilter(empOrg?.district ?? '')
    setModal('edit')
  }
  const openDelete = (emp: Employee) => { setEditItem(emp); setModal('delete') }
  const openCreate = () => {
    setSaveError('')
    setForm({ ...EMPFORM0, orgId: isGlobalAdmin() ? orgFilter : (myOrgId ?? 0) })
    setBirthDateText('')
    setModalSectorFilter(sectorFilter)
    setModalDistrictFilter(districtFilter)
    setModal('create')
  }

  const selectedOrgSector = orgs.find(o => o.id === form.orgId)?.sector
  const isBrigadeSector = selectedOrgSector === 'Obodonlashtirish'
  const [newLabelName, setNewLabelName] = useState('')

  const { data: deptLabels = [] } = useQuery<{ id: number; name: string }[]>({
    queryKey: ['department-labels', form.orgId],
    queryFn: () => api.get(`/organizations/${form.orgId}/department-labels`).then(r => r.data),
    enabled: (modal === 'create' || modal === 'edit') && isBrigadeSector && form.orgId > 0,
  })
  const addLabelMut = useMutation({
    mutationFn: (name: string) => api.post(`/organizations/${form.orgId}/department-labels`, { name }).then(r => r.data),
    onSuccess: (created: { id: number; name: string }) => {
      qc.invalidateQueries({ queryKey: ['department-labels', form.orgId] })
      setForm(p => ({ ...p, department: created.name }))
      setNewLabelName('')
    },
  })

  const DEPT_COLOR_PALETTE = [
    { bg: dark ? '#1e1b4b' : '#ede9fe', text: dark ? '#a5b4fc' : '#4338ca', dot: '#6366f1' },
    { bg: dark ? '#052e16' : '#dcfce7', text: dark ? '#86efac' : '#15803d', dot: '#22c55e' },
    { bg: dark ? '#431407' : '#ffedd5', text: dark ? '#fdba74' : '#c2410c', dot: '#f97316' },
    { bg: dark ? '#164e63' : '#cffafe', text: dark ? '#67e8f9' : '#0e7490', dot: '#06b6d4' },
  ]
  const deptColor = (department: string) => {
    if (!department) return { bg: card, text: muted, dot: '#94a3b8' }
    let hash = 0
    for (let i = 0; i < department.length; i++) hash = (hash * 31 + department.charCodeAt(i)) >>> 0
    return DEPT_COLOR_PALETTE[hash % DEPT_COLOR_PALETTE.length]
  }

  return (
    <div style={{ minHeight: '100vh', background: bg, padding: '24px', color: text }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        {lockedOrgId > 0 && isGlobalAdmin() && (
          <Link to={`/organizations/${lockedOrgId}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: muted, textDecoration: 'none', marginBottom: 10 }}>
            <ArrowLeft size={14} /> Tashkilotga qaytish
          </Link>
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Users size={28} color='#3b82f6' />
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0 }}>
              {lockedOrgId > 0 && lockedOrgName ? `${lockedOrgName} — xodimlar` : "Xodimlar ro'yxati"}
            </h1>
            <p style={{ fontSize: 13, color: muted, margin: 0 }}>
              {lockedOrgId > 0
                ? "Shu tashkilot uchun xodim qo'shing yoki Excel orqali import qiling"
                : (isGlobalAdmin() ? 'Barcha tashkilotlar xodimlari' : 'Tashkilotingiz xodimlari')}
            </p>
          </div>
        </div>
      </div>

      {/* Stats cards */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
        <div style={{
          background: card, border: `1px solid ${border}`, borderRadius: 12,
          padding: '16px 24px', display: 'flex', alignItems: 'center', gap: 16, flex: 1, minWidth: 160
        }}>
          <Users size={32} color='#3b82f6' />
          <div>
            <div style={{ fontSize: 28, fontWeight: 700 }}>{stats?.total ?? '—'}</div>
            <div style={{ fontSize: 12, color: muted }}>Jami xodimlar</div>
          </div>
        </div>
        {stats?.byDepartment.filter(d => d.department).map(d => {
          const clr = deptColor(d.department)
          return (
            <div key={d.department} style={{
              background: clr.bg, border: `1px solid ${border}`, borderRadius: 12,
              padding: '16px 24px', display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 160
            }}>
              <div style={{ width: 12, height: 12, borderRadius: '50%', background: clr.dot, flexShrink: 0 }} />
              <div>
                <div style={{ fontSize: 28, fontWeight: 700, color: clr.text }}>{d.count}</div>
                <div style={{ fontSize: 12, color: clr.text, opacity: 0.8 }}>{d.department}</div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Filters */}
      <div style={{
        background: card, border: `1px solid ${border}`, borderRadius: 12,
        padding: '16px 20px', marginBottom: 16, display: 'flex', gap: 12, flexWrap: 'wrap'
      }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <Search size={16} color={muted} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
          <input
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }}
            placeholder="Ism, lavozim, bo'lim, tashkilot yoki telefon bo'yicha izlash..."
            style={{
              width: '100%', paddingLeft: 36, paddingRight: 12, paddingTop: 8, paddingBottom: 8,
              borderRadius: 8, border: `1px solid ${border}`, background: bg,
              color: text, fontSize: 14, outline: 'none', boxSizing: 'border-box'
            }}
          />
        </div>
        {isGlobalAdmin() && !lockedOrgId && (
          <>
            <select
              value={sectorFilter}
              onChange={e => { setSectorFilter(e.target.value); setDistrictFilter(''); setOrgFilter(0); setPage(1) }}
              style={{ padding: '8px 12px', borderRadius: 8, border: `1px solid ${border}`, background: bg, color: text, fontSize: 14, outline: 'none', cursor: 'pointer' }}
            >
              <option value=''>Barcha bo'limlar</option>
              {sectorOptions.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <select
              value={districtFilter}
              onChange={e => { setDistrictFilter(e.target.value); setOrgFilter(0); setPage(1) }}
              style={{ padding: '8px 12px', borderRadius: 8, border: `1px solid ${border}`, background: bg, color: text, fontSize: 14, outline: 'none', cursor: 'pointer' }}
            >
              <option value=''>Barcha hududlar</option>
              {districtOptions.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </>
        )}
        {isGlobalAdmin() && (
          lockedOrgId > 0 ? (
            <span style={{ padding: '8px 12px', borderRadius: 8, border: `1px solid ${border}`, background: bg, color: text, fontSize: 14, fontWeight: 600 }}>
              {lockedOrgName || orgs.find(o => o.id === lockedOrgId)?.name || `Tashkilot #${lockedOrgId}`}
            </span>
          ) : (
            <select
              value={orgFilter}
              onChange={e => { setOrgFilter(Number(e.target.value)); setPage(1) }}
              style={{ padding: '8px 12px', borderRadius: 8, border: `1px solid ${border}`, background: bg, color: text, fontSize: 14, outline: 'none', cursor: 'pointer' }}
            >
              <option value={0}>Barcha tashkilotlar</option>
              {orgOptions.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          )
        )}
        <button style={expBtn} onClick={() => downloadXlsx('/employees/export', 'xodimlar.xlsx', { orgId: orgFilter || undefined })}><Download size={12} /> Export</button>
        {canManage && (
          <button style={expBtn} onClick={handleImportClick}>
            <Upload size={12} /> Import
          </button>
        )}
        {canManage && <button style={addBtn} onClick={openCreate}><Plus size={12} /> Qo'shish</button>}
      </div>

      {importError && (
        <div style={{
          background: dark ? 'rgba(239,68,68,0.12)' : '#fef2f2', border: `1px solid ${dark ? 'rgba(239,68,68,0.3)' : '#fecaca'}`,
          color: '#dc2626', borderRadius: 8, padding: '10px 14px', marginBottom: 16, fontSize: 13, display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        }}>
          {importError}
          <button onClick={() => setImportError(null)} style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontSize: 13 }}>✕</button>
        </div>
      )}

      {/* Table */}
      <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 12, overflow: 'hidden' }}>
        {isLoading ? (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: 48 }}>
            <Loader2 size={28} color='#3b82f6' style={{ animation: 'spin 1s linear infinite' }} />
          </div>
        ) : (
          <>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
              <thead>
                <tr style={{ background: dark ? '#1e293b' : '#f1f5f9', borderBottom: `1px solid ${border}` }}>
                  {([
                    { label: '#' },
                    ...(isGlobalAdmin() && !lockedOrgId ? [{ label: 'Tashkilot', key: 'orgname' }] : []),
                    { label: 'F.I.Sh.', key: 'fullname' },
                    { label: 'Lavozim', key: 'position' },
                    { label: "Bo'lim", key: 'department' },
                    { label: 'Yoshi', key: 'birthdate' },
                    { label: 'Telefon', key: 'phone' },
                    { label: 'Manzil', key: 'address' },
                  ] as { label: string; key?: string }[]).map((c, i) => (
                    <th key={i} onClick={c.key ? () => toggleSort(c.key!) : undefined} style={{
                      padding: '10px 14px', textAlign: 'left', fontWeight: 600,
                      fontSize: 12, color: muted, whiteSpace: 'nowrap',
                      cursor: c.key ? 'pointer' : 'default', userSelect: 'none'
                    }}>{c.label}{c.key ? sortIndicator(c.key) : ''}</th>
                  ))}
                  {canManage && <th style={{ padding: '10px 14px', textAlign: 'left', fontWeight: 600, fontSize: 12, color: muted, whiteSpace: 'nowrap' }}></th>}
                </tr>
              </thead>
              <tbody>
                {data?.items.map((emp, idx) => {
                  const clr = deptColor(emp.department)
                  const age = calcAge(emp.birthDate)
                  return (
                    <tr key={emp.id} style={{
                      borderBottom: `1px solid ${border}`,
                      transition: 'background 0.15s'
                    }}
                      onMouseEnter={e => (e.currentTarget.style.background = dark ? '#1e293b' : '#f8fafc')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                    >
                      <td style={{ padding: '10px 14px', color: muted }}>
                        {(page - 1) * PAGE_SIZE + idx + 1}
                      </td>
                      {isGlobalAdmin() && !lockedOrgId && (
                        <td style={{ padding: '10px 14px', color: muted, whiteSpace: 'nowrap' }}>{emp.orgName}</td>
                      )}
                      <td style={{ padding: '10px 14px', fontWeight: 500 }}>{emp.fullName}</td>
                      <td style={{ padding: '10px 14px', color: muted }}>{emp.position}</td>
                      <td style={{ padding: '10px 14px' }}>
                        {emp.department ? (
                          <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: 6,
                            background: clr.bg, color: clr.text,
                            padding: '3px 10px', borderRadius: 20, fontSize: 12, fontWeight: 500
                          }}>
                            <span style={{ width: 6, height: 6, borderRadius: '50%', background: clr.dot, flexShrink: 0 }} />
                            {emp.department}
                          </span>
                        ) : <span style={{ color: muted }}>—</span>}
                      </td>
                      <td style={{ padding: '10px 14px', color: muted }}>
                        {age != null ? `${age} yosh` : '—'}
                      </td>
                      <td style={{ padding: '10px 14px', color: muted, whiteSpace: 'nowrap' }}>
                        {emp.phoneNumber ?? '—'}
                      </td>
                      <td style={{ padding: '10px 14px', color: muted, maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {emp.address ?? '—'}
                      </td>
                      {canManage && (
                        <td style={{ padding: '10px 14px' }}>
                          <div style={{ display: 'flex', gap: 4 }}>
                            <button onClick={() => openEdit(emp)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#3b82f6', padding: 2 }}><Pencil size={11} /></button>
                            <button onClick={() => openDelete(emp)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', padding: 2 }}><Trash2 size={11} /></button>
                          </div>
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>

            {/* Pagination */}
            {totalPages > 1 && (
              <div style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '12px 16px', borderTop: `1px solid ${border}`
              }}>
                <span style={{ fontSize: 13, color: muted }}>
                  Jami {data?.total ?? 0} ta xodim
                </span>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <button
                    disabled={page <= 1}
                    onClick={() => setPage(p => p - 1)}
                    style={{
                      padding: '6px 10px', borderRadius: 6, border: `1px solid ${border}`,
                      background: bg, color: page <= 1 ? muted : text, cursor: page <= 1 ? 'default' : 'pointer',
                      display: 'flex', alignItems: 'center'
                    }}
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span style={{ fontSize: 13, color: muted }}>{page} / {totalPages}</span>
                  <button
                    disabled={page >= totalPages}
                    onClick={() => setPage(p => p + 1)}
                    style={{
                      padding: '6px 10px', borderRadius: 6, border: `1px solid ${border}`,
                      background: bg, color: page >= totalPages ? muted : text, cursor: page >= totalPages ? 'default' : 'pointer',
                      display: 'flex', alignItems: 'center'
                    }}
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>

      {(modal === 'create' || modal === 'edit') && (
        <Modal title={modal === 'create' ? 'Yangi xodim' : 'Tahrirlash'} onClose={() => setModal(null)}>
          <div style={{ display: 'grid', gap: 10 }}>
            {isGlobalAdmin() && lockedOrgId > 0 && (
              <div><label style={lbl}>Tashkilot</label>
                <div style={{ ...inp, display: 'flex', alignItems: 'center', background: dark ? '#0f172a' : '#f1f5f9', color: muted }}>
                  {lockedOrgName || orgs.find(o => o.id === lockedOrgId)?.name || `Tashkilot #${lockedOrgId}`}
                </div>
              </div>
            )}
            {isGlobalAdmin() && !lockedOrgId && (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div><label style={lbl}>Tashkilot turi</label>
                    <select
                      value={modalSectorFilter}
                      onChange={e => {
                        setModalSectorFilter(e.target.value)
                        setModalDistrictFilter('')
                        setForm(p => ({ ...p, orgId: 0 }))
                      }}
                      style={inp}
                    >
                      <option value=''>— barchasi —</option>
                      {sectorOptions.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div><label style={lbl}>Hudud</label>
                    <select
                      value={modalDistrictFilter}
                      onChange={e => { setModalDistrictFilter(e.target.value); setForm(p => ({ ...p, orgId: 0 })) }}
                      style={inp}
                    >
                      <option value=''>— barchasi —</option>
                      {modalDistrictOptions.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>
                </div>
                <div><label style={lbl}>Tashkilot *</label>
                  <select value={form.orgId} onChange={e => setForm(p => ({ ...p, orgId: Number(e.target.value) }))} style={inp}>
                    <option value={0}>— tanlang —</option>
                    {orgs.filter(o =>
                      (!modalSectorFilter || o.sector === modalSectorFilter) &&
                      (!modalDistrictFilter || o.district === modalDistrictFilter)
                    ).map(o => (
                      <option key={o.id} value={o.id}>{o.district ? `${o.name} — ${o.district}` : o.name}</option>
                    ))}
                  </select>
                </div>
              </>
            )}
            <div><label style={lbl}>F.I.Sh. *</label>
              <input value={form.fullName} onChange={e => setForm(p => ({ ...p, fullName: e.target.value }))} style={inp} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div><label style={lbl}>Lavozim *</label>
                <input value={form.position} onChange={e => setForm(p => ({ ...p, position: e.target.value }))} style={inp} />
              </div>
              <div><label style={lbl}>Bo'lim</label>
                {isBrigadeSector ? (
                  <>
                    <select value={form.department} onChange={e => setForm(p => ({ ...p, department: e.target.value }))} style={inp}>
                      <option value="">— tanlang —</option>
                      {deptLabels.map(d => <option key={d.id} value={d.name}>{d.name}</option>)}
                    </select>
                    <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                      <input
                        value={newLabelName}
                        onChange={e => setNewLabelName(e.target.value)}
                        placeholder="yangi nom, masalan 4-brigada"
                        style={{ ...inp, fontSize: 12, padding: '5px 8px' }}
                      />
                      <button
                        type="button"
                        disabled={!newLabelName.trim() || addLabelMut.isPending}
                        onClick={() => addLabelMut.mutate(newLabelName.trim())}
                        style={{ padding: '5px 10px', borderRadius: 6, border: 'none', background: '#3b82f6', color: '#fff', fontSize: 12, cursor: 'pointer', whiteSpace: 'nowrap' }}
                      >
                        + Qo'shish
                      </button>
                    </div>
                  </>
                ) : (
                  <input value={form.department} onChange={e => setForm(p => ({ ...p, department: e.target.value }))} style={inp} placeholder="masalan: Buxgalteriya" />
                )}
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div><label style={lbl}>Tug'ilgan sana</label>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="dd.mm.yyyy"
                  maxLength={10}
                  value={birthDateText}
                  onChange={e => {
                    const formatted = formatDateTyping(e.target.value)
                    setBirthDateText(formatted)
                    setForm(p => ({ ...p, birthDate: displayToIsoDate(formatted) }))
                  }}
                  style={inp}
                />
              </div>
              <div><label style={lbl}>Telefon</label>
                <input value={form.phoneNumber} onChange={e => setForm(p => ({ ...p, phoneNumber: e.target.value }))} style={inp} placeholder="+998..." />
              </div>
            </div>
            <div><label style={lbl}>Manzil</label>
              <input value={form.address} onChange={e => setForm(p => ({ ...p, address: e.target.value }))} style={inp} />
            </div>
            {saveError && (
              <div style={{ padding: '8px 12px', borderRadius: 6, background: dark ? '#450a0a' : '#fef2f2', color: dark ? '#fca5a5' : '#b91c1c', fontSize: 13 }}>
                {saveError}
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button onClick={() => setModal(null)} style={{ padding: '6px 14px', borderRadius: 6, border: `1px solid ${dark ? '#334155' : '#e2e8f0'}`, background: 'none', color: dark ? '#94a3b8' : '#64748b', cursor: 'pointer', fontSize: 13 }}>Bekor</button>
              <button disabled={createMut.isPending || editMut.isPending || !form.orgId || !form.fullName || !form.position} onClick={() => {
                setSaveError('')
                const d = { ...form, birthDate: form.birthDate || null }
                if (modal === 'create') createMut.mutate(d)
                else if (editItem) editMut.mutate({ ...editItem, ...d } as Employee)
              }} style={{ padding: '6px 14px', borderRadius: 6, border: 'none', background: '#3b82f6', color: '#fff', cursor: 'pointer', fontSize: 13 }}>
                {createMut.isPending || editMut.isPending ? 'Saqlanmoqda...' : 'Saqlash'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {modal === 'delete' && editItem && (
        <Modal title="O'chirish" onClose={() => setModal(null)} size="sm">
          <p style={{ color: dark ? '#94a3b8' : '#64748b', fontSize: 14, marginBottom: 16 }}>
            <strong style={{ color: dark ? '#f1f5f9' : '#1e293b' }}>{editItem.fullName}</strong> o&apos;chirilsinmi?
          </p>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button onClick={() => setModal(null)} style={{ padding: '6px 14px', borderRadius: 6, border: `1px solid ${dark ? '#334155' : '#e2e8f0'}`, background: 'none', color: dark ? '#94a3b8' : '#64748b', cursor: 'pointer', fontSize: 13 }}>Bekor</button>
            <button disabled={deleteMut.isPending} onClick={() => deleteMut.mutate(editItem.id)} style={{ padding: '6px 14px', borderRadius: 6, border: 'none', background: '#ef4444', color: '#fff', cursor: 'pointer', fontSize: 13 }}>
              {deleteMut.isPending ? "O'chirilmoqda..." : "O'chirish"}
            </button>
          </div>
        </Modal>
      )}

      {showImport && (
        <Modal title="Excel Import — Xodimlar" onClose={() => setShowImport(false)}>
          <ExcelImport
            moduleKey="xodim"
            moduleLabel="Xodimlar"
            fieldLabels={EMPLOYEE_FIELD_LABELS}
            orgId={importOrgId}
            onSuccess={() => { invalidateEmps(); setShowImport(false) }}
          />
        </Modal>
      )}
    </div>
  )
}
