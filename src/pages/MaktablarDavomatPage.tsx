import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import { useAuthStore } from '../store/auth'
import {
  GraduationCap, Building2, Users, UserCheck, Briefcase,
  MapPin, ChevronRight, ArrowLeft, Loader2, Eye, EyeOff, ShieldAlert,
  Search, X, ArrowUpDown, CalendarDays, CalendarRange, Info,
} from 'lucide-react'

// ── Types (ATTENX API javob shakli) ──────────────────────────────
interface AttenxRegion {
  id: number
  name: string
  schoolCount: number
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

interface GradeCount { gradeName: string; count: number }
interface StudentBreakdown { totalStudents: number; dualEducationCount: number; byGrade: GradeCount[] }

interface AttenxStudentFull {
  studentId: number
  fullName: string
  pinfl: string | null
  gradeName: string | null
  phoneNumber: string | null
  address: string | null
  isDualEducation: boolean
  workplaceName: string | null
}
interface AttenxStudentsFullResponse { data: AttenxStudentFull[] }

interface AttendanceGroup { total: number; present: number; absent: number; percentage: number }
interface AttendanceReport {
  targetDate: string
  data: { students: AttendanceGroup; teachers: AttendanceGroup; staff: AttendanceGroup }
}

function todayIso() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// ── Main page ──────────────────────────────────────────────────────
export default function MaktablarDavomatPage() {
  const { user: me } = useAuthStore()
  const canViewPii = me?.role === 'developer' || !!me?.canViewAttenxPii

  const [regionId, setRegionId] = useState<number | null>(null)
  const [schoolId, setSchoolId] = useState<number | null>(null)

  // Tuman ichidagi maktablar ro'yxati — qidiruv/sort (ba'zi tumanlarda 50+ maktab bo'lgani uchun).
  const [schoolSearch, setSchoolSearch] = useState('')
  const [schoolSort, setSchoolSort] = useState<{ key: 'name' | 'studentCount'; dir: 'asc' | 'desc' }>({ key: 'name', dir: 'asc' })

  useEffect(() => {
    setSchoolSearch(''); setSchoolSort({ key: 'name', dir: 'asc' })
  }, [regionId])

  function toggleSchoolSort(key: 'name' | 'studentCount') {
    setSchoolSort(p => p.key === key ? { key, dir: p.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: key === 'studentCount' ? 'desc' : 'asc' })
  }

  // To'liq PII — FAQAT sahifa xotirasida (useState), hech qachon keshlanmaydi/saqlanmaydi.
  // Maktab o'zgarsa yoki sahifadan chiqilsa avtomatik tozalanadi.
  const [piiData, setPiiData] = useState<AttenxStudentFull[] | null>(null)
  const [piiLoading, setPiiLoading] = useState(false)
  const [piiError, setPiiError] = useState<string | null>(null)
  const [piiSearch, setPiiSearch] = useState('')
  const [piiGradeFilter, setPiiGradeFilter] = useState<string | null>(null)
  const [piiSort, setPiiSort] = useState<{ key: 'fullName' | 'gradeName'; dir: 'asc' | 'desc' }>({ key: 'fullName', dir: 'asc' })

  useEffect(() => {
    setPiiData(null); setPiiError(null)
    setPiiSearch(''); setPiiGradeFilter(null); setPiiSort({ key: 'fullName', dir: 'asc' })
  }, [schoolId])

  async function loadFullStudents() {
    if (!schoolId) return
    setPiiLoading(true); setPiiError(null)
    try {
      const res = await api.get<AttenxStudentsFullResponse>(`/maktablar-davomat/schools/${schoolId}/students-full`)
      setPiiData(res.data.data)
    } catch {
      setPiiError("Ma'lumotni olishda xatolik (ruxsat yo'q yoki server xatosi)")
    } finally {
      setPiiLoading(false)
    }
  }

  async function loadFullStudentsFilteredByGrade(gradeName: string) {
    setPiiGradeFilter(gradeName)
    if (!piiData) await loadFullStudents()
  }

  function toggleSort(key: 'fullName' | 'gradeName') {
    setPiiSort(p => p.key === key ? { key, dir: p.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' })
  }

  const piiFilteredSorted = useMemo(() => {
    if (!piiData) return []
    const q = piiSearch.trim().toLowerCase()
    let rows = piiData.filter(s => {
      if (piiGradeFilter && s.gradeName !== piiGradeFilter) return false
      if (!q) return true
      return s.fullName.toLowerCase().includes(q) ||
        (s.phoneNumber ?? '').toLowerCase().includes(q) ||
        (s.pinfl ?? '').toLowerCase().includes(q)
    })
    rows = [...rows].sort((a, b) => {
      const av = (a[piiSort.key] ?? '').toString()
      const bv = (b[piiSort.key] ?? '').toString()
      const cmp = av.localeCompare(bv, 'uz')
      return piiSort.dir === 'asc' ? cmp : -cmp
    })
    return rows
  }, [piiData, piiSearch, piiGradeFilter, piiSort])

  const { data: regions, isLoading: regionsLoading } = useQuery({
    queryKey: ['attenx-regions'],
    queryFn: () => api.get<AttenxRegion[]>('/maktablar-davomat/regions').then(r => r.data),
    select: data => [...data].sort((a, b) => a.name.localeCompare(b.name, 'uz')),
  })

  const { data: schools, isLoading: schoolsLoading } = useQuery({
    queryKey: ['attenx-schools', regionId],
    queryFn: () => api.get<AttenxSchool[]>(`/maktablar-davomat/regions/${regionId}/schools`).then(r => r.data),
    enabled: regionId !== null,
  })

  const schoolsFilteredSorted = useMemo(() => {
    if (!schools) return []
    const q = schoolSearch.trim().toLowerCase()
    let rows = schools.filter(s =>
      !q || s.name.toLowerCase().includes(q) || (s.address ?? '').toLowerCase().includes(q))
    rows = [...rows].sort((a, b) => {
      const cmp = schoolSort.key === 'name'
        ? a.name.localeCompare(b.name, 'uz')
        : a.studentCount - b.studentCount
      return schoolSort.dir === 'asc' ? cmp : -cmp
    })
    return rows
  }, [schools, schoolSearch, schoolSort])

  const { data: school, isLoading: schoolLoading } = useQuery({
    queryKey: ['attenx-school', schoolId],
    queryFn: () => api.get<AttenxSchool>(`/maktablar-davomat/schools/${schoolId}`).then(r => r.data),
    enabled: schoolId !== null,
  })

  const { data: breakdown, isLoading: breakdownLoading } = useQuery({
    queryKey: ['attenx-student-breakdown', schoolId],
    queryFn: () => api.get<StudentBreakdown>(`/maktablar-davomat/schools/${schoolId}/student-breakdown`).then(r => r.data),
    enabled: schoolId !== null,
  })

  // ── Davomat (kunlik/oylik) ──────────────────────────────────────
  const [attMode, setAttMode] = useState<'daily' | 'monthly'>('daily')
  const [attDate, setAttDate] = useState(todayIso())
  const now = new Date()
  const [attYear, setAttYear] = useState(now.getFullYear())
  const [attMonth, setAttMonth] = useState(now.getMonth() + 1)

  const { data: dailyAtt, isLoading: dailyAttLoading, isError: dailyAttError } = useQuery({
    queryKey: ['attenx-attendance-daily', schoolId, attDate],
    queryFn: () => api.get<AttendanceReport>('/maktablar-davomat/attendance/daily', { params: { date: attDate, schoolId } }).then(r => r.data),
    enabled: schoolId !== null && attMode === 'daily',
  })

  const { data: monthlyAtt, isLoading: monthlyAttLoading, isError: monthlyAttError } = useQuery({
    queryKey: ['attenx-attendance-monthly', schoolId, attYear, attMonth],
    queryFn: () => api.get<AttendanceReport>('/maktablar-davomat/attendance/monthly', { params: { year: attYear, month: attMonth, schoolId } }).then(r => r.data),
    enabled: schoolId !== null && attMode === 'monthly',
  })

  const att = attMode === 'daily' ? dailyAtt : monthlyAtt
  const attLoading = attMode === 'daily' ? dailyAttLoading : monthlyAttLoading
  const attError = attMode === 'daily' ? dailyAttError : monthlyAttError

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
                  <span className="flex items-center gap-2 min-w-0">
                    <MapPin size={15} className="text-violet-500 shrink-0" />
                    <span className="flex flex-col min-w-0">
                      <span className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">{r.name}</span>
                      <span className="text-xs text-slate-400 dark:text-slate-500">{r.schoolCount} ta maktab</span>
                    </span>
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
            <>
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <div className="relative flex-1 min-w-[180px]">
                  <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    value={schoolSearch}
                    onChange={e => setSchoolSearch(e.target.value)}
                    placeholder="Maktab nomi yoki manzil bo'yicha qidirish..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg text-slate-800 dark:text-slate-100 focus:outline-none focus:border-violet-400"
                  />
                </div>
                <button
                  onClick={() => toggleSchoolSort('name')}
                  className={`flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg border ${schoolSort.key === 'name' ? 'border-violet-400 text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-900/20' : 'border-gray-200 dark:border-slate-600 text-slate-500 dark:text-slate-400'}`}
                >
                  <ArrowUpDown size={12} /> Nomi {schoolSort.key === 'name' && (schoolSort.dir === 'asc' ? '↑' : '↓')}
                </button>
                <button
                  onClick={() => toggleSchoolSort('studentCount')}
                  className={`flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg border ${schoolSort.key === 'studentCount' ? 'border-violet-400 text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-900/20' : 'border-gray-200 dark:border-slate-600 text-slate-500 dark:text-slate-400'}`}
                >
                  <ArrowUpDown size={12} /> O'quvchilar soni {schoolSort.key === 'studentCount' && (schoolSort.dir === 'asc' ? '↑' : '↓')}
                </button>
                <span className="text-xs text-slate-400 dark:text-slate-500">{schoolsFilteredSorted.length} / {schools.length} maktab</span>
              </div>
              {schoolsFilteredSorted.length === 0 ? (
                <EmptyRow text="Qidiruv bo'yicha maktab topilmadi" />
              ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {schoolsFilteredSorted.map(s => (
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
            </>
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

              {/* ── Sinf bo'yicha taqsimot (agregatsiya, PII yo'q) ──── */}
              <div className="mt-6 pt-5 border-t border-gray-100 dark:border-slate-700">
                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3">Sinf bo'yicha taqsimot</h3>
                {breakdownLoading ? (
                  <LoadingRow text="Yuklanmoqda..." />
                ) : !breakdown?.byGrade.length ? (
                  <EmptyRow text="Ma'lumot yo'q" />
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {breakdown.byGrade.map(g => (
                      canViewPii ? (
                        <button
                          key={g.gradeName}
                          onClick={() => loadFullStudentsFilteredByGrade(g.gradeName)}
                          title="Shu sinf o'quvchilarini PII jadvalida ko'rsatish"
                          className={`text-xs px-2.5 py-1 rounded-lg transition-colors ${
                            piiGradeFilter === g.gradeName
                              ? 'bg-violet-600 text-white'
                              : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-violet-100 dark:hover:bg-violet-900/30'
                          }`}
                        >
                          {g.gradeName}: <b>{g.count}</b>
                        </button>
                      ) : (
                        <span key={g.gradeName} className="text-xs px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                          {g.gradeName}: <b>{g.count}</b>
                        </span>
                      )
                    ))}
                    {breakdown.dualEducationCount > 0 && (
                      <span className="text-xs px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400">
                        Dual education: <b>{breakdown.dualEducationCount}</b>
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* ── Davomat (kunlik/oylik) ────────────────────────── */}
              <div className="mt-6 pt-5 border-t border-gray-100 dark:border-slate-700">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                  <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Davomat</h3>
                  <div className="flex items-center gap-2">
                    <div className="flex rounded-lg overflow-hidden border border-gray-200 dark:border-slate-600">
                      <button
                        onClick={() => setAttMode('daily')}
                        className={`flex items-center gap-1.5 px-3 py-1.5 text-xs ${attMode === 'daily' ? 'bg-violet-600 text-white' : 'bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}
                      >
                        <CalendarDays size={13} /> Kunlik
                      </button>
                      <button
                        onClick={() => setAttMode('monthly')}
                        className={`flex items-center gap-1.5 px-3 py-1.5 text-xs ${attMode === 'monthly' ? 'bg-violet-600 text-white' : 'bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}
                      >
                        <CalendarRange size={13} /> Oylik
                      </button>
                    </div>
                    {attMode === 'daily' ? (
                      <input
                        type="date"
                        value={attDate}
                        max={todayIso()}
                        onChange={e => setAttDate(e.target.value)}
                        className="text-xs px-2 py-1.5 bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg text-slate-800 dark:text-slate-100"
                      />
                    ) : (
                      <div className="flex items-center gap-1">
                        <select value={attMonth} onChange={e => setAttMonth(Number(e.target.value))}
                          className="text-xs px-2 py-1.5 bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg text-slate-800 dark:text-slate-100">
                          {Array.from({ length: 12 }, (_, i) => i + 1).map(m => <option key={m} value={m}>{m}-oy</option>)}
                        </select>
                        <select value={attYear} onChange={e => setAttYear(Number(e.target.value))}
                          className="text-xs px-2 py-1.5 bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg text-slate-800 dark:text-slate-100">
                          {[now.getFullYear(), now.getFullYear() - 1].map(y => <option key={y} value={y}>{y}</option>)}
                        </select>
                      </div>
                    )}
                  </div>
                </div>

                {attLoading ? (
                  <LoadingRow text="Davomat yuklanmoqda..." />
                ) : attError || !att ? (
                  <EmptyRow text="Bu davr uchun davomat ma'lumoti topilmadi" />
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <AttendanceCard label="O'quvchilar"  g={att.data.students} color="violet" />
                      <AttendanceCard label="O'qituvchilar" g={att.data.teachers} color="blue" />
                      <AttendanceCard label="Xodimlar"     g={att.data.staff}     color="emerald" />
                    </div>
                    {att.data.students.present === 0 && att.data.students.total > 0 && (
                      <p className="flex items-start gap-1.5 text-[11px] text-slate-400 dark:text-slate-500 mt-2">
                        <Info size={12} className="mt-0.5 shrink-0" />
                        0% qatnashish — bu ko'pincha ATTENX tomonida shu maktab/davr uchun davomat qayd qilinmagani sababli (bizning tomonda filtr/xato emas).
                      </p>
                    )}
                  </>
                )}
              </div>

              {/* ── To'liq PII — faqat ruxsat berilgan userlarga, hech qachon saqlanmaydi ── */}
              {canViewPii && (
                <div className="mt-6 pt-5 border-t border-gray-100 dark:border-slate-700">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                      <ShieldAlert size={15} className="text-amber-500" /> To'liq o'quvchi ma'lumoti (PII)
                    </h3>
                    {!piiData ? (
                      <button onClick={loadFullStudents} disabled={piiLoading}
                        className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/30 disabled:opacity-50">
                        {piiLoading ? <Loader2 size={13} className="animate-spin" /> : <Eye size={13} />} Ko'rsatish
                      </button>
                    ) : (
                      <button onClick={() => setPiiData(null)}
                        className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600">
                        <EyeOff size={13} /> Yashirish
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 mb-3">
                    Bu ma'lumot hech qachon saqlanmaydi yoki keshlanmaydi — faqat shu sahifada, jonli ko'rsatiladi.
                    Ba'zi maydonlar (masalan PINFL) ba'zi maktablarda ATTENX'ning o'zida bo'sh — bu bizning filtr emas.
                  </p>
                  {piiError && <p className="text-xs text-red-500 mb-2">{piiError}</p>}
                  {piiData && (
                    <>
                      <div className="flex flex-wrap items-center gap-2 mb-3">
                        <div className="relative flex-1 min-w-[180px]">
                          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input
                            value={piiSearch}
                            onChange={e => setPiiSearch(e.target.value)}
                            placeholder="FIO, telefon yoki PINFL bo'yicha qidirish..."
                            className="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg text-slate-800 dark:text-slate-100 focus:outline-none focus:border-violet-400"
                          />
                        </div>
                        {piiGradeFilter && (
                          <button onClick={() => setPiiGradeFilter(null)}
                            className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-400">
                            Sinf: {piiGradeFilter} <X size={12} />
                          </button>
                        )}
                        <span className="text-xs text-slate-400 dark:text-slate-500">{piiFilteredSorted.length} / {piiData.length} o'quvchi</span>
                      </div>
                      <div className="overflow-x-auto border border-gray-100 dark:border-slate-700 rounded-xl max-h-[480px] overflow-y-auto">
                        <table className="w-full text-xs">
                          <thead className="bg-slate-50 dark:bg-slate-700/50 text-slate-500 dark:text-slate-400 sticky top-0">
                            <tr>
                              <SortableTh label="FIO" active={piiSort.key === 'fullName'} dir={piiSort.dir} onClick={() => toggleSort('fullName')} />
                              <th className="text-left px-3 py-2">PINFL</th>
                              <SortableTh label="Sinf" active={piiSort.key === 'gradeName'} dir={piiSort.dir} onClick={() => toggleSort('gradeName')} />
                              <th className="text-left px-3 py-2">Telefon</th>
                              <th className="text-left px-3 py-2">Manzil</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
                            {piiFilteredSorted.length === 0 ? (
                              <tr><td colSpan={5} className="text-center py-6 text-slate-400 dark:text-slate-500">Natija topilmadi</td></tr>
                            ) : piiFilteredSorted.map(s => (
                              <tr key={s.studentId}>
                                <td className="px-3 py-1.5 text-slate-700 dark:text-slate-200">{s.fullName}</td>
                                <td className="px-3 py-1.5 text-slate-500 dark:text-slate-400">{s.pinfl ?? '—'}</td>
                                <td className="px-3 py-1.5 text-slate-500 dark:text-slate-400">{s.gradeName ?? '—'}</td>
                                <td className="px-3 py-1.5 text-slate-500 dark:text-slate-400">{s.phoneNumber ?? '—'}</td>
                                <td className="px-3 py-1.5 text-slate-500 dark:text-slate-400">{s.address ?? '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                </div>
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

function SortableTh({ label, active, dir, onClick }: { label: string; active: boolean; dir: 'asc' | 'desc'; onClick: () => void }) {
  return (
    <th className="text-left px-3 py-2">
      <button onClick={onClick} className={`flex items-center gap-1 ${active ? 'text-violet-600 dark:text-violet-400' : ''}`}>
        {label} <ArrowUpDown size={11} className={active && dir === 'desc' ? 'rotate-180' : ''} />
      </button>
    </th>
  )
}

function AttendanceCard({ label, g, color }: { label: string; g: AttendanceGroup; color: string }) {
  return (
    <div className={`px-4 py-3 rounded-xl ${STAT_COLORS[color]}`}>
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs opacity-80">{label}</span>
        <span className="text-sm font-bold">{g.percentage.toFixed(1)}%</span>
      </div>
      <div className="text-xs opacity-90">
        <b>{g.present}</b> keldi / <b>{g.absent}</b> kelmadi <span className="opacity-70">(jami {g.total})</span>
      </div>
      <div className="mt-1.5 h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
        <div className="h-full bg-current" style={{ width: `${Math.min(100, g.percentage)}%` }} />
      </div>
    </div>
  )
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
