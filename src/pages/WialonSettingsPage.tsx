// frontend/src/pages/WialonSettingsPage.tsx
import { useState, useEffect } from 'react'
import {
  Wifi, WifiOff, Key, Save, RefreshCw, ChevronDown, ChevronUp,
  Monitor, Terminal, Copy, CheckCircle2, AlertTriangle, Clock,
} from 'lucide-react'
import { useThemeStore } from '../store/theme'
import { api } from '../lib/api'

interface WialonStatus {
  isConnected: boolean
  eidMasked: string
  expiresAt: string | null
  source: string
  fileExists: boolean
}

const STEPS = [
  {
    step: 1,
    icon: Monitor,
    title: "Wialon saytini oching",
    desc: "Brauzerda yangi tab oching va quyidagi manzilga o'ting:",
    code: "https://2.wialon.uz",
    note: "Agar hali login bo'lmagan bo'lsangiz, tizimga kiring.",
  },
  {
    step: 2,
    icon: Terminal,
    title: "Developer Tools oching",
    desc: "Wialon sahifasida klaviaturada bosing:",
    code: "F12  yoki  Ctrl + Shift + I",
    note: "Yuqorida 'Console' tabini tanlang.",
  },
  {
    step: 3,
    icon: Key,
    title: "EID ni oling",
    desc: "Console oynasiga quyidagi buyruqni yozing va Enter bosing:",
    code: "wialon.core.Session.getInstance().getId()",
    note: "Natijada uzun satr ko'rinadi — bu sizning EID ingiz.",
  },
  {
    step: 4,
    icon: Copy,
    title: "EID ni nusxalang",
    desc: "Console natijasida ko'rsatilgan qatorni to'liq nusxalang (qo'shtirnoqsiz).",
    code: null,
    note: "Misol: 4d34d86c7dbd809ff60a0412196d1fcf",
  },
  {
    step: 5,
    icon: Save,
    title: "Pastdagi formaga joylashtiring",
    desc: "Nusxalangan EID ni quyidagi input maydonga yapishtiring va 'Saqlash' tugmasini bosing.",
    code: null,
    note: "EID taxminan 8 soat ishlaydi. Muddati tugaganda qayta yangilash kerak.",
  },
]

