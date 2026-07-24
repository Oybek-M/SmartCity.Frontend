import { type CSSProperties, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Heart, Search, Loader2, ChevronLeft, ChevronRight,
  Plus, Pencil, Trash2, CheckCircle2, Clock, AlertTriangle, X, Building2,
} from 'lucide-react'
import { useThemeStore } from '../store/theme'
import { useAuthStore } from '../store/auth'
import Modal from '../components/Modal'
import { api } from '../lib/api'

// ── Types ─────────────────────────────────────────────────────────────────
interface MedStats {
  total: number
  passed: number
  expired: number
  pending: number
}

interface OrgSummary {
  orgId: number
  orgName: string
  orgType: string
  orgTypeColor: string
  total: number
  passed: number
  expired: number
  pending: number
}

interface MedRecord {
  id: number | null   // null = hali qo'lda belgilanmagan, avtomatik "passed"
  employeeId: number
  orgId: number
  orgName: string
  fullName: string
  position: string
  checkupDate?: string
  expiryDate?: string
  status: 'passed' | 'pending' | 'expired'
  notes?: string
  isAuto: boolean
}

interface MedPage {
  items: MedRecord[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

interface RecordForm {
  orgId: number
  employeeId: number | null
  fullName: string
  position: string
  status: 'passed' | 'pending' | 'expired'
  checkupDate: string
  expiryDate: string
  notes: string
}

const FORM0 = (orgId = 0): RecordForm => ({
  orgId, employeeId: null, fullName: '', position: '', status: 'pending',
  checkupDate: '', expiryDate: '', notes: '',
})

const STATUS_CFG = {
  passed:  { label: "O'tdi",        color: '#22c55e', bg: '#dcfce7', darkBg: '#052e16', darkColor: '#86efac', Icon: CheckCircle2 },
  pending: { label: 'Kutilmoqda',   color: '#f59e0b', bg: '#fef3c7', darkBg: '#1c1407', darkColor: '#fcd34d', Icon: Clock },
  expired: { label: 'Muddati o\'tdi', color: '#ef4444', bg: '#fee2e2', darkBg: '#1f0a0a', darkColor: '#fca5a5', Icon: AlertTriangle },
}

// ── Component ──────────────────────────────────────────────────────────────
export default function FarovonHayotPage() {
  const { theme } = useThemeStore()
  const dark = theme === 'dark' || theme === 'night'
  const { isAdminUp } = useAuthStore()
  const isAdmin = isAdminUp()
  const qc = useQueryClient()

  const [selectedOrg, setSelectedOrg]   = useState<OrgSummary | null>(null)
  const [search, setSearch]             = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage]                 = useState(1)
  const PAGE_SIZE = 20

  type ModalT = 'create' | 'edit' | 'delete' | null
  const [modal, setModal]     = useState<ModalT>(null)
  const [editItem, setEditItem] = useState<MedRecord | null>(null)
  const [form, setForm]         = useState<RecordForm>(FORM0())

  // ── Colors ──────────────────────────────────────────────────────────────
  const bg     = dark ? '#1e293b' : '#f8fafc'
  const card   = dark ? '#0f172a' : '#ffffff'
  const border = dark ? '#334155' : '#e2e8f0'
  const text   = dark ? '#f1f5f9' : '#1e293b'
  const muted  = dark ? '#94a3b8' : '#64748b'

  const inp: CSSProperties = {
    width: '100%', padding: '6px 10px', borderRadius: 6, fontSize: 13,
    border: `1px solid ${border}`, background: dark ? '#0f172a' : '#f8fafc',
    color: text, outline: 'none', boxSizing: 'border-box',
  }
  const lbl: CSSProperties = { fontSize: 12, marginBottom: 4, display: 'block', color: muted }
  const addBtn: CSSProperties = {
    background: '#3b82f6', color: '#fff', padding: '6px 12px', borderRadius: 6,
    border: 'none', cursor: 'pointer', fontSize: 12,
    display: 'inline-flex', alignItems: 'center', gap: 4,
  }

  // ── Queries ──────────────────────────────────────────────────────────────
  const { data: stats } = useQuery<MedStats>({
    queryKey: ['med-stats'],
    queryFn: () => api.get('/med-checkups/stats').then(r => r.data),
  })

  const { data: orgs = [], isLoading: orgsLoading } = useQuery<OrgSummary[]>({
    queryKey: ['med-by-org'],
    queryFn: () => api.get('/med-checkups/by-org').then(r => r.data),
  })

  const { data: records, isLoading: recLoading } = useQuery<MedPage>({
    queryKey: ['med-records', selectedOrg?.orgId, page, search, statusFilter],
    queryFn: () => api.get('/med-checkups', {
      params: {
        orgId: selectedOrg?.orgId,
        page,
        pageSize: PAGE_SIZE,
        search: search || undefined,
        status: statusFilter || undefined,
      },
    }).then(r => r.data),
    enabled: !!selectedOrg,
    placeholderData: prev => prev,
  })

  // Belgilash modalidagi xodim tanlash uchun — hali qo'lda belgilanmagan (avtomatik) xodimlar ro'yxati
  const { data: allOrgRecords } = useQuery<MedPage>({
    queryKey: ['med-records-all', selectedOrg?.orgId],
    queryFn: () => api.get('/med-checkups', {
      params: { orgId: selectedOrg?.orgId, pageSize: 1000 },
    }).then(r => r.data),
    enabled: !!selectedOrg,
  })
  const autoEmployees = (allOrgRecords?.items ?? []).filter(r => r.isAuto)

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['med-records'] })
    qc.invalidateQueries({ queryKey: ['med-records-all'] })
    qc.invalidateQueries({ queryKey: ['med-stats'] })
    qc.invalidateQueries({ queryKey: ['med-by-org'] })
  }

  const createMut = useMutation({
    mutationFn: (d: RecordForm) => api.post('/med-checkups', {
      orgId: d.orgId,
      fullName: d.fullName,
      position: d.position,
      checkupDate: d.checkupDate || null,
      expiryDate: d.expiryDate || null,
      status: d.status,
      notes: d.notes || null,
    }),
    onSuccess: () => { invalidate(); setModal(null) },
  })

  const editMut = useMutation({
    mutationFn: (d: RecordForm & { id: number }) => api.put(`/med-checkups/${d.id}`, {
      fullName: d.fullName,
      position: d.position,
      checkupDate: d.checkupDate || null,
      expiryDate: d.expiryDate || null,
      status: d.status,
      notes: d.notes || null,
    }),
    onSuccess: () => { invalidate(); setModal(null) },
  })

  const deleteMut = useMutation({
    mutationFn: (id: number) => api.delete(`/med-checkups/${id}`),
    onSuccess: () => { invalidate(); setModal(null) },
  })

  const openCreate = () => {
    setForm(FORM0(selectedOrg?.orgId ?? 0))
    setEditItem(null)
    setModal('create')
  }

  const openEdit = (r: MedRecord) => {
    setEditItem(r)
    setForm({
      orgId: r.orgId,
      employeeId: r.employeeId,
      fullName: r.fullName,
      position: r.position,
      status: r.isAuto ? 'pending' : r.status,
      checkupDate: r.checkupDate ? r.checkupDate.split('T')[0] : '',
      expiryDate: r.expiryDate ? r.expiryDate.split('T')[0] : '',
      notes: r.notes ?? '',
    })
    setModal('edit')
  }

  const fmtDate = (d?: string) => d ? new Date(d).toLocaleDateString('uz-UZ') : '—'

  const totalPages = records?.totalPages ?? 1

  // ── Stats cards ──────────────────────────────────────────────────────────
  const STAT_CARDS = [
    { label: 'Jami xodimlar', value: stats?.total, color: '#3b82f6', Icon: Heart },
    { label: "Ko'rikdan o'tdi", value: stats?.passed, color: '#22c55e', Icon: CheckCircle2 },
    { label: 'Muddati o\'tdi', value: stats?.expired, color: '#ef4444', Icon: AlertTriangle },
    { label: 'Kutilmoqda', value: stats?.pending, color: '#f59e0b', Icon: Clock },
  ]

  return (
    <div style={{ minHeight: '100vh', background: bg, padding: '24px', color: text }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <Heart size={28} color="#ec4899" />
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0 }}>Farovon hayot — MED ko'rik</h1>
          <p style={{ fontSize: 13, color: muted, margin: 0 }}>
            Davlat tashkilotlari xodimlarining tibbiy ko'rik holati
          </p>
        </div>
      </div>

      {/* Stats cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 16, marginBottom: 28 }}>
        {STAT_CARDS.map(({ label, value, color, Icon }) => (
          <div key={label} style={{
            background: card, border: `1px solid ${border}`, borderRadius: 12,
            padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 14,
          }}>
            <div style={{
              width: 44, height: 44, borderRadius: 10, display: 'flex', alignItems: 'center',
              justifyContent: 'center', background: `${color}20`, flexShrink: 0,
            }}>
              <Icon size={22} color={color} />
            </div>
            <div>
              <div style={{ fontSize: 26, fontWeight: 700, color }}>{value ?? '—'}</div>
              <div style={{ fontSize: 12, color: muted }}>{label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Two-panel layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '340px 1fr', gap: 20, alignItems: 'start' }}>

        {/* Left — Org cards */}
        <div style={{
          background: card, border: `1px solid ${border}`, borderRadius: 12,
          padding: 16, maxHeight: 600, overflowY: 'auto',
        }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: muted, marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Tashkilotlar
          </div>

          {orgsLoading && (
            <div style={{ textAlign: 'center', padding: 32 }}>
              <Loader2 size={24} className="animate-spin" color="#3b82f6" />
            </div>
          )}

          {orgs.map(org => {
            const active = selectedOrg?.orgId === org.orgId
            const pct = org.total > 0 ? Math.round((org.passed / org.total) * 100) : 0
            return (
              <div
                key={org.orgId}
                onClick={() => { setSelectedOrg(org); setPage(1); setSearch(''); setStatusFilter('') }}
                style={{
                  padding: '12px 14px', borderRadius: 10, marginBottom: 8,
                  cursor: 'pointer', transition: 'all 0.15s',
                  background: active
                    ? (dark ? 'rgba(59,130,246,0.15)' : '#eff6ff')
                    : (dark ? '#1e293b' : '#f8fafc'),
                  border: `1px solid ${active ? '#3b82f6' : border}`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                  <div style={{ fontWeight: 600, fontSize: 13, color: text, lineHeight: 1.3 }}>{org.orgName}</div>
                  <div style={{
                    fontSize: 10, padding: '2px 6px', borderRadius: 4, fontWeight: 600,
                    color: org.orgTypeColor, background: `${org.orgTypeColor}22`,
                  }}>
                    {org.orgType}
                  </div>
                </div>

                {/* Progress bar */}
                <div style={{ height: 4, borderRadius: 2, background: dark ? '#334155' : '#e2e8f0', marginBottom: 6 }}>
                  <div style={{ height: '100%', borderRadius: 2, background: '#22c55e', width: `${pct}%`, transition: 'width 0.3s' }} />
                </div>

                <div style={{ display: 'flex', gap: 12, fontSize: 11, color: muted }}>
                  <span style={{ color: '#22c55e' }}>✓ {org.passed}</span>
                  <span style={{ color: '#ef4444' }}>✗ {org.expired}</span>
                  <span style={{ color: '#f59e0b' }}>⏳ {org.pending}</span>
                  <span style={{ marginLeft: 'auto' }}>{org.total} ta</span>
                </div>
              </div>
            )
          })}
        </div>

        {/* Right — Records table */}
        <div style={{ background: card, border: `1px solid ${border}`, borderRadius: 12, overflow: 'hidden' }}>

          {!selectedOrg ? (
            <div style={{ padding: 48, textAlign: 'center' }}>
              <Building2 size={48} color={muted} style={{ marginBottom: 12 }} />
              <div style={{ fontSize: 15, color: muted }}>Chap paneldan tashkilot tanlang</div>
            </div>
          ) : (
            <>
              {/* Table header */}
              <div style={{
                padding: '14px 20px', borderBottom: `1px solid ${border}`,
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10,
              }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 15 }}>{selectedOrg.orgName}</div>
                  <div style={{ fontSize: 12, color: muted }}>Ko'rik yozuvlari</div>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  {/* Search */}
                  <div style={{ position: 'relative' }}>
                    <Search size={14} color={muted} style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)' }} />
                    <input
                      value={search}
                      onChange={e => { setSearch(e.target.value); setPage(1) }}
                      placeholder="Ism yoki lavozim..."
                      style={{
                        paddingLeft: 28, paddingRight: 8, paddingTop: 6, paddingBottom: 6,
                        borderRadius: 6, border: `1px solid ${border}`, background: bg,
                        color: text, fontSize: 12, outline: 'none', width: 180,
                      }}
                    />
                  </div>

                  {/* Status filter */}
                  <select
                    value={statusFilter}
                    onChange={e => { setStatusFilter(e.target.value); setPage(1) }}
                    style={{ ...inp, width: 'auto', padding: '6px 8px', fontSize: 12 }}
                  >
                    <option value="">Barcha holat</option>
                    <option value="passed">O'tdi</option>
                    <option value="pending">Kutilmoqda</option>
                    <option value="expired">Muddati o'tdi</option>
                  </select>

                  {/* Add button */}
                  <button onClick={openCreate} style={addBtn}>
                    <Plus size={13} /> Holat belgilash
                  </button>
                </div>
              </div>

              {/* Table */}
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: dark ? '#0f172a' : '#f8fafc' }}>
                      {['F.I.Sh.', 'Lavozim', 'Ko\'rik sanasi', 'Muddat', 'Holat', 'Izoh', ''].map(h => (
                        <th key={h} style={{
                          padding: '10px 14px', textAlign: 'left', fontSize: 11, fontWeight: 600,
                          color: muted, textTransform: 'uppercase', letterSpacing: '0.04em',
                          borderBottom: `1px solid ${border}`,
                        }}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {recLoading && (
                      <tr>
                        <td colSpan={7} style={{ textAlign: 'center', padding: 32 }}>
                          <Loader2 size={20} color="#3b82f6" style={{ display: 'inline-block' }} />
                        </td>
                      </tr>
                    )}
                    {!recLoading && records?.items.length === 0 && (
                      <tr>
                        <td colSpan={7} style={{ textAlign: 'center', padding: 32, color: muted }}>
                          Xodimlar topilmadi
                        </td>
                      </tr>
                    )}
                    {records?.items.map(r => {
                      const s = STATUS_CFG[r.status] ?? STATUS_CFG.pending
                      const StatusIcon = s.Icon
                      return (
                        <tr key={r.id ?? `emp-${r.employeeId}`} style={{ borderBottom: `1px solid ${border}` }}>
                          <td style={{ padding: '10px 14px', fontWeight: 500 }}>{r.fullName}</td>
                          <td style={{ padding: '10px 14px', color: muted }}>{r.position}</td>
                          <td style={{ padding: '10px 14px' }}>{fmtDate(r.checkupDate)}</td>
                          <td style={{ padding: '10px 14px' }}>
                            {r.expiryDate ? (
                              <span style={{
                                color: new Date(r.expiryDate) < new Date() ? '#ef4444' : muted,
                                fontWeight: new Date(r.expiryDate) < new Date() ? 600 : 400,
                              }}>
                                {fmtDate(r.expiryDate)}
                              </span>
                            ) : '—'}
                          </td>
                          <td style={{ padding: '10px 14px' }}>
                            <span style={{
                              display: 'inline-flex', alignItems: 'center', gap: 4,
                              padding: '3px 8px', borderRadius: 12, fontSize: 11, fontWeight: 600,
                              color: dark ? s.darkColor : s.color,
                              background: dark ? s.darkBg : s.bg,
                            }}>
                              <StatusIcon size={11} />
                              {s.label}
                            </span>
                            {r.isAuto && (
                              <span style={{ marginLeft: 6, fontSize: 10, color: muted, fontStyle: 'italic' }}>
                                avtomatik
                              </span>
                            )}
                          </td>
                          <td style={{ padding: '10px 14px', color: muted, fontSize: 12, maxWidth: 140, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {r.notes || '—'}
                          </td>
                          <td style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>
                            <button onClick={() => openEdit(r)} title={r.isAuto ? "Qo'lda belgilash" : 'Tahrirlash'}
                              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#3b82f6', padding: '2px 6px' }}>
                              <Pencil size={14} />
                            </button>
                            {isAdmin && r.id !== null && (
                              <button onClick={() => { setEditItem(r); setModal('delete') }} title="O'chirish (avtomatikka qaytaradi)"
                                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', padding: '2px 6px' }}>
                                <Trash2 size={14} />
                              </button>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {(records?.total ?? 0) > 0 && (
                <div style={{
                  padding: '12px 20px', borderTop: `1px solid ${border}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  fontSize: 12, color: muted,
                }}>
                  <span>Jami: {records?.total} ta yozuv</span>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <button
                      disabled={page <= 1}
                      onClick={() => setPage(p => p - 1)}
                      style={{ background: 'none', border: `1px solid ${border}`, borderRadius: 6, padding: '3px 7px', cursor: page <= 1 ? 'not-allowed' : 'pointer', opacity: page <= 1 ? 0.4 : 1 }}
                    >
                      <ChevronLeft size={14} color={text} />
                    </button>
                    <span>{page} / {totalPages}</span>
                    <button
                      disabled={page >= totalPages}
                      onClick={() => setPage(p => p + 1)}
                      style={{ background: 'none', border: `1px solid ${border}`, borderRadius: 6, padding: '3px 7px', cursor: page >= totalPages ? 'not-allowed' : 'pointer', opacity: page >= totalPages ? 0.4 : 1 }}
                    >
                      <ChevronRight size={14} color={text} />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* ── Create / Edit Modal ──────────────────────────────────────────── */}
      {(modal === 'create' || modal === 'edit') && (
        <Modal title="" onClose={() => setModal(null)}>
          <div style={{ padding: '24px', minWidth: 380 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: text }}>
                {modal === 'create' ? "Xodim holatini belgilash" : "Belgilangan holatni tahrirlash"}
              </h2>
              <button onClick={() => setModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: muted }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'grid', gap: 14 }}>
              {modal === 'create' ? (
                <div>
                  <label style={lbl}>Xodim *</label>
                  <select
                    value={form.employeeId ?? ''}
                    onChange={e => {
                      const emp = autoEmployees.find(x => x.employeeId === +e.target.value)
                      setForm(f => ({ ...f, employeeId: emp?.employeeId ?? null, fullName: emp?.fullName ?? '', position: emp?.position ?? '' }))
                    }}
                    style={inp}
                  >
                    <option value="">— tanlang —</option>
                    {autoEmployees.map(e => (
                      <option key={e.employeeId} value={e.employeeId}>{e.fullName} — {e.position}</option>
                    ))}
                  </select>
                  {autoEmployees.length === 0 && (
                    <div style={{ fontSize: 11, color: muted, marginTop: 4 }}>
                      Bu tashkilotdagi barcha xodimlar allaqachon belgilangan.
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14, color: text }}>{form.fullName}</div>
                  <div style={{ fontSize: 12, color: muted }}>{form.position}</div>
                </div>
              )}
              <div>
                <label style={lbl}>Holat *</label>
                <select
                  value={form.status}
                  onChange={e => setForm(f => ({ ...f, status: e.target.value as RecordForm['status'] }))}
                  style={inp}
                >
                  <option value="passed">O'tdi</option>
                  <option value="pending">Kutilmoqda</option>
                  <option value="expired">Muddati o'tdi</option>
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={lbl}>Ko'rik sanasi</label>
                  <input
                    type="date"
                    value={form.checkupDate}
                    onChange={e => setForm(f => ({ ...f, checkupDate: e.target.value }))}
                    style={inp}
                  />
                </div>
                <div>
                  <label style={lbl}>Muddat tugashi</label>
                  <input
                    type="date"
                    value={form.expiryDate}
                    onChange={e => setForm(f => ({ ...f, expiryDate: e.target.value }))}
                    style={inp}
                  />
                </div>
              </div>
              <div>
                <label style={lbl}>Izoh</label>
                <textarea
                  value={form.notes}
                  onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                  placeholder="Qo'shimcha izoh (ixtiyoriy)"
                  rows={2}
                  style={{ ...inp, resize: 'vertical' }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 20 }}>
              <button
                onClick={() => setModal(null)}
                style={{ padding: '7px 16px', borderRadius: 6, border: `1px solid ${border}`, background: 'none', color: text, cursor: 'pointer', fontSize: 13 }}
              >
                Bekor
              </button>
              <button
                onClick={() => {
                  if (!form.fullName.trim() || !form.position.trim()) return
                  if (modal === 'create') {
                    if (!form.employeeId) return
                    createMut.mutate(form)
                  } else if (editItem) {
                    if (editItem.id !== null) editMut.mutate({ ...form, id: editItem.id })
                    else createMut.mutate(form)
                  }
                }}
                disabled={createMut.isPending || editMut.isPending || (modal === 'create' && !form.employeeId)}
                style={{ ...addBtn, padding: '7px 20px', fontSize: 13 }}
              >
                {(createMut.isPending || editMut.isPending) ? <Loader2 size={14} /> : (modal === 'create' || editItem?.id === null ? 'Saqlash' : 'Yangilash')}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ── Delete Modal ─────────────────────────────────────────────────── */}
      {modal === 'delete' && editItem && (
        <Modal title="" onClose={() => setModal(null)}>
          <div style={{ padding: '24px', minWidth: 340 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 12px', color: text }}>O'chirishni tasdiqlang</h2>
            <p style={{ fontSize: 13, color: muted, marginBottom: 20 }}>
              <strong>{editItem.fullName}</strong> uchun qo'lda belgilangan holat o'chiriladi va xodim avtomatik "o'tdi" holatiga qaytadi.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button
                onClick={() => setModal(null)}
                style={{ padding: '7px 16px', borderRadius: 6, border: `1px solid ${border}`, background: 'none', color: text, cursor: 'pointer', fontSize: 13 }}
              >
                Bekor
              </button>
              <button
                onClick={() => editItem.id !== null && deleteMut.mutate(editItem.id)}
                disabled={deleteMut.isPending}
                style={{ padding: '7px 20px', borderRadius: 6, border: 'none', background: '#ef4444', color: '#fff', cursor: 'pointer', fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                {deleteMut.isPending ? <Loader2 size={14} /> : <Trash2 size={14} />} O'chirish
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
