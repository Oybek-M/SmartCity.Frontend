import { useRef, useState } from 'react'
import type { DragEvent } from 'react'
import { Upload, Download, CheckCircle, AlertTriangle, X, FileSpreadsheet } from 'lucide-react'
import { useThemeStore } from '../store/theme'
import { api } from '../lib/api'

// ── Types ─────────────────────────────────────────────────────────────────────

interface RowError {
  rowIndex: number
  field: string
  message: string
  suggestion?: string
}

interface PreviewResult {
  originalHeaders: string[]
  mappedTo: (string | null)[]
  rows: Record<string, string | null>[]
  totalRows: number
  errors: RowError[]
  detectedScript: string
}

interface CommitResult {
  inserted: number
  updated: number
  skipped: number
  errors: RowError[]
}

interface Props {
  moduleKey: string
  moduleLabel: string
  fieldLabels: Record<string, string>
  orgId: number
  onSuccess?: (result: CommitResult) => void
}

type Stage = 'upload' | 'preview' | 'done'

// ── Component ─────────────────────────────────────────────────────────────────

export default function ExcelImport({ moduleKey, moduleLabel, fieldLabels, orgId, onSuccess }: Props) {
  const { theme } = useThemeStore()
  const dark = theme === 'dark' || theme === 'night'

  const fileRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [script, setScript] = useState<'latin' | 'cyrillic'>('latin')
  const [skipErrors, setSkipErrors] = useState(false)
  const [stage, setStage] = useState<Stage>('upload')
  const [preview, setPreview] = useState<PreviewResult | null>(null)
  const [mapping, setMapping] = useState<(string | null)[]>([])
  const [commitResult, setCommitResult] = useState<CommitResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // ── Colors ──────────────────────────────────────────────────────────────────

  const c = {
    bg:      dark ? 'rgba(10,18,32,0.97)' : '#f8faff',
    surface: dark ? 'rgba(20,30,50,0.9)'  : '#ffffff',
    border:  dark ? 'rgba(100,140,200,0.18)' : 'rgba(219,234,254,0.8)',
    text:    dark ? '#e2e8f0' : '#1e3a5f',
    muted:   dark ? '#64748b' : '#94a3b8',
    accent:  '#3b82f6',
    danger:  '#ef4444',
    success: '#10b981',
  }

  // ── Helpers ─────────────────────────────────────────────────────────────────

  function pickFile(f: File) {
    const ext = f.name.split('.').pop()?.toLowerCase()
    if (ext !== 'xlsx' && ext !== 'xls') {
      setError('Faqat .xlsx yoki .xls fayl qabul qilinadi')
      return
    }
    setFile(f)
    setError(null)
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setDragging(false)
    const f = e.dataTransfer.files[0]
    if (f) pickFile(f)
  }

  async function runPreview() {
    if (!file) return
    setLoading(true)
    setError(null)
    try {
      const fd = new FormData()
      fd.append('file', file)
      if (orgId) fd.append('orgId', String(orgId))
      const { data } = await api.post<PreviewResult>(
        `/import/${moduleKey}/preview`, fd,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      )
      setPreview(data)
      setMapping(data.mappedTo)
      if (data.detectedScript === 'cyrillic') setScript('cyrillic')
      setStage('preview')
    } catch (e: unknown) {
      const err = e as { response?: { data?: string } }
      setError(err?.response?.data ?? 'Preview xatosi')
    } finally {
      setLoading(false)
    }
  }

  async function runCommit() {
    if (!file || !preview) return
    if (!orgId) { setError('Tashkilot tanlanmagan'); return }
    setLoading(true)
    setError(null)
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('mapping', JSON.stringify(mapping))
      fd.append('targetScript', script)
      fd.append('skipErrors', String(skipErrors))
      fd.append('orgId', String(orgId))
      const { data } = await api.post<CommitResult>(
        `/import/${moduleKey}/commit`, fd,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      )
      setCommitResult(data)
      setStage('done')
      onSuccess?.(data)
    } catch (e: unknown) {
      const err = e as { response?: { data?: string } }
      setError(err?.response?.data ?? 'Import xatosi')
    } finally {
      setLoading(false)
    }
  }

  async function downloadTemplate() {
    try {
      const res = await api.get(`/import/${moduleKey}/template`, {
        params: orgId ? { orgId } : undefined,
        responseType: 'blob',
      })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = `${moduleKey}-template.xlsx`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      setError('Shablon yuklab olishda xato')
    }
  }

  function reset() {
    setFile(null)
    setPreview(null)
    setMapping([])
    setCommitResult(null)
    setStage('upload')
    setError(null)
  }

  const fieldKeys = Object.keys(fieldLabels)

  // ── Render ──────────────────────────────────────────────────────────────────

  const cardStyle: React.CSSProperties = {
    background: c.surface,
    border: `1px solid ${c.border}`,
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
  }

  return (
    <div style={{ color: c.text, fontFamily: 'inherit' }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
        <FileSpreadsheet size={20} color={c.accent} />
        <span style={{ fontWeight: 700, fontSize: 15 }}>{moduleLabel} — Excel import</span>
        <button
          onClick={downloadTemplate}
          style={{
            marginLeft: 'auto',
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '6px 12px', borderRadius: 8,
            border: `1px solid ${c.border}`,
            background: 'transparent',
            color: c.accent, fontSize: 12, cursor: 'pointer',
          }}
        >
          <Download size={13} /> Shablon .xlsx
        </button>
      </div>

      {/* Error banner */}
      {error && (
        <div style={{
          background: 'rgba(239,68,68,0.1)', border: `1px solid rgba(239,68,68,0.3)`,
          borderRadius: 10, padding: '10px 14px', marginBottom: 12,
          color: c.danger, fontSize: 13, display: 'flex', gap: 8, alignItems: 'center',
        }}>
          <AlertTriangle size={14} /> {error}
          <button onClick={() => setError(null)} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: c.danger }}><X size={13} /></button>
        </div>
      )}

      {/* ── Stage: Upload ──────────────────────────────────────────────────────── */}
      {stage === 'upload' && (
        <>
          {/* Drag-drop zone */}
          <div
            onDragOver={e => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            onClick={() => fileRef.current?.click()}
            style={{
              border: `2px dashed ${dragging ? c.accent : c.border}`,
              borderRadius: 14, padding: '32px 20px',
              textAlign: 'center', cursor: 'pointer',
              background: dragging ? (dark ? 'rgba(59,130,246,0.08)' : 'rgba(219,234,254,0.4)') : c.surface,
              transition: 'all 0.2s',
              marginBottom: 14,
            }}
          >
            <input ref={fileRef} type="file" accept=".xlsx,.xls" hidden
              onChange={e => e.target.files?.[0] && pickFile(e.target.files[0])} />
            <Upload size={28} color={file ? c.success : c.muted} style={{ marginBottom: 8 }} />
            {file
              ? <><div style={{ fontSize: 14, fontWeight: 600, color: c.text }}>{file.name}</div>
                  <div style={{ fontSize: 12, color: c.muted }}>{(file.size / 1024).toFixed(1)} KB</div></>
              : <><div style={{ fontSize: 14, color: c.muted }}>Faylni bu yerga tashlang yoki bosib tanlang</div>
                  <div style={{ fontSize: 12, color: c.muted, marginTop: 4 }}>.xlsx, .xls</div></>
            }
          </div>

          {/* Script selector */}
          <div style={cardStyle}>
            <div style={{ fontSize: 12, color: c.muted, marginBottom: 8, fontWeight: 600 }}>Matn tili (skript)</div>
            <div style={{ display: 'flex', gap: 8 }}>
              {(['latin', 'cyrillic'] as const).map(s => (
                <button
                  key={s}
                  onClick={() => setScript(s)}
                  style={{
                    flex: 1, padding: '8px 0', borderRadius: 8,
                    border: `1px solid ${script === s ? c.accent : c.border}`,
                    background: script === s ? (dark ? 'rgba(59,130,246,0.2)' : 'rgba(219,234,254,0.6)') : 'transparent',
                    color: script === s ? c.accent : c.muted,
                    fontWeight: script === s ? 700 : 400,
                    fontSize: 13, cursor: 'pointer',
                  }}
                >
                  {s === 'latin' ? "O'zbek (lotin)" : 'Ўзбек (кирилл)'}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={runPreview}
            disabled={!file || loading}
            style={{
              width: '100%', padding: '11px 0', borderRadius: 10,
              border: 'none', background: file ? c.accent : c.muted,
              color: '#fff', fontWeight: 700, fontSize: 14, cursor: file ? 'pointer' : 'not-allowed',
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? 'Tahlil qilinmoqda…' : 'Ustunlarni ko\'rish →'}
          </button>
        </>
      )}

      {/* ── Stage: Preview ─────────────────────────────────────────────────────── */}
      {stage === 'preview' && preview && (
        <>
          {/* Column mapping */}
          <div style={cardStyle}>
            <div style={{ fontSize: 12, fontWeight: 700, color: c.muted, marginBottom: 10 }}>
              Ustun moslashtirish ({preview.originalHeaders.length} ta ustun topildi)
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 24px 1fr', gap: '6px 8px', alignItems: 'center' }}>
              {preview.originalHeaders.map((h, i) => (
                <>
                  <div key={`h-${i}`} style={{ fontSize: 12, padding: '6px 10px', borderRadius: 6, background: dark ? 'rgba(255,255,255,0.05)' : 'rgba(219,234,254,0.4)', color: c.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={h}>{h}</div>
                  <div key={`a-${i}`} style={{ textAlign: 'center', color: c.muted, fontSize: 12 }}>→</div>
                  <select
                    key={`s-${i}`}
                    value={mapping[i] ?? ''}
                    onChange={e => {
                      const m = [...mapping]
                      m[i] = e.target.value || null
                      setMapping(m)
                    }}
                    style={{
                      fontSize: 12, padding: '5px 8px', borderRadius: 6,
                      border: `1px solid ${mapping[i] ? c.accent : c.border}`,
                      background: dark ? 'rgba(10,18,32,0.9)' : '#fff',
                      color: mapping[i] ? c.accent : c.muted,
                    }}
                  >
                    <option value="">— e'tiborsiz —</option>
                    {fieldKeys.map(k => (
                      <option key={k} value={k}>{fieldLabels[k]}</option>
                    ))}
                  </select>
                </>
              ))}
            </div>
          </div>

          {/* Preview table */}
          {preview.rows.length > 0 && (
            <div style={{ ...cardStyle, overflowX: 'auto' }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: c.muted, marginBottom: 8 }}>
                Namuna ({preview.rows.length} ta / jami {preview.totalRows})
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
                <thead>
                  <tr>
                    {fieldKeys.filter(k => mapping.includes(k)).map(k => (
                      <th key={k} style={{ padding: '4px 8px', textAlign: 'left', borderBottom: `1px solid ${c.border}`, color: c.muted, fontWeight: 600 }}>
                        {fieldLabels[k]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.rows.map((row, i) => (
                    <tr key={i} style={{ borderBottom: `1px solid ${c.border}` }}>
                      {fieldKeys.filter(k => mapping.includes(k)).map(k => (
                        <td key={k} style={{ padding: '4px 8px', color: row[k] ? c.text : c.muted, maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {row[k] ?? '—'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Errors */}
          {preview.errors.length > 0 && (
            <div style={{ ...cardStyle, borderColor: 'rgba(239,68,68,0.3)' }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: c.danger, marginBottom: 8 }}>
                <AlertTriangle size={12} style={{ display: 'inline', marginRight: 4 }} />
                {preview.errors.length} ta xato
              </div>
              {preview.errors.slice(0, 5).map((e, i) => (
                <div key={i} style={{ fontSize: 11, color: c.muted, padding: '3px 0' }}>
                  Qator {e.rowIndex}, <b style={{ color: c.text }}>{fieldLabels[e.field] ?? e.field}</b>: {e.message}
                  {e.suggestion && <span style={{ color: c.accent }}> ({e.suggestion})</span>}
                </div>
              ))}
              {preview.errors.length > 5 && (
                <div style={{ fontSize: 11, color: c.muted }}>va yana {preview.errors.length - 5} ta…</div>
              )}
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 8, fontSize: 12, cursor: 'pointer', color: c.text }}>
                <input type="checkbox" checked={skipErrors} onChange={e => setSkipErrors(e.target.checked)} />
                Xatoli qatorlarni o'tkazib yuborish
              </label>
            </div>
          )}

          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={reset} style={{ flex: 1, padding: '10px 0', borderRadius: 10, border: `1px solid ${c.border}`, background: 'transparent', color: c.muted, fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
              ← Ortga
            </button>
            <button
              onClick={runCommit}
              disabled={loading}
              style={{
                flex: 2, padding: '10px 0', borderRadius: 10,
                border: 'none', background: c.accent,
                color: '#fff', fontWeight: 700, fontSize: 13, cursor: 'pointer',
                opacity: loading ? 0.7 : 1,
              }}
            >
              {loading ? 'Saqlanmoqda…' : `${preview.totalRows} ta yozuvni import qilish`}
            </button>
          </div>
        </>
      )}

      {/* ── Stage: Done ───────────────────────────────────────────────────────── */}
      {stage === 'done' && commitResult && (
        <div style={{ ...cardStyle, textAlign: 'center', padding: 32 }}>
          <CheckCircle size={40} color={c.success} style={{ marginBottom: 12 }} />
          <div style={{ fontSize: 16, fontWeight: 700, color: c.text, marginBottom: 16 }}>Import yakunlandi</div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 24, marginBottom: 20 }}>
            <div><div style={{ fontSize: 22, fontWeight: 800, color: c.success }}>{commitResult.inserted}</div><div style={{ fontSize: 11, color: c.muted }}>yangi</div></div>
            <div><div style={{ fontSize: 22, fontWeight: 800, color: c.accent }}>{commitResult.updated}</div><div style={{ fontSize: 11, color: c.muted }}>yangilangan</div></div>
            <div><div style={{ fontSize: 22, fontWeight: 800, color: c.muted }}>{commitResult.skipped}</div><div style={{ fontSize: 11, color: c.muted }}>o'tkazilgan</div></div>
          </div>
          {commitResult.errors.length > 0 && (
            <div style={{ fontSize: 12, color: c.danger, marginBottom: 12 }}>
              {commitResult.errors.length} ta xato ro'y berdi
            </div>
          )}
          <button onClick={reset} style={{ padding: '10px 28px', borderRadius: 10, border: 'none', background: c.accent, color: '#fff', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
            Yana import qilish
          </button>
        </div>
      )}
    </div>
  )
}
