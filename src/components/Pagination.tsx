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
        className="px-3 py-1.5 text-sm bg-gray-700 hover:bg-gray-600 disabled:opacity-40 rounded-lg text-gray-300 transition-colors">
        ←
      </button>
      <span className="text-sm text-gray-400">{page} / {totalPages}</span>
      <button onClick={() => onChange(page + 1)} disabled={page >= totalPages}
        className="px-3 py-1.5 text-sm bg-gray-700 hover:bg-gray-600 disabled:opacity-40 rounded-lg text-gray-300 transition-colors">
        →
      </button>
    </div>
  )
}
