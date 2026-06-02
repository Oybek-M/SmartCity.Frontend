import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import type { PagedResult } from '../types'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'
import { usePermission } from '../hooks/usePermission'
import {
  BookOpen, Plus, Pencil, Trash2, Search, X,
  ExternalLink, BookMarked, GraduationCap, FileText,
  Video, Users, Tag, Calendar,
} from 'lucide-react'

// ── Types ──────────────────────────────────────────────────────────
interface KnowledgeResource {
  id: number
  title: string
  description: string | null
  category: string | null
  resourceType: string | null
  author: string | null
  publishedYear: number | null
  url: string | null
  tags: string | null
  isActive: boolean
  createdDate: string
  editedDate: string | null
}

// ── Constants ──────────────────────────────────────────────────────
const CATEGORIES = [
  'Texnologiya', "Qishloq xo'jaligi", "Sog'liqni saqlash",
  'Huquq', 'Iqtisodiyot', 'Ta\'lim', 'Sport', 'Boshqa',
]
const TYPES = ['Kurs', 'Kitob', 'Maqola', 'Video', 'Seminar', 'Boshqa']

const TYPE_ICON: Record<string, React.ReactNode> = {
  'Kurs':    <GraduationCap size={14} />,
  'Kitob':   <BookMarked    size={14} />,
  'Maqola':  <FileText      size={14} />,
  'Video':   <Video         size={14} />,
  'Seminar': <Users         size={14} />,
  'Boshqa':  <BookOpen      size={14} />,
}

const TYPE_COLOR: Record<string, string> = {
  'Kurs':    'bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400',
  'Kitob':   'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400',
  'Maqola':  'bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400',
  'Video':   'bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400',
  'Seminar': 'bg-purple-50 text-purple-700 dark:bg-purple-900/20 dark:text-purple-400',
  'Boshqa':  'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400',
}

const inputCls =
  'w-full bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 ' +
  'rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-100 ' +
  'placeholder-slate-400 dark:placeholder-slate-500 ' +
  'focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400/30'

const filterInputCls =
  'bg-white dark:bg-slate-700/80 border border-gray-200 dark:border-slate-600 ' +
  'rounded-lg px-3 py-1.5 text-sm text-slate-700 dark:text-slate-200 ' +
  'focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400/30'

const emptyForm = {
  title: '', description: '', category: '', resourceType: '',
  author: '', publishedYear: '', url: '', tags: '',
}

// ── Field component ────────────────────────────────────────────────
function Field({
  label, value, onChange, placeholder, type = 'text', required,
}: {
  label: string; value: string; onChange: (v: string) => void
  placeholder?: string; type?: string; required?: boolean
}) {
  return (
    <div>
      <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">{label}{required && ' *'}</label>
      <input
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        type={type}
        className={inputCls}
      />
    </div>
  )
}

function SelectField({
  label, value, onChange, options, placeholder,
}: {
  label: string; value: string; onChange: (v: string) => void
  options: string[]; placeholder?: string
}) {
  return (
    <div>
      <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">{label}</label>
      <select value={value} onChange={e => onChange(e.target.value)} className={inputCls}>
        <option value="">{placeholder ?? '— tanlang —'}</option>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  )
}