export default function WialonSettingsPage() {
  const { theme } = useThemeStore()
  const dark = theme === 'dark' || theme === 'night'

  const [status, setStatus]       = useState<WialonStatus | null>(null)
  const [loading, setLoading]     = useState(true)
  const [newEid, setNewEid]       = useState('')
  const [saving, setSaving]       = useState(false)
  const [saveMsg, setSaveMsg]     = useState<{ ok: boolean; text: string } | null>(null)
  const [guideOpen, setGuideOpen] = useState(false)
  const [copied, setCopied]       = useState<number | null>(null)

  const card    = dark ? 'bg-slate-800/80 border-slate-600/40' : 'bg-white/90 border-white/60'
  const txt     = dark ? 'text-slate-100' : 'text-slate-800'
  const sub     = dark ? 'text-slate-400' : 'text-slate-500'
  const divider = dark ? 'border-slate-700/60' : 'border-slate-200/70'
  const input   = dark
    ? 'bg-slate-700/60 border-slate-600 text-slate-100 placeholder-slate-500 focus:border-blue-500'
    : 'bg-white border-slate-300 text-slate-800 placeholder-slate-400 focus:border-blue-500'

  async function loadStatus() {
    setLoading(true)
    try {
      const res = await api.get<WialonStatus>('/admin/wialon/status')
      setStatus(res.data)
    } catch {
      setStatus(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadStatus() }, [])

  async function saveEid() {
    if (!newEid.trim()) return
    setSaving(true)
    setSaveMsg(null)
    try {
      await api.put('/admin/wialon/eid', { eid: newEid.trim() })
      setSaveMsg({ ok: true, text: "EID muvaffaqiyatli saqlandi! Backend keyingi so'rovda ishlatadi." })
      setNewEid('')
      await loadStatus()
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Saqlashda xato yuz berdi'
      setSaveMsg({ ok: false, text: msg })
    } finally {
      setSaving(false)
    }
  }

  function copyCode(code: string, idx: number) {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(idx)
      setTimeout(() => setCopied(null), 2000)
    })
  }

  return (
    <div className={`flex flex-col gap-4 p-6 max-w-2xl mx-auto ${dark ? 'text-slate-100' : 'text-slate-800'}`}>

      {/* ── Sarlavha ── */}
      <div>
        <h1 className={`text-lg font-bold flex items-center gap-2 ${txt}`}>
          <Wifi size={20} className="text-blue-500" /> Wialon GPS Ulanish
        </h1>
        <p className={`text-sm mt-1 ${sub}`}>
          Wialon EID ni boshqarish — mashinalar real-time kuzatuvi uchun
        </p>
      </div>

      {/* ── Joriy holat kartasi ── */}
      <div className={`backdrop-blur-md border rounded-2xl p-5 shadow-sm ${card}`}>
        <div className={`text-xs font-semibold mb-3 uppercase tracking-wide ${sub}`}>Joriy holat</div>

        {loading ? (
          <div className={`flex items-center gap-2 text-sm ${sub}`}>
            <RefreshCw size={14} className="animate-spin" /> Yuklanmoqda...
          </div>
        ) : status ? (
          <div className="flex flex-col gap-3">
            {/* Status badge */}
            <div className="flex items-center gap-3">
              {status.isConnected
                ? <div className="flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-semibold"
                    style={{ background: 'rgba(34,197,94,0.15)', color: '#16a34a' }}>
                    <Wifi size={14} /> Ulangan
                  </div>
                : <div className="flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-semibold"
                    style={{ background: 'rgba(239,68,68,0.12)', color: '#dc2626' }}>
                    <WifiOff size={14} /> Ulanmagan
                  </div>
              }
              <button onClick={loadStatus}
                className={`p-1.5 rounded-lg transition-all ${dark ? 'hover:bg-white/10' : 'hover:bg-slate-100'}`}>
                <RefreshCw size={13} className={sub} />
              </button>
            </div>

            {/* Details */}
            <div className={`grid grid-cols-2 gap-2 text-xs ${sub}`}>
              {[
                ['EID (yashirilgan)', status.eidMasked || "—"],
                ['Manba', status.source === 'file' ? 'Admin panel (fayl)'
                        : status.source === 'config' ? 'Config (appsettings)'
                        : status.source === 'admin-panel' ? 'Admin panel'
                        : status.source === 'none' ? "Yo'q" : status.source],
                ['Muddat tugaydi', status.expiresAt
                  ? new Date(status.expiresAt).toLocaleString('uz-UZ')
                  : "—"],
                ['Fayl holati', status.fileExists ? '✅ Fayl mavjud' : '—'],
              ].map(([l, v]) => (
                <div key={l} className={`p-2.5 rounded-xl border ${dark ? 'bg-slate-700/40 border-slate-600/40' : 'bg-slate-50 border-slate-200'}`}>
                  <div className={`text-xs ${sub} mb-0.5`}>{l}</div>
                  <div className={`text-sm font-semibold truncate ${txt}`}>{v}</div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className={`flex items-center gap-2 text-sm ${sub}`}>
            <AlertTriangle size={14} className="text-amber-500" /> Holat yuklab bo'lmadi
          </div>
        )}
      </div>

      {/* ── EID yangilash forma ── */}
      <div className={`backdrop-blur-md border rounded-2xl p-5 shadow-sm ${card}`}>
        <div className={`text-xs font-semibold mb-3 uppercase tracking-wide ${sub}`}>EID Yangilash</div>

        <div className="flex flex-col gap-3">
          <input
            value={newEid}
            onChange={e => setNewEid(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && saveEid()}
            placeholder="Yangi EID ni shu yerga joylashtiring..."
            className={`w-full text-sm rounded-xl px-4 py-3 border transition-all focus:outline-none focus:ring-2 focus:ring-blue-500/30 font-mono ${input}`}
          />

          {saveMsg && (
            <div className={`flex items-start gap-2 text-sm p-3 rounded-xl border ${
              saveMsg.ok
                ? (dark ? 'bg-green-900/20 border-green-700/40 text-green-300' : 'bg-green-50 border-green-200 text-green-700')
                : (dark ? 'bg-red-900/20 border-red-700/40 text-red-300' : 'bg-red-50 border-red-200 text-red-700')
            }`}>
              {saveMsg.ok ? <CheckCircle2 size={15} className="flex-shrink-0 mt-0.5" /> : <AlertTriangle size={15} className="flex-shrink-0 mt-0.5" />}
              {saveMsg.text}
            </div>
          )}

          <div className="flex items-center gap-2">
            <button
              onClick={saveEid}
              disabled={!newEid.trim() || saving}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ background: '#2563eb' }}
            >
              {saving ? <RefreshCw size={14} className="animate-spin" /> : <Save size={14} />}
              {saving ? 'Saqlanmoqda...' : 'Saqlash'}
            </button>
            <span className={`text-xs ${sub}`}>
              <Clock size={11} className="inline mr-1" />
              EID taxminan 8 soat ishlaydi
            </span>
          </div>
        </div>
      </div>

      {/* ── Qo'llanma accordion ── */}
      <div className={`backdrop-blur-md border rounded-2xl shadow-sm overflow-hidden ${card}`}>
        <button
          onClick={() => setGuideOpen(g => !g)}
          className={`w-full flex items-center justify-between px-5 py-4 text-sm font-semibold transition-all ${dark ? 'hover:bg-white/5' : 'hover:bg-slate-50'} ${txt}`}
        >
          <div className="flex items-center gap-2">
            <Key size={15} className="text-blue-500" />
            Wialon EID ni qanday olish kerak? (qadam-baqadam)
          </div>
          {guideOpen ? <ChevronUp size={16} className={sub} /> : <ChevronDown size={16} className={sub} />}
        </button>

        {guideOpen && (
          <div className={`border-t px-5 pb-5 pt-4 flex flex-col gap-4 ${divider}`}>
            {STEPS.map((s, idx) => (
              <div key={s.step} className="flex gap-3">
                {/* Step number */}
                <div className="flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white"
                  style={{ background: '#2563eb' }}>
                  {s.step}
                </div>

                <div className="flex-1 min-w-0">
                  <div className={`flex items-center gap-1.5 text-sm font-semibold mb-1 ${txt}`}>
                    <s.icon size={13} className="text-blue-500 flex-shrink-0" />
                    {s.title}
                  </div>
                  <p className={`text-xs mb-2 ${sub}`}>{s.desc}</p>

                  {s.code && (
                    <div className="relative group">
                      <div className={`rounded-lg px-3 py-2 text-xs font-mono pr-10 ${
                        dark ? 'bg-slate-900/60 text-blue-300 border border-slate-700/60'
                             : 'bg-slate-900 text-green-400 border border-slate-800'
                      }`}>
                        {s.code}
                      </div>
                      <button
                        onClick={() => copyCode(s.code!, idx)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded transition-all opacity-60 hover:opacity-100"
                        title="Nusxalash"
                      >
                        {copied === idx
                          ? <CheckCircle2 size={13} className="text-green-400" />
                          : <Copy size={13} className={dark ? 'text-slate-400' : 'text-slate-500'} />
                        }
                      </button>
                    </div>
                  )}

                  {s.note && (
                    <p className={`text-xs mt-1.5 italic ${sub}`}>💡 {s.note}</p>
                  )}
                </div>
              </div>
            ))}

            {/* Warning */}
            <div className={`flex items-start gap-2 text-xs p-3 rounded-xl mt-1 ${
              dark ? 'bg-amber-900/20 border border-amber-700/40 text-amber-300'
                   : 'bg-amber-50 border border-amber-200 text-amber-700'
            }`}>
              <AlertTriangle size={13} className="flex-shrink-0 mt-0.5" />
              <span>
                EID brauzer sessiyasiga bog'liq. Wialon saytidan chiqsangiz yoki brauzer tab yopilsa, EID eskiradi.
                Ilovada "Ulanmagan" ko'rinsa — yuqoridagi qadamlarni takrorlang va yangi EID kiriting.
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
