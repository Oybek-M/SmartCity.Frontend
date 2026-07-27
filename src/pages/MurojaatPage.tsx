// frontend/src/pages/MurojaatPage.tsx
// Task 18: 24/7 Murojaat — fuqarolar murojaatlari dashboard
// Telegram bot integratsiyasi: backend dan status so'raladi
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import { useThemeStore } from '../store/theme'
import { usePermission } from '../hooks/usePermission'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'
import {
  MessageSquare, Clock, CheckCircle2, XCircle, Eye,
  Search, Filter, Plus, Send, ChevronRight,
  Phone, User, Tag, Calendar, BarChart3,
  AlertCircle, RefreshCw, FileDown, Building2, MapPin,
} from 'lucide-react'

// ── Types ─────────────────────────────────────────────────────────────────────
interface Murojaat {
  id: number
  ismFamiliya: string
  telefon: string | null
  matn: string
  kategoriya: string
  holat: string
  javobMatni: string | null
  javobVaqti: string | null
  kirimVaqti: string
  botChatId: number | null
  mfyId: number | null
  mfyNomi: string | null
  tashkilotId: number | null
  tashkilotNomi: string | null
  deadline: string | null
}

interface MfyItem { id: number; name: string; district: string; isActive: boolean }
interface OrgLookup { id: number; name: string }

interface MurojaatStats {
  total: number
  kutilmoqda: number
  koribChiqilmoqda: number
  halQilindi: number
  radEtildi: number
  muddatiOtgan: number
  byTashkilot: Record<string, number>
}

interface PagedResult<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

// ── Constants ─────────────────────────────────────────────────────────────────
const KATEGORIYALAR = ['Yo\'l', 'Suv', 'Elektr', 'Uy-joy', 'Kommunal', 'Boshqa']

const HOLAT_CFG: Record<string, { label: string; color: string; bg: string; icon: React.ReactNode }> = {
  "Kutilmoqda":         { label: "Kutilmoqda",         color: '#d97706', bg: '#fef3c7', icon: <Clock       size={12} /> },
  "Ko'rib chiqilmoqda": { label: "Ko'rib chiqilmoqda", color: '#2563eb', bg: '#dbeafe', icon: <Eye         size={12} /> },
  "Hal qilindi":        { label: "Hal qilindi",        color: '#16a34a', bg: '#dcfce7', icon: <CheckCircle2 size={12} /> },
  "Rad etildi":         { label: "Rad etildi",         color: '#dc2626', bg: '#fee2e2', icon: <XCircle      size={12} /> },
}

const HOLAT_OPTIONS = ["Ko'rib chiqilmoqda", "Hal qilindi", "Rad etildi"]

// ── Utilities ─────────────────────────────────────────────────────────────────
function formatDate(iso: string) {
  const d = new Date(iso)
  return d.toLocaleDateString('uz-UZ', { day:'2-digit', month:'2-digit', year:'numeric',
    hour:'2-digit', minute:'2-digit' })
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1)  return 'Hozir'
  if (m < 60) return `${m} daqiqa oldin`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} soat oldin`
  return `${Math.floor(h / 24)} kun oldin`
}

// N ta ish kunini (dam olish kunlarisiz — shanba/yakshanba) qo'shadi
function addBusinessDays(start: Date, days: number): Date {
  const d = new Date(start)
  let added = 0
  while (added < days) {
    d.setDate(d.getDate() + 1)
    const day = d.getDay() // 0 = yakshanba, 6 = shanba
    if (day !== 0 && day !== 6) added++
  }
  return d
}

function toDatetimeLocal(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

// Deadline'gacha (yoki o'tgan) kunlar sonini kalendar kun bo'yicha hisoblaydi
function deadlineDaysLeft(iso: string): number {
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  return Math.round((startOfDay(new Date(iso)) - startOfDay(new Date())) / 86400000)
}

function DeadlineBadge({ iso }: { iso: string }) {
  const days = deadlineDaysLeft(iso)
  const label = days > 0 ? `+${days}` : `${days}`
  const color = days < 0 ? '#dc2626' : days === 0 ? '#d97706' : '#16a34a'
  const bg    = days < 0 ? '#fee2e2' : days === 0 ? '#fef3c7' : '#dcfce7'
  const text  = days < 0 ? `Muddati o'tgan (${Math.abs(days)} kun)` : days === 0 ? "Bugun tugaydi" : `${days} kun qoldi`
  return (
    <span title={text} style={{
      display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 11, fontWeight: 700,
      color, background: bg, borderRadius: 20, padding: '2px 8px', flexShrink: 0,
    }}>
      ⏰ {label}
    </span>
  )
}