// ── Main page ──────────────────────────────────────────────────────
export default function BilimMarkaziPage() {
  const qc = useQueryClient()
  const { canCreate, canDelete } = usePermission()

  const [page, setPage]   = useState(1)
  const [search, setSearch] = useState('')
  const [catFilter, setCatFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [modal, setModal] = useState<'create' | 'edit' | 'delete' | null>(null)
  const [selected, setSelected] = useState<KnowledgeResource | null>(null)
  const [form, setForm]   = useState({ ...emptyForm })
  const [error, setError] = useState<string | null>(null)

  // ── Query ────────────────────────────────────────────────────────
  const { data, isLoading } = useQuery({
    queryKey: ['knowledge', page, search, catFilter, typeFilter],
    queryFn: () =>
      api.get<PagedResult<KnowledgeResource>>('/knowledge', {
        params: {
          page, pageSize: 12,
          search: search || undefined,
          category: catFilter || undefined,
          resourceType: typeFilter || undefined,
        },
      }).then(r => r.data),
  })

  const items      = data?.items ?? []
  const totalCount = data?.totalCount ?? 0

  // ── Filtered check ───────────────────────────────────────────────
  const hasFilter = search !== '' || catFilter !== '' || typeFilter !== ''

  // ── Mutations ────────────────────────────────────────────────────
  const invalidate = () => qc.invalidateQueries({ queryKey: ['knowledge'] })

  const closeModal = () => { setModal(null); setError(null) }

  const createMut = useMutation({
    mutationFn: () => api.post('/knowledge', {
      ...form,
      publishedYear: form.publishedYear ? Number(form.publishedYear) : null,
    }),
    onSuccess: () => { invalidate(); closeModal() },
    onError:   () => setError("Resurs qo'shishda xatolik yuz berdi"),
  })

  const editMut = useMutation({
    mutationFn: () => api.put(`/knowledge/${selected!.id}`, {
      ...form,
      publishedYear: form.publishedYear ? Number(form.publishedYear) : null,
    }),
    onSuccess: () => { invalidate(); closeModal() },
    onError:   () => setError("O'zgartirishda xatolik yuz berdi"),
  })

  const deleteMut = useMutation({
    mutationFn: () => api.delete(`/knowledge/${selected!.id}`),
    onSuccess: () => { invalidate(); closeModal() },
    onError:   () => setError("O'chirishda xatolik yuz berdi"),
  })

  // ── Handlers ─────────────────────────────────────────────────────
  function openCreate() {
    setForm({ ...emptyForm })
    setError(null)
    setModal('create')
  }
  function openEdit(item: KnowledgeResource) {
    setSelected(item)
    setForm({
      title:       item.title,
      description: item.description ?? '',
      category:    item.category    ?? '',
      resourceType: item.resourceType ?? '',
      author:      item.author      ?? '',
      publishedYear: item.publishedYear?.toString() ?? '',
      url:         item.url         ?? '',
      tags:        item.tags        ?? '',
    })
    setError(null)
    setModal('edit')
  }
  function openDelete(item: KnowledgeResource) {
    setSelected(item)
    setError(null)
    setModal('delete')
  }

  const set = (k: keyof typeof emptyForm) => (v: string) =>
    setForm(p => ({ ...p, [k]: v }))

  const isBusy = createMut.isPending || editMut.isPending

  // ── Summary stats (client-side) ──────────────────────────────────
  const byType = useMemo(() => {
    const counts: Record<string, number> = {}
    items.forEach(i => { const k = i.resourceType ?? 'Boshqa'; counts[k] = (counts[k] ?? 0) + 1 })
    return counts
  }, [items])

  return (
    <div className="p-6">
      {/* ── Header ─────────────────────────────────────────────── */}
      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-6 py-4 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            <div className="p-1.5 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <BookOpen size={18} className="text-blue-600 dark:text-blue-400" />
            </div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Bilim markazi</h1>
          </div>
          <p className="text-slate-500 dark:text-slate-400 text-sm ml-9">
            {hasFilter
              ? <><span className="text-blue-600 font-medium">{totalCount}</span> ta resurs topildi</>
              : <>{totalCount} ta ta'lim resursi</>}
          </p>
        </div>
        {canCreate && (
          <button
            onClick={openCreate}
            className="flex items-center gap-2 px-4 py-2 text-white rounded-xl text-sm font-medium transition-all hover:opacity-90 hover:shadow-lg shrink-0"
            style={{ background: 'linear-gradient(135deg, #1e3a5f, #2d6a9f)', boxShadow: '0 2px 8px rgba(30,58,95,0.25)' }}
          >
            <Plus size={16} /> Qo'shish
          </button>
        )}
      </div>

      {/* ── Filter bar ─────────────────────────────────────────── */}
      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-4 py-3 mb-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          {/* Search */}
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1) }}
              placeholder="Sarlavha, muallif, teglarda qidirish..."
              className={`${filterInputCls} pl-9 ${search ? 'pr-8' : 'pr-3'} w-full`}
            />
            {search && (
              <button onClick={() => { setSearch(''); setPage(1) }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                <X size={13} />
              </button>
            )}
          </div>
          {/* Category filter */}
          <select
            value={catFilter}
            onChange={e => { setCatFilter(e.target.value); setPage(1) }}
            className={filterInputCls}
          >
            <option value="">Barcha kategoriyalar</option>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          {/* Type filter */}
          <select
            value={typeFilter}
            onChange={e => { setTypeFilter(e.target.value); setPage(1) }}
            className={filterInputCls}
          >
            <option value="">Barcha turlar</option>
            {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          {hasFilter && (
            <button
              onClick={() => { setSearch(''); setCatFilter(''); setTypeFilter(''); setPage(1) }}
              className="flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
            >
              <X size={12} /> Tozalash
            </button>
          )}
        </div>
      </div>

      {/* ── Error banner ───────────────────────────────────────── */}
      {error && (
        <div className="mb-4 px-4 py-3 bg-red-50/80 dark:bg-red-900/20 border border-red-200/80 dark:border-red-800/60 rounded-xl text-red-700 dark:text-red-400 text-sm flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-500 hover:text-red-700 ml-4">✕</button>
        </div>
      )}

      {/* ── Stats chips ────────────────────────────────────────── */}
      {items.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          {Object.entries(byType).map(([type, count]) => (
            <span key={type}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${TYPE_COLOR[type] ?? TYPE_COLOR['Boshqa']}`}>
              {TYPE_ICON[type] ?? <BookOpen size={12} />}
              {type}: {count}
            </span>
          ))}
        </div>
      )}

      {/* ── Grid ───────────────────────────────────────────────── */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-white/85 dark:bg-slate-700/85 rounded-2xl h-44 animate-pulse border border-white/70 dark:border-slate-600/50" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="text-center py-20">
          <BookOpen size={40} className="mx-auto mb-3 text-slate-300 dark:text-slate-600" />
          <p className="text-slate-400 dark:text-slate-500">
            {hasFilter ? 'Mos resurs topilmadi' : "Hali ta'lim resursi qo'shilmagan"}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {items.map(item => (
            <ResourceCard
              key={item.id}
              item={item}
              canCreate={canCreate}
              canDelete={canDelete}
              onEdit={() => openEdit(item)}
              onDelete={() => openDelete(item)}
            />
          ))}
        </div>
      )}

      <Pagination page={page} totalPages={data?.totalPages ?? 1} onChange={setPage} />

      {/* ── Create / Edit modal ─────────────────────────────────── */}
      {(modal === 'create' || modal === 'edit') && (
        <Modal
          title={modal === 'create' ? "Yangi resurs qo'shish" : "Resursni tahrirlash"}
          onClose={closeModal}
        >
          <div className="space-y-3">
            <Field
              label="Sarlavha" required
              value={form.title} onChange={set('title')}
              placeholder="Masalan: Python dasturlash kursi"
            />
            <div className="grid grid-cols-2 gap-3">
              <SelectField label="Kategoriya" value={form.category} onChange={set('category')} options={CATEGORIES} />
              <SelectField label="Turi" value={form.resourceType} onChange={set('resourceType')} options={TYPES} />
            </div>
            <Field
              label="Muallif / Tashkilot"
              value={form.author} onChange={set('author')}
              placeholder="Masalan: Alisher Navoiy nomidagi kutubxona"
            />
            <div>
              <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">Tavsif</label>
              <textarea
                value={form.description}
                onChange={e => set('description')(e.target.value)}
                placeholder="Qisqacha ta'rif..."
                rows={3}
                className={inputCls + ' resize-none'}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field
                label="Nashr yili" type="number"
                value={form.publishedYear} onChange={set('publishedYear')}
                placeholder="2024"
              />
              <Field
                label="Teglar (vergul bilan)"
                value={form.tags} onChange={set('tags')}
                placeholder="python, dasturlash"
              />
            </div>
            <Field
              label="Havola (URL)"
              value={form.url} onChange={set('url')}
              placeholder="https://..."
            />
            {error && <p className="text-xs text-red-500">{error}</p>}
            <div className="flex gap-3 pt-2">
              <button onClick={closeModal}
                className="flex-1 py-2 text-sm bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-slate-600 dark:text-slate-300 transition-colors">
                Bekor
              </button>
              <button
                onClick={() => modal === 'create' ? createMut.mutate() : editMut.mutate()}
                disabled={!form.title.trim() || isBusy}
                className="flex-1 py-2 text-sm text-white disabled:opacity-50 rounded-lg transition-all hover:opacity-90"
                style={{ background: 'linear-gradient(135deg, #1e3a5f, #2d6a9f)', boxShadow: '0 2px 8px rgba(30,58,95,0.25)' }}
              >
                {isBusy ? 'Saqlanmoqda...' : 'Saqlash'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ── Delete modal ────────────────────────────────────────── */}
      {modal === 'delete' && selected && (
        <Modal title="O'chirishni tasdiqlang" onClose={closeModal} size="sm">
          <div className="mb-5">
            <div className="flex items-start gap-3 p-3 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-100 dark:border-red-800/50">
              <Trash2 size={18} className="text-red-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                  "{selected.title}"
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Bu resurs o'chiriladi va tiklash imkoni bo'lmaydi.
                </p>
              </div>
            </div>
          </div>
          {error && <p className="text-xs text-red-500 mb-3">{error}</p>}
          <div className="flex gap-3">
            <button onClick={closeModal}
              className="flex-1 py-2 text-sm bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-slate-600 dark:text-slate-300 transition-colors">
              Bekor
            </button>
            <button
              onClick={() => deleteMut.mutate()}
              disabled={deleteMut.isPending}
              className="flex-1 py-2 text-sm bg-red-600 hover:bg-red-700 disabled:opacity-50 rounded-lg text-white transition-colors">
              {deleteMut.isPending ? '...' : "O'chirish"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

// ── Resource card component ────────────────────────────────────────
function ResourceCard({
  item, canCreate, canDelete, onEdit, onDelete,
}: {
  item: KnowledgeResource
  canCreate: boolean
  canDelete: boolean
  onEdit: () => void
  onDelete: () => void
}) {
  const tagList = item.tags
    ? item.tags.split(',').map(t => t.trim()).filter(Boolean)
    : []

  const typeColor = TYPE_COLOR[item.resourceType ?? ''] ?? TYPE_COLOR['Boshqa']
  const typeIcon  = TYPE_ICON[item.resourceType  ?? ''] ?? <BookOpen size={12} />

  return (
    <div className="bg-white/85 dark:bg-slate-800/85 backdrop-blur-md rounded-2xl border border-white/70 dark:border-slate-600/50 shadow-[0_4px_24px_rgba(30,58,95,0.08)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.3)] hover:shadow-[0_8px_32px_rgba(30,58,95,0.12)] hover:-translate-y-0.5 transition-all duration-200 flex flex-col">
      {/* Card body */}
      <div className="p-5 flex-1">
        {/* Type badge */}
        {item.resourceType && (
          <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium mb-3 ${typeColor}`}>
            {typeIcon} {item.resourceType}
          </span>
        )}

        {/* Title */}
        <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-1 line-clamp-2 leading-snug">
          {item.title}
        </h3>

        {/* Category + Year */}
        <div className="flex items-center gap-3 text-xs text-slate-400 dark:text-slate-500 mb-2">
          {item.category && (
            <span className="flex items-center gap-1">
              <BookMarked size={11} /> {item.category}
            </span>
          )}
          {item.publishedYear && (
            <span className="flex items-center gap-1">
              <Calendar size={11} /> {item.publishedYear}
            </span>
          )}
        </div>

        {/* Author */}
        {item.author && (
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-2 truncate">
            ✍️ {item.author}
          </p>
        )}

        {/* Description */}
        {item.description && (
          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mb-3">
            {item.description}
          </p>
        )}

        {/* Tags */}
        {tagList.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-auto">
            {tagList.slice(0, 4).map(tag => (
              <span key={tag}
                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400">
                <Tag size={9} /> {tag}
              </span>
            ))}
            {tagList.length > 4 && (
              <span className="text-[10px] text-slate-400 px-1">+{tagList.length - 4}</span>
            )}
          </div>
        )}
      </div>

      {/* Card footer */}
      <div className="px-5 pb-4 pt-3 flex items-center gap-2 border-t border-white/60 dark:border-slate-700/60">
        {item.url && (
          <a href={item.url} target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-1 px-3 py-1.5 text-xs bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded-lg text-blue-600 dark:text-blue-400 transition-colors font-medium">
            <ExternalLink size={11} /> Ochish
          </a>
        )}
        <div className="flex-1" />
        {canCreate && (
          <button onClick={onEdit}
            className="flex items-center gap-1 px-3 py-1.5 text-xs bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-slate-600 dark:text-slate-300 transition-colors">
            <Pencil size={11} /> Tahrirlash
          </button>
        )}
        {canDelete && (
          <button onClick={onDelete}
            className="flex items-center gap-1 px-2 py-1.5 text-xs bg-red-50 dark:bg-red-900/20 hover:bg-red-100 rounded-lg text-red-500 dark:text-red-400 transition-colors">
            <Trash2 size={11} />
          </button>
        )}
      </div>
    </div>
  )
}
