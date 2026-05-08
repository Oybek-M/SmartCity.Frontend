interface Props {
  page: number
  totalPages: number
  onChange: (p: number) => void
}
export default function Pagination({ page, totalPages, onChange }: Props) {
  if (totalPages <= 1) return null
  return (
    <div className="flex items-center justify-center gap-2 mt-6">
      <button onClick={() => onChange(page - 1)} disabled={page <= 1}
        className="px-3 py-1.5 text-sm bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 disabled:opacity-40 rounded-lg text-slate-600 dark:text-slate-300 transition-colors">
        ←
      </button>
      <span className="text-sm text-slate-500 dark:text-slate-400">{page} / {totalPages}</span>
      <button onClick={() => onChange(page + 1)} disabled={page >= totalPages}
        className="px-3 py-1.5 text-sm bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 disabled:opacity-40 rounded-lg text-slate-600 dark:text-slate-300 transition-colors">
        →
      </button>
    </div>
  )
}