// ── Stat Card ─────────────────────────────────────────────────────────────────
function StatCard({ label, value, color, icon, onClick, active }:
  { label: string; value: number; color: string; icon: React.ReactNode
    onClick?: () => void; active?: boolean }) {
  return (
    <button
      onClick={onClick}
      className="flex-1 min-w-0 rounded-2xl p-4 text-left transition-all hover:scale-[1.02]"
      style={{
        background: active ? color + '18' : 'rgba(255,255,255,0.82)',
        border: `1.5px solid ${active ? color + '55' : 'rgba(255,255,255,0.7)'}`,
        boxShadow: active ? `0 0 0 2px ${color}33` : '0 2px 8px rgba(0,0,0,0.06)',
      }}
    >
      <div className="flex items-center gap-2 mb-2">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{ background: color + '18', color }}>
          {icon}
        </div>
        <span className="text-xs text-slate-500 font-medium">{label}</span>
      </div>
      <div className="text-3xl font-bold" style={{ color }}>{value}</div>
    </button>
  )
}

// ── Murojaat Row ──────────────────────────────────────────────────────────────
function MurojaatRow({ m, onSelect }: { m: Murojaat; onSelect: (m: Murojaat) => void }) {
  const cfg = HOLAT_CFG[m.holat] ?? HOLAT_CFG["Kutilmoqda"]
  return (
    <button
      onClick={() => onSelect(m)}
      className="w-full text-left flex items-start gap-3 px-4 py-3.5 border-b last:border-0 hover:bg-slate-50/80 transition-colors"
      style={{ borderColor: 'rgba(0,0,0,0.05)' }}
    >
      {/* Avatar */}
      <div className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 text-white text-sm font-bold"
        style={{ background: cfg.color }}>
        {m.ismFamiliya?.[0]?.toUpperCase() ?? '?'}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <span className="text-sm font-semibold text-slate-800 truncate">{m.ismFamiliya}</span>
          <span className="text-xs px-1.5 py-0.5 rounded-full font-medium flex-shrink-0"
            style={{ background: cfg.bg, color: cfg.color }}>
            {m.kategoriya}
          </span>
        </div>
        <p className="text-xs text-slate-500 truncate">{m.matn}</p>
        <div className="flex items-center gap-3 mt-1">
          <span className="text-xs flex items-center gap-1" style={{ color: cfg.color }}>
            {cfg.icon} {cfg.label}
          </span>
          <span className="text-xs text-slate-400">{timeAgo(m.kirimVaqti)}</span>
          {m.botChatId && (
            <span className="text-xs text-slate-400 flex items-center gap-0.5">
              🤖 Bot
            </span>
          )}
          {m.deadline && <DeadlineBadge iso={m.deadline} />}
        </div>
      </div>
      <ChevronRight size={14} className="text-slate-400 mt-2 flex-shrink-0" />
    </button>
  )
}

