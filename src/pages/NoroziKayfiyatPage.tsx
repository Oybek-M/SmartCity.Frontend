import { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'
import { usePermission } from '../hooks/usePermission'
import { HeartHandshake, Plus, Search, ArrowUpDown, X, Image as ImageIcon, Trash2 } from 'lucide-react'

interface MfyItem { id: number; name: string; district: string; isActive: boolean }
interface FuqaroYordamItem {
  id: number
  ismFamiliya: string
  mfyId: number
  mfyNomi: string
  mfyTuman: string
  kocha: string
  telRaqam: string | null
  tavsif: string
  createdDate: string
  rasmlar: string[]
}
interface PagedResult<T> { items: T[]; totalCount: number; page: number; pageSize: number; totalPages: number }

const emptyForm = { ismFamiliya: '', mfyId: '', kocha: '', telRaqam: '', tavsif: '' }

export default function NoroziKayfiyatPage() {
  const qc = useQueryClient()
  const { canCreate, canDelete } = usePermission()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [tuman, setTuman] = useState('')
  const [mfyFilter, setMfyFilter] = useState('')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [modal, setModal] = useState<'create' | 'view' | 'delete' | null>(null)
  const [selected, setSelected] = useState<FuqaroYordamItem | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [files, setFiles] = useState<File[]>([])
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const { data: mfylar = [] } = useQuery({
    queryKey: ['mfylar'],
    queryFn: () => api.get<MfyItem[]>('/murojaatlar/mfylar').then(r => r.data),
  })

  const { data, isLoading } = useQuery({
    queryKey: ['norozi-kayfiyat', page, search, tuman, mfyFilter, sortDir],
    queryFn: () => api.get<PagedResult<FuqaroYordamItem>>('/norozi-kayfiyat', {
      params: {
        page, pageSize: 20,
        search: search || undefined,
        tuman: tuman || undefined,
        mfy: mfyFilter || undefined,
        sort: 'ismFamiliya', dir: sortDir,
      }
    }).then(r => r.data),
  })

  // Tuman ro'yxati mfylar'dan chiqariladi; MFY ro'yxati tanlangan tumanga qarab filtrlanadi
  const tumanlar = [...new Set(mfylar.map(m => m.district))].sort()
  const mfyOptionsForFilter = tuman ? mfylar.filter(m => m.district === tuman) : mfylar

  const invalidate = () => qc.invalidateQueries({ queryKey: ['norozi-kayfiyat'] })

  const createMut = useMutation({
    mutationFn: () => {
      const fd = new FormData()
      fd.append('ismFamiliya', form.ismFamiliya)
      fd.append('mfyId', form.mfyId)
      fd.append('kocha', form.kocha)
      fd.append('telRaqam', form.telRaqam)
      fd.append('tavsif', form.tavsif)
      files.forEach(f => fd.append('rasmlar', f))
      return api.post('/norozi-kayfiyat', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
    },
    onSuccess: () => {
      invalidate(); setModal(null); setForm(emptyForm); setFiles([]); setError(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
    },
    onError: (e: unknown) => {
      const err = e as { response?: { data?: { message?: string } } }
      setError(err?.response?.data?.message ?? 'Saqlashda xatolik yuz berdi')
    },
  })

  const deleteMut = useMutation({
    mutationFn: () => api.delete(`/norozi-kayfiyat/${selected!.id}`),
    onSuccess: () => { invalidate(); setModal(null); setError(null) },
    onError: () => setError("O'chirishda xatolik yuz berdi"),
  })

  function onFilesChange(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? [])
    if (files.length + picked.length > 5) {
      setError("Ko'pi bilan 5 ta rasm yuklash mumkin")
      return
    }
    setFiles(prev => [...prev, ...picked])
  }

  function removeFile(idx: number) {
    setFiles(prev => prev.filter((_, i) => i !== idx))
  }

  const isBusy = createMut.isPending
  const canSubmit = form.ismFamiliya && form.mfyId && form.kocha && form.tavsif

  return (
    <div className="p-6">
      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-6 py-4 mb-4 flex items-center justify-between shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Norozi kayfiyat — Yordam jurnali</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">{data?.totalCount ?? 0} ta yozuv</p>
        </div>
        {canCreate && (
          <button onClick={() => { setForm(emptyForm); setFiles([]); setModal('create') }} className="flex items-center gap-2 px-4 py-2 text-white rounded-lg text-sm font-medium transition-colors hover:opacity-90" style={{ background: 'linear-gradient(135deg, #1e3a5f, #2d6a9f)', boxShadow: '0 2px 8px rgba(30,58,95,0.25)' }}>
            <Plus size={16} /> Qo'shish
          </button>
        )}
      </div>

      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-4 py-3 mb-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <input
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1) }}
              placeholder="Ism-familiya, tel-raqam, ko'cha bo'yicha qidirish..."
              className="w-full bg-slate-50/80 dark:bg-slate-700/80 border border-gray-200 dark:border-slate-600 rounded-lg pl-9 pr-8 py-2 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-blue-400"
            />
          </div>
          <select
            value={tuman}
            onChange={e => { setTuman(e.target.value); setMfyFilter(''); setPage(1) }}
            className="bg-slate-50/80 dark:bg-slate-700/80 border border-gray-200 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-400"
          >
            <option value="">Barcha tumanlar</option>
            {tumanlar.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <select
            value={mfyFilter}
            onChange={e => { setMfyFilter(e.target.value); setPage(1) }}
            className="bg-slate-50/80 dark:bg-slate-700/80 border border-gray-200 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-400"
          >
            <option value="">Barcha MFY</option>
            {mfyOptionsForFilter.map(m => <option key={m.id} value={m.name}>{m.name}</option>)}
          </select>
          <button
            onClick={() => setSortDir(d => d === 'asc' ? 'desc' : 'asc')}
            className="flex items-center gap-1.5 px-3 py-2 text-sm bg-slate-50/80 dark:bg-slate-700/80 border border-gray-200 dark:border-slate-600 rounded-lg text-slate-700 dark:text-slate-200"
          >
            <ArrowUpDown size={14} /> Ism {sortDir === 'asc' ? 'A→Z' : 'Z→A'}
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 px-4 py-3 bg-red-50/80 dark:bg-red-900/20 border border-red-200/80 dark:border-red-800/60 rounded-xl text-red-700 dark:text-red-400 text-sm flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-500 hover:text-red-700 ml-4">✕</button>
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="bg-white/85 dark:bg-slate-700/85 rounded-2xl h-40 animate-pulse border border-white/70 dark:border-slate-600/50" />)}
        </div>
      ) : (data?.items.length ?? 0) === 0 ? (
        <div className="text-center py-20 text-slate-400 dark:text-slate-500">Hali yozuv yo'q</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {data!.items.map(item => (
            <div key={item.id} onClick={() => { setSelected(item); setModal('view') }} className="cursor-pointer bg-white/85 dark:bg-slate-800/85 backdrop-blur-md rounded-2xl border border-white/70 dark:border-slate-600/50 shadow-sm hover:-translate-y-0.5 transition-all p-5">
              <div className="flex items-start gap-3 mb-2">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: '#fee2e2' }}>
                  <HeartHandshake size={18} color="#dc2626" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-800 dark:text-slate-100 truncate">{item.ismFamiliya}</p>
                  <p className="text-xs text-blue-600 dark:text-blue-400 truncate">{item.mfyNomi} ({item.mfyTuman})</p>
                </div>
                {item.rasmlar.length > 0 && (
                  <span className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 flex-shrink-0">
                    <ImageIcon size={12} /> {item.rasmlar.length}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">📍 {item.kocha}</p>
              <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2">{item.tavsif}</p>
            </div>
          ))}
        </div>
      )}

      <Pagination page={page} totalPages={data?.totalPages ?? 1} onChange={setPage} />

      {modal === 'create' && (
        <Modal title="Yangi yordam yozuvi" onClose={() => setModal(null)}>
          <div className="space-y-3">
            <Field label="Ism-familiya *" value={form.ismFamiliya} onChange={v => setForm(p => ({ ...p, ismFamiliya: v }))} placeholder="F.I.O." />
            <div>
              <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">MFY *</label>
              <select value={form.mfyId} onChange={e => setForm(p => ({ ...p, mfyId: e.target.value }))} className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-400">
                <option value="">— Tanlang —</option>
                {mfylar.map(m => <option key={m.id} value={m.id}>{m.name} ({m.district})</option>)}
              </select>
            </div>
            <Field label="Ko'cha *" value={form.kocha} onChange={v => setForm(p => ({ ...p, kocha: v }))} placeholder="Ko'cha nomi, uy raqami" />
            <Field label="Telefon raqam" value={form.telRaqam} onChange={v => setForm(p => ({ ...p, telRaqam: v }))} placeholder="+998 XX XXX XX XX" />
            <div>
              <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Tavsif *</label>
              <textarea value={form.tavsif} onChange={e => setForm(p => ({ ...p, tavsif: e.target.value }))} rows={3}
                className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-400" />
            </div>
            <div>
              <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Rasmlar (ko'pi bilan 5 ta)</label>
              <input ref={fileInputRef} type="file" accept="image/jpeg,image/png" multiple onChange={onFilesChange}
                className="w-full text-sm text-slate-600 dark:text-slate-300" />
              {files.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {files.map((f, i) => (
                    <div key={i} className="flex items-center gap-1 px-2 py-1 bg-slate-100 dark:bg-slate-700 rounded-lg text-xs text-slate-600 dark:text-slate-300">
                      {f.name}
                      <button onClick={() => removeFile(i)} className="text-red-500 hover:text-red-700"><X size={12} /></button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={() => setModal(null)} className="flex-1 py-2 text-sm bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-slate-600 dark:text-slate-300 transition-colors">Bekor</button>
              <button onClick={() => createMut.mutate()} disabled={!canSubmit || isBusy}
                className="flex-1 py-2 text-sm text-white disabled:opacity-50 rounded-lg transition-colors hover:opacity-90"
                style={{ background: 'linear-gradient(135deg, #1e3a5f, #2d6a9f)', boxShadow: '0 2px 8px rgba(30,58,95,0.25)' }}>
                {isBusy ? 'Saqlanmoqda...' : 'Saqlash'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {modal === 'view' && selected && (
        <Modal title={selected.ismFamiliya} onClose={() => setModal(null)}>
          <div className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
            <p><span className="text-slate-400 dark:text-slate-500">MFY:</span> {selected.mfyNomi} ({selected.mfyTuman})</p>
            <p><span className="text-slate-400 dark:text-slate-500">Ko'cha:</span> {selected.kocha}</p>
            {selected.telRaqam && <p><span className="text-slate-400 dark:text-slate-500">Telefon:</span> {selected.telRaqam}</p>}
            <p><span className="text-slate-400 dark:text-slate-500">Tavsif:</span> {selected.tavsif}</p>
            {selected.rasmlar.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {selected.rasmlar.map((src, i) => (
                  <img
                    key={i}
                    src={src}
                    alt={`Rasm ${i + 1}`}
                    onError={e => { e.currentTarget.style.display = 'none' }}
                    className="w-24 h-24 object-cover rounded-lg border border-slate-200 dark:border-slate-600"
                  />
                ))}
              </div>
            )}
            {canDelete && (
              <button onClick={() => { setModal('delete') }} className="flex items-center gap-1.5 mt-3 px-3 py-1.5 text-xs bg-red-50 dark:bg-red-900/20 hover:bg-red-100 rounded-lg text-red-600 dark:text-red-400 transition-colors">
                <Trash2 size={12} /> O'chirish
              </button>
            )}
          </div>
        </Modal>
      )}

      {modal === 'delete' && selected && (
        <Modal title="O'chirishni tasdiqlang" onClose={() => setModal(null)} size="sm">
          <p className="text-slate-600 dark:text-slate-300 text-sm mb-5">
            <span className="font-semibold text-slate-800 dark:text-slate-100">{selected.ismFamiliya}</span> yozuvini o'chirasizmi?
          </p>
          <div className="flex gap-3">
            <button onClick={() => setModal(null)} className="flex-1 py-2 text-sm bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-slate-600 dark:text-slate-300 transition-colors">Bekor</button>
            <button onClick={() => deleteMut.mutate()} disabled={deleteMut.isPending}
              className="flex-1 py-2 text-sm bg-red-600 hover:bg-red-700 disabled:opacity-50 rounded-lg text-white transition-colors">
              {deleteMut.isPending ? '...' : "O'chirish"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div>
      <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">{label}</label>
      <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        className="w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-blue-400" />
    </div>
  )
}
