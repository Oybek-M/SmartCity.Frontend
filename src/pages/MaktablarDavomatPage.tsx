import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import {
  GraduationCap, Building2, Users, UserCheck, Briefcase,
  MapPin, ChevronRight, ArrowLeft, Loader2,
} from 'lucide-react'

// ── Types (ATTENX API javob shakli) ──────────────────────────────
interface AttenxRegion {
  id: number
  name: string
}

interface AttenxSchool {
  id: number
  name: string
  address: string | null
  location: string | null
  regionName: string | null
  status: string | null
  studentCount: number
  teacherCount: number
  staffCount: number
  inn: string | null
}

// ── Main page ──────────────────────────────────────────────────────
export default function MaktablarDavomatPage() {
  const [regionId, setRegionId] = useState<number | null>(null)
  const [schoolId, setSchoolId] = useState<number | null>(null)

  const { data: regions, isLoading: regionsLoading } = useQuery({
    queryKey: ['attenx-regions'],
    queryFn: () => api.get<AttenxRegion[]>('/maktablar-davomat/regions').then(r => r.data),
  })

  const { data: schools, isLoading: schoolsLoading } = useQuery({
    queryKey: ['attenx-schools', regionId],
    queryFn: () => api.get<AttenxSchool[]>(`/maktablar-davomat/regions/${regionId}/schools`).then(r => r.data),
    enabled: regionId !== null,
  })

  const { data: school, isLoading: schoolLoading } = useQuery({
    queryKey: ['attenx-school', schoolId],
    queryFn: () => api.get<AttenxSchool>(`/maktablar-davomat/schools/${schoolId}`).then(r => r.data),
    enabled: schoolId !== null,
  })

  const selectedRegionName = regions?.find(r => r.id === regionId)?.name

  return (
    <div className="p-6">
      {/* ── Header ─────────────────────────────────────────────── */}
      <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl px-6 py-4 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            <div className="p-1.5 bg-violet-100 dark:bg-violet-900/30 rounded-lg">
              <GraduationCap size={18} className="text-violet-600 dark:text-violet-400" />
            </div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Maktablar davomat</h1>
          </div>
          <p className="text-slate-500 dark:text-slate-400 text-sm ml-9">
            ATTENX tizimi orqali maktablar statistikasi
          </p>
        </div>
      </div>

      {/* ── Breadcrumb ─────────────────────────────────────────── */}
      <div className="flex items-center gap-1.5 text-sm mb-4 text-slate-500 dark:text-slate-400">
        <button
          onClick={() => { setRegionId(null); setSchoolId(null) }}
          className={regionId === null ? 'font-medium text-slate-800 dark:text-slate-100' : 'hover:text-violet-600 dark:hover:text-violet-400'}
        >
          Hududlar
        </button>
        {regionId !== null && (
          <>
            <ChevronRight size={14} />
            <button
              onClick={() => setSchoolId(null)}
              className={schoolId === null ? 'font-medium text-slate-800 dark:text-slate-100' : 'hover:text-violet-600 dark:hover:text-violet-400'}
            >
              {selectedRegionName ?? '...'}
            </button>
          </>
        )}
        {schoolId !== null && (
          <>
            <ChevronRight size={14} />
            <span className="font-medium text-slate-800 dark:text-slate-100">{school?.name ?? '...'}</span>
          </>
        )}
      </div>

      {/* ── 1. Hududlar ro'yxati ──────────────────────────────── */}
      {regionId === null && (
        <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl p-4 shadow-sm">
          {regionsLoading ? (
            <LoadingRow text="Hududlar yuklanmoqda..." />
          ) : !regions?.length ? (
            <EmptyRow text="Hududlar topilmadi" />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {regions.map(r => (
                <button
                  key={r.id}
                  onClick={() => setRegionId(r.id)}
                  className="flex items-center justify-between gap-2 px-4 py-3 rounded-xl border border-gray-200 dark:border-slate-600 hover:border-violet-400 dark:hover:border-violet-500 hover:bg-violet-50 dark:hover:bg-violet-900/20 transition-colors text-left"
                >
                  <span className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                    <MapPin size={15} className="text-violet-500 shrink-0" />
                    {r.name}
                  </span>
                  <ChevronRight size={16} className="text-slate-400 shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── 2. Tanlangan hududdagi maktablar ─────────────────── */}
      {regionId !== null && schoolId === null && (
        <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl p-4 shadow-sm">
          <button
            onClick={() => setRegionId(null)}
            className="flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400 hover:text-violet-600 dark:hover:text-violet-400 mb-3"
          >
            <ArrowLeft size={14} /> Hududlarga qaytish
          </button>
          {schoolsLoading ? (
            <LoadingRow text="Maktablar yuklanmoqda..." />
          ) : !schools?.length ? (
            <EmptyRow text="Bu hududda maktablar topilmadi" />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {schools.map(s => (
                <button
                  key={s.id}
                  onClick={() => setSchoolId(s.id)}
                  className="flex flex-col gap-2 px-4 py-3 rounded-xl border border-gray-200 dark:border-slate-600 hover:border-violet-400 dark:hover:border-violet-500 hover:bg-violet-50 dark:hover:bg-violet-900/20 transition-colors text-left"
                >
                  <span className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                    <Building2 size={15} className="text-violet-500 shrink-0" />
                    {s.name}
                  </span>
                  {s.address && (
                    <span className="text-xs text-slate-500 dark:text-slate-400 ml-[23px]">{s.address}</span>
                  )}
                  <span className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 ml-[23px]">
                    <Users size={12} /> {s.studentCount} o'quvchi
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── 3. Maktab tafsiloti ─────────────────────────────── */}
      {schoolId !== null && (
        <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-white/60 dark:border-slate-600/40 rounded-2xl p-6 shadow-sm">
          <button
            onClick={() => setSchoolId(null)}
            className="flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400 hover:text-violet-600 dark:hover:text-violet-400 mb-4"
          >
            <ArrowLeft size={14} /> Maktablar ro'yxatiga qaytish
          </button>

          {schoolLoading ? (
            <LoadingRow text="Maktab ma'lumotlari yuklanmoqda..." />
          ) : !school ? (
            <EmptyRow text="Maktab topilmadi" />
          ) : (
            <>
              <div className="flex items-center gap-3 mb-1">
                <div className="p-2 bg-violet-100 dark:bg-violet-900/30 rounded-lg">
                  <Building2 size={20} className="text-violet-600 dark:text-violet-400" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">{school.name}</h2>
                  {school.status && (
                    <span className="text-xs text-slate-500 dark:text-slate-400">{school.status}</span>
                  )}
                </div>
              </div>
              {school.address && (
                <p className="flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400 ml-11 mb-5">
                  <MapPin size={13} /> {school.address}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <StatCard icon={<Users size={18} />}    label="O'quvchilar"  value={school.studentCount} color="violet" />
                <StatCard icon={<UserCheck size={18} />} label="O'qituvchilar" value={school.teacherCount} color="blue" />
                <StatCard icon={<Briefcase size={18} />} label="Xodimlar"     value={school.staffCount}   color="emerald" />
              </div>

              {school.inn && (
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-4">INN: {school.inn}</p>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

// ── Kichik komponentlar ──────────────────────────────────────────
function LoadingRow({ text }: { text: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500 dark:text-slate-400">
      <Loader2 size={16} className="animate-spin" /> {text}
    </div>
  )
}

function EmptyRow({ text }: { text: string }) {
  return (
    <div className="flex items-center justify-center py-10 text-sm text-slate-500 dark:text-slate-400">
      {text}
    </div>
  )
}

const STAT_COLORS: Record<string, string> = {
  violet:  'bg-violet-50 text-violet-700 dark:bg-violet-900/20 dark:text-violet-400',
  blue:    'bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400',
  emerald: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400',
}

function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: number; color: string }) {
  return (
    <div className={`flex items-center gap-3 px-4 py-3 rounded-xl ${STAT_COLORS[color]}`}>
      {icon}
      <div>
        <div className="text-lg font-bold">{value}</div>
        <div className="text-xs opacity-80">{label}</div>
      </div>
    </div>
  )
}