// ── Create Modal ──────────────────────────────────────────────────────────────
function CreateModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient()
  const [form, setForm] = useState({
    ismFamiliya: '', telefon: '', matn: '', kategoriya: "Boshqa",
    mfyId: null as number | null, mfyNomi: '',
    tashkilotId: null as number | null, tashkilotNomi: '',
    deadline: '', deadlineDays: null as number | null,
  })

  const { data: mfylar } = useQuery<MfyItem[]>({
    queryKey: ['mfylar'],
    queryFn: () => api.get('/murojaatlar/mfylar').then(r => r.data),
  })

  const { data: tashkilotlar } = useQuery<OrgLookup[]>({
    queryKey: ['org-lookup'],
    queryFn: () => api.get('/organizations/lookup').then(r => r.data),
  })

  const create = useMutation({
    mutationFn: (data: typeof form) => {
      const { deadlineDays: _deadlineDays, ...rest } = data
      return api.post('/murojaatlar', {
        ...rest,
        deadline: data.deadline ? new Date(data.deadline).toISOString() : null,
      }).then(r => r.data)
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['murojaatlar'] }); onClose() }
  })

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) =>
    setForm(f => ({ ...f, [k]: v }))

  const handleMfyChange = (id: string) => {
    const mfy = mfylar?.find(m => m.id === +id)
    setForm(f => ({ ...f, mfyId: mfy?.id ?? null, mfyNomi: mfy?.name ?? '' }))
  }

  const handleOrgChange = (id: string) => {
    const org = tashkilotlar?.find(o => o.id === +id)
    setForm(f => ({ ...f, tashkilotId: org?.id ?? null, tashkilotNomi: org?.name ?? '' }))
  }

  const inputCls = "w-full border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
  const borderStyle = { borderColor: 'rgba(0,0,0,0.12)' }

  return (
    <Modal title="Yangi murojaat qo'shish" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-slate-600 mb-1 block">Ism Familiya *</label>
            <input value={form.ismFamiliya} onChange={e => set('ismFamiliya', e.target.value)}
              placeholder="Aliyev Bobur"
              className={inputCls} style={borderStyle} />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 mb-1 block">Telefon</label>
            <input value={form.telefon} onChange={e => set('telefon', e.target.value)}
              placeholder="+998 90 123 45 67"
              className={inputCls} style={borderStyle} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-slate-600 mb-1 flex items-center gap-1 block">
              <MapPin size={11} /> MFY
            </label>
            <select value={form.mfyId ?? ''} onChange={e => handleMfyChange(e.target.value)}
              className={inputCls} style={borderStyle}>
              <option value="">— Tanlang —</option>
              {mfylar?.map(m => (
                <option key={m.id} value={m.id}>{m.name} ({m.district})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600 mb-1 flex items-center gap-1 block">
              <Building2 size={11} /> Tashkilot
            </label>
            <select value={form.tashkilotId ?? ''} onChange={e => handleOrgChange(e.target.value)}
              className={inputCls} style={borderStyle}>
              <option value="">— Tanlang —</option>
              {tashkilotlar?.map(o => (
                <option key={o.id} value={o.id}>{o.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-600 mb-1 flex items-center gap-1 block">
            <Calendar size={11} /> Muddat (ish kuni)
          </label>
          <div className="flex gap-2">
            {[3, 5, 7, 10].map(n => (
              <button key={n} type="button"
                onClick={() => {
                  const d = addBusinessDays(new Date(), n)
                  set('deadline', toDatetimeLocal(d))
                  set('deadlineDays', n)
                }}
                className="flex-1 py-2 rounded-xl text-xs font-semibold border transition-colors"
                style={{
                  borderColor: form.deadlineDays === n ? '#1e3a5f' : 'rgba(0,0,0,0.12)',
                  background: form.deadlineDays === n ? '#1e3a5f' : '#fff',
                  color: form.deadlineDays === n ? '#fff' : '#475569',
                }}>
                {n} kun
              </button>
            ))}
            {form.deadline && (
              <button type="button"
                onClick={() => { set('deadline', ''); set('deadlineDays', null) }}
                className="px-2 text-xs text-slate-400 hover:text-red-500" title="Muddatni bekor qilish">
                ✕
              </button>
            )}
          </div>
          {form.deadline && (
            <p className="text-xs text-slate-500 mt-1.5">Muddat: {formatDate(form.deadline)}</p>
          )}
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-600 mb-1 block">Murojaat matni *</label>
          <textarea value={form.matn} onChange={e => set('matn', e.target.value)}
            placeholder="Murojaat mazmunini yozing..."
            rows={4}
            className="w-full border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none"
            style={borderStyle} />
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button onClick={onClose}
            className="px-4 py-2 text-sm rounded-xl text-slate-600 hover:bg-slate-100 transition-colors">
            Bekor
          </button>
          <button
            onClick={() => create.mutate(form)}
            disabled={!form.ismFamiliya || !form.matn || create.isPending}
            className="px-4 py-2 text-sm rounded-xl font-semibold text-white transition-colors"
            style={{ background: '#1e3a5f' }}>
            {create.isPending ? 'Saqlanmoqda...' : 'Qo\'shish'}
          </button>
        </div>
        {create.isError && (
          <p className="text-xs text-red-600">Xato yuz berdi, qayta urinib ko'ring</p>
        )}
      </div>
    </Modal>
  )
}

// ── Detail / Reply Modal ───────────────────────────────────────────────────────
function DetailModal({ m, onClose }: { m: Murojaat; onClose: () => void }) {
  const qc = useQueryClient()
  const { canEdit } = usePermission()
  const [javob, setJavob]     = useState(m.javobMatni ?? '')
  const [holat, setHolat]     = useState<string>(
    m.holat === 'Kutilmoqda' ? "Ko'rib chiqilmoqda" : m.holat
  )
  const [sent, setSent]       = useState(false)

  const cfg = HOLAT_CFG[m.holat] ?? HOLAT_CFG["Kutilmoqda"]
  const hasTelegram = !!m.botChatId
  const isResolved  = m.holat === 'Hal qilindi' || m.holat === 'Rad etildi'

  const reply = useMutation({
    mutationFn: (data: { javobMatni: string; holat: string }) =>
      api.put(`/murojaatlar/${m.id}/javob`, data).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['murojaatlar'] })
      setSent(true)
      setTimeout(onClose, 1200)
    },
  })

  // Tez amal: bitta tugma bilan holat + javob
  const quickAction = (targetHolat: string, defaultJavob: string) => {
    setHolat(targetHolat)
    if (!javob.trim()) setJavob(defaultJavob)
  }

  return (
    <Modal title={`Murojaat #${m.id}`} onClose={onClose}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxHeight: '80vh', overflowY: 'auto' }}>

        {/* ── Yuboruvchi ma'lumotlari ── */}
        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: '12px 14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 14, color: '#1e293b' }}>
              <User size={14} /> {m.ismFamiliya}
            </div>
            <span style={{
              fontSize: 11.5, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4,
              color: cfg.color, background: cfg.bg, borderRadius: 20, padding: '3px 10px',
            }}>
              {cfg.icon} {cfg.label}
            </span>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: 12, color: '#64748b' }}>
            {m.telefon && (
              <a href={`tel:${m.telefon}`} style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#0369a1', textDecoration: 'none' }}>
                <Phone size={11} /> {m.telefon}
              </a>
            )}
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <Tag size={11} /> {m.kategoriya}
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <Calendar size={11} /> {formatDate(m.kirimVaqti)}
            </span>
            {m.mfyNomi && (
              <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#0369a1' }}>
                <MapPin size={11} /> {m.mfyNomi}
              </span>
            )}
            {m.tashkilotNomi && (
              <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#7c3aed' }}>
                <Building2 size={11} /> {m.tashkilotNomi}
              </span>
            )}
            {m.deadline && (
              <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#64748b' }}>
                <Calendar size={11} /> Muddat: {formatDate(m.deadline)}
                <DeadlineBadge iso={m.deadline} />
              </span>
            )}
            {hasTelegram && (
              <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#7c3aed' }}>
                🤖 Telegram orqali yuborilgan
              </span>
            )}
          </div>
        </div>

        {/* ── Murojaat matni ── */}
        <div>
          <p style={{ fontSize: 11.5, fontWeight: 600, color: '#64748b', marginBottom: 6 }}>Murojaat matni:</p>
          <div style={{
            background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12,
            padding: '12px 14px', fontSize: 13.5, color: '#1e293b', lineHeight: 1.6,
          }}>
            {m.matn}
          </div>
        </div>

        {/* ── Avvalgi javob (agar bor bo'lsa) ── */}
        {m.javobMatni && (
          <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 12, padding: '12px 14px' }}>
            <p style={{ fontSize: 11.5, fontWeight: 700, color: '#16a34a', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
              <CheckCircle2 size={12} /> Berilgan javob {m.javobVaqti ? `(${formatDate(m.javobVaqti)})` : ''}
              {hasTelegram && <span style={{ fontSize: 10.5, color: '#7c3aed', marginLeft: 4 }}>📤 Telegram orqali yuborildi</span>}
            </p>
            <p style={{ fontSize: 13, color: '#166534' }}>{m.javobMatni}</p>
          </div>
        )}

        {/* ── Javob berish qismi ── */}
        {canEdit && !sent && (
          <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: 14 }}>

            {/* Tez amal tugmalari */}
            {!isResolved && (
              <div style={{ marginBottom: 12 }}>
                <p style={{ fontSize: 11.5, fontWeight: 600, color: '#64748b', marginBottom: 8 }}>
                  Tez amal:
                </p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    onClick={() => quickAction("Ko'rib chiqilmoqda", "Murojaatingiz ko'rib chiqilmoqda. Tez orada javob beramiz.")}
                    style={{
                      padding: '6px 12px', borderRadius: 8, border: '1px solid #93c5fd',
                      background: holat === "Ko'rib chiqilmoqda" ? '#dbeafe' : '#fff',
                      color: '#1d4ed8', fontSize: 12, fontWeight: 600, cursor: 'pointer',
                    }}>
                    🔄 Ko'rib chiqilmoqda
                  </button>
                  <button
                    onClick={() => quickAction("Hal qilindi", "Murojaatingiz muvaffaqiyatli hal qilindi. E'tiboringiz uchun rahmat!")}
                    style={{
                      padding: '6px 12px', borderRadius: 8, border: '1px solid #86efac',
                      background: holat === "Hal qilindi" ? '#dcfce7' : '#fff',
                      color: '#16a34a', fontSize: 12, fontWeight: 600, cursor: 'pointer',
                    }}>
                    ✅ Hal qilindi
                  </button>
                  <button
                    onClick={() => quickAction("Rad etildi", "Murojaatingiz ko'rib chiqildi, ammo qabul qilinmadi.")}
                    style={{
                      padding: '6px 12px', borderRadius: 8, border: '1px solid #fca5a5',
                      background: holat === "Rad etildi" ? '#fee2e2' : '#fff',
                      color: '#dc2626', fontSize: 12, fontWeight: 600, cursor: 'pointer',
                    }}>
                    ❌ Rad etildi
                  </button>
                </div>
              </div>
            )}

            {/* Holat select */}
            <div style={{ marginBottom: 10 }}>
              <label style={{ fontSize: 11.5, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 5 }}>
                Holat
              </label>
              <select value={holat} onChange={e => setHolat(e.target.value)}
                style={{
                  width: '100%', border: '1px solid #e2e8f0', borderRadius: 10,
                  padding: '8px 12px', fontSize: 13, outline: 'none', background: '#fff',
                }}>
                {HOLAT_OPTIONS.map(h => <option key={h}>{h}</option>)}
              </select>
            </div>

            {/* Javob textarea */}
            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: 11.5, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 5 }}>
                Javob matni {hasTelegram && <span style={{ color: '#7c3aed', fontWeight: 500 }}>— Telegram orqali yetkaziladi 🤖</span>}
              </label>
              <textarea
                value={javob}
                onChange={e => setJavob(e.target.value)}
                placeholder="Fuqaroga javob xatini yozing..."
                rows={4}
                style={{
                  width: '100%', border: '1px solid #e2e8f0', borderRadius: 10,
                  padding: '10px 12px', fontSize: 13, outline: 'none',
                  resize: 'none', fontFamily: 'inherit', lineHeight: 1.55,
                  boxSizing: 'border-box',
                }}
              />
            </div>

            {/* Amallar */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              {hasTelegram ? (
                <span style={{ fontSize: 11.5, color: '#7c3aed', display: 'flex', alignItems: 'center', gap: 5 }}>
                  🤖 Javob Telegram ga ham yuboriladi
                </span>
              ) : <span />}
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={onClose}
                  style={{ padding: '8px 16px', borderRadius: 10, border: '1px solid #e2e8f0', background: '#fff', fontSize: 13, cursor: 'pointer', color: '#64748b' }}>
                  Yopish
                </button>
                <button
                  onClick={() => reply.mutate({ javobMatni: javob, holat })}
                  disabled={!javob.trim() || reply.isPending}
                  style={{
                    padding: '8px 18px', borderRadius: 10, border: 'none',
                    background: !javob.trim() || reply.isPending ? '#94a3b8' : '#1e3a5f',
                    color: '#fff', fontSize: 13, fontWeight: 700, cursor: !javob.trim() ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', gap: 6,
                  }}>
                  <Send size={13} />
                  {reply.isPending ? 'Yuborilmoqda...' : 'Javob yuborish'}
                </button>
              </div>
            </div>

            {reply.isError && (
              <p style={{ fontSize: 12, color: '#dc2626', marginTop: 8 }}>
                Xato yuz berdi. Qayta urinib ko'ring.
              </p>
            )}
          </div>
        )}

        {/* ── Muvaffaqiyat xabari ── */}
        {sent && (
          <div style={{
            background: '#f0fdf4', border: '1px solid #86efac', borderRadius: 12,
            padding: '14px', textAlign: 'center', color: '#16a34a', fontWeight: 600, fontSize: 13,
          }}>
            ✅ Javob muvaffaqiyatli yuborildi!
            {hasTelegram && <div style={{ fontSize: 12, fontWeight: 400, marginTop: 4 }}>🤖 Telegram orqali ham yetkazildi</div>}
          </div>
        )}

        {/* ── Yopish (ko'rish uchun) ── */}
        {!canEdit && !sent && (
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button onClick={onClose}
              style={{ padding: '8px 20px', borderRadius: 10, border: '1px solid #e2e8f0', background: '#fff', fontSize: 13, cursor: 'pointer' }}>
              Yopish
            </button>
          </div>
        )}
      </div>
    </Modal>
  )
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function MurojaatPage() {
  const { theme } = useThemeStore()
  const dark = theme === 'dark' || theme === 'night'
  const { canEdit } = usePermission()

  const [page, setPage]               = useState(1)
  const [holatFilter, setHolatFilter] = useState('')
  const [katFilter, setKatFilter]     = useState('')
  const [tashkilotFilter, setTashkilotFilter] = useState('')
  const [overdueFilter, setOverdueFilter] = useState(false)
  const [search, setSearch]           = useState('')
  const [selected, setSelected]       = useState<Murojaat | null>(null)
  const [creating, setCreating]       = useState(false)
  const [exporting, setExporting]     = useState(false)

  const handleExcelExport = async () => {
    setExporting(true)
    try {
      const res = await api.get('/murojaatlar/export/excel', {
        params: {
          holat:      holatFilter      || undefined,
          kategoriya: katFilter        || undefined,
          tashkilot:  tashkilotFilter  || undefined,
          overdue:    overdueFilter    || undefined,
          search:     search           || undefined,
        },
        responseType: 'blob',
      })
      const url = URL.createObjectURL(new Blob([res.data]))
      const a   = document.createElement('a')
      a.href     = url
      a.download = `murojaatlar_${new Date().toISOString().slice(0,10)}.xlsx`
      a.click()
      URL.revokeObjectURL(url)
    } finally {
      setExporting(false)
    }
  }

  const card = dark
    ? 'bg-slate-800/85 border-slate-600/40 text-slate-100'
    : 'bg-white/85 border-white/70 text-slate-800'

  // ── Telegram bot holati ───────────────────────────────────────────────────
  const { data: botStatus } = useQuery<{ isActive: boolean }>({
    queryKey: ['telegram-status'],
    queryFn: () => api.get('/telegram/status').then(r => r.data),
    refetchInterval: 30_000,
    retry: false,
  })
  const botActive = botStatus?.isActive ?? false

  // ── Data ──────────────────────────────────────────────────────────────────
  const { data: stats, isLoading: statsLoading } = useQuery<MurojaatStats>({
    queryKey: ['murojaatlar', 'stats'],
    queryFn:  () => api.get('/murojaatlar/stats').then(r => r.data),
    refetchInterval: 15_000,
  })

  const { data, isLoading, refetch } = useQuery<PagedResult<Murojaat>>({
    queryKey: ['murojaatlar', page, holatFilter, katFilter, tashkilotFilter, overdueFilter, search],
    queryFn: () => api.get('/murojaatlar', {
      params: { page, pageSize: 15, holat: holatFilter || undefined,
                kategoriya: katFilter || undefined, tashkilot: tashkilotFilter || undefined,
                overdue: overdueFilter || undefined,
                search: search || undefined }
    }).then(r => r.data),
    refetchInterval: 15_000,
  })

  return (
    <div className="p-4 flex flex-col gap-4 min-h-full"
      style={{ fontFamily: 'system-ui, sans-serif' }}>

      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div className={`backdrop-blur-md border rounded-2xl px-5 py-4 shadow-sm flex items-center gap-4 ${card}`}>
        <div className="w-10 h-10 rounded-xl flex items-center justify-center"
          style={{ background: '#1e3a5f18' }}>
          <MessageSquare size={20} style={{ color: '#1e3a5f' }} />
        </div>
        <div>
          <h1 className="text-xl font-bold">24/7 Murojaat markazi</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Fuqarolar murojaatlarini qabul qilish va ko'rib chiqish
            {' '}
            <span style={{ color: botActive ? '#16a34a' : '#d97706' }}>
              {botActive ? '• Telegram bot faol ✅' : '• Telegram bot ulanmagan'}
            </span>
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <button onClick={() => refetch()}
            className="p-2 rounded-xl hover:bg-slate-100 transition-colors">
            <RefreshCw size={16} className="text-slate-500" />
          </button>
          <button
            onClick={handleExcelExport}
            disabled={exporting}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border hover:bg-slate-50 transition-colors text-slate-600 disabled:opacity-50"
            style={{ borderColor: 'rgba(0,0,0,0.12)' }}
            title="Excel eksport">
            <FileDown size={14} /> {exporting ? 'Yuklanmoqda...' : 'Excel'}
          </button>
          {canEdit && (
            <button onClick={() => setCreating(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white"
              style={{ background: '#1e3a5f' }}>
              <Plus size={15} /> Murojaat qo'shish
            </button>
          )}
        </div>
      </div>

      {/* ── Stats Row ─────────────────────────────────────────────────────── */}
      {statsLoading ? (
        <div className="h-24 rounded-2xl bg-white/50 animate-pulse" />
      ) : (
        <div className="flex gap-3">
          <StatCard label="Jami" value={stats?.total ?? 0}
            color="#1e3a5f" icon={<MessageSquare size={16} />}
            onClick={() => setHolatFilter('')} active={!holatFilter} />
          <StatCard label="Kutilmoqda" value={stats?.kutilmoqda ?? 0}
            color="#d97706" icon={<Clock size={16} />}
            onClick={() => setHolatFilter('Kutilmoqda')} active={holatFilter === 'Kutilmoqda'} />
          <StatCard label="Ko'rib chiqilmoqda" value={stats?.koribChiqilmoqda ?? 0}
            color="#2563eb" icon={<Eye size={16} />}
            onClick={() => setHolatFilter("Ko'rib chiqilmoqda")} active={holatFilter === "Ko'rib chiqilmoqda"} />
          <StatCard label="Hal qilindi" value={stats?.halQilindi ?? 0}
            color="#16a34a" icon={<CheckCircle2 size={16} />}
            onClick={() => setHolatFilter('Hal qilindi')} active={holatFilter === 'Hal qilindi'} />
          <StatCard label="Rad etildi" value={stats?.radEtildi ?? 0}
            color="#dc2626" icon={<XCircle size={16} />}
            onClick={() => setHolatFilter('Rad etildi')} active={holatFilter === 'Rad etildi'} />
          <StatCard label="Muddati o'tgan" value={stats?.muddatiOtgan ?? 0}
            color="#b91c1c" icon={<AlertCircle size={16} />}
            onClick={() => { setOverdueFilter(!overdueFilter); setPage(1) }} active={overdueFilter} />
        </div>
      )}

      <div className="flex gap-4 flex-1 min-h-0">
        {/* ── Left: List ────────────────────────────────────────────────── */}
        <div className="flex-1 min-w-0 flex flex-col gap-3">
          {/* Filters */}
          <div className={`backdrop-blur-md border rounded-2xl px-4 py-3 shadow-sm flex items-center gap-3 ${card}`}>
            <Search size={15} className="text-slate-400 flex-shrink-0" />
            <input value={search} onChange={e => { setSearch(e.target.value); setPage(1) }}
              placeholder="Ism yoki matn bo'yicha qidirish..."
              className="flex-1 text-sm focus:outline-none bg-transparent" />
            <Filter size={14} className="text-slate-400" />
            <select value={katFilter} onChange={e => { setKatFilter(e.target.value); setPage(1) }}
              className="text-xs border rounded-lg px-2 py-1 focus:outline-none bg-transparent"
              style={{ borderColor: 'rgba(0,0,0,0.12)' }}>
              <option value="">Barcha kategoriya</option>
              {KATEGORIYALAR.map(k => <option key={k}>{k}</option>)}
            </select>
          </div>

          {/* List */}
          <div className={`backdrop-blur-md border rounded-2xl shadow-sm overflow-hidden flex-1 ${card}`}>
            {isLoading ? (
              <div className="flex items-center justify-center h-40 text-sm text-slate-400">
                Yuklanmoqda...
              </div>
            ) : !data?.items.length ? (
              <div className="flex flex-col items-center justify-center h-40 gap-3">
                <AlertCircle size={32} className="text-slate-300" />
                <p className="text-sm text-slate-400">
                  {holatFilter || search || katFilter ? 'Natija topilmadi' : 'Hozircha murojaatlar yo\'q'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-black/5">
                {data.items.map(m => (
                  <MurojaatRow key={m.id} m={m} onSelect={setSelected} />
                ))}
              </div>
            )}
          </div>

          {data && data.totalPages > 1 && (
            <Pagination
              page={page}
              totalPages={data.totalPages}
              onChange={setPage}
            />
          )}
        </div>

        {/* ── Right: Tashkilot stats ────────────────────────────────────── */}
        <div className="w-56 flex-shrink-0 flex flex-col gap-3">
          <div className={`backdrop-blur-md border rounded-2xl p-4 shadow-sm ${card}`}>
            <div className="flex items-center gap-2 mb-3">
              <BarChart3 size={14} className="text-slate-500" />
              <span className="text-xs font-semibold text-slate-600">Tashkilot bo'yicha</span>
            </div>
            {stats && Object.entries(stats.byTashkilot).length > 0 ? (
              <div className="flex flex-col gap-2">
                {Object.entries(stats.byTashkilot)
                  .sort((a, b) => b[1] - a[1])
                  .map(([org, count]) => (
                    <button key={org}
                      onClick={() => setTashkilotFilter(tashkilotFilter === org ? '' : org)}
                      className="flex items-center gap-2 text-xs hover:opacity-80 transition-opacity">
                      <div className="flex-1 bg-slate-100 rounded-full h-5 overflow-hidden">
                        <div className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.round(count / (stats.total || 1) * 100)}%`,
                            background: tashkilotFilter === org ? '#1e3a5f' : '#93c5fd'
                          }} />
                      </div>
                      <span className="text-slate-600 w-16 truncate text-right" title={org}>{org}</span>
                      <span className="font-bold text-slate-800 w-6 text-right">{count}</span>
                    </button>
                  ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 text-center py-4">Ma'lumot yo'q</p>
            )}
          </div>

          {/* Telegram bot info */}
          <div className={`backdrop-blur-md border rounded-2xl p-4 shadow-sm ${card}`}>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-lg">🤖</span>
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Telegram Bot</span>
            </div>
            {botActive ? (
              <>
                <p className="text-xs text-slate-500 leading-relaxed mb-3">
                  Fuqarolar Telegram orqali murojaat yuborishlari mumkin. Bot polling rejimida ishlayapti.
                </p>
                <div className="px-3 py-2 rounded-xl text-xs font-semibold text-center flex items-center justify-center gap-2"
                  style={{ background: '#dcfce7', color: '#16a34a' }}>
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#16a34a', display: 'inline-block', boxShadow: '0 0 0 3px rgba(22,163,74,0.2)', animation: 'pulse 2s infinite' }} />
                  Bot faol — ishlayapti ✅
                </div>
              </>
            ) : (
              <>
                <p className="text-xs text-slate-500 leading-relaxed mb-3">
                  Bot integratsiyasi sozlangach, fuqarolar Telegram orqali murojaat yuborishi mumkin bo'ladi.
                </p>
                <div className="px-3 py-2 rounded-xl text-xs font-medium text-center"
                  style={{ background: '#fef3c7', color: '#d97706' }}>
                  ⏳ Bot ulanmagan
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ── Modals ─────────────────────────────────────────────────────────── */}
      {creating  && <CreateModal onClose={() => setCreating(false)} />}
      {selected  && <DetailModal m={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}
