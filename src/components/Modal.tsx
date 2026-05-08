import { useEffect } from 'react'
import { X } from 'lucide-react'
import { useThemeStore } from '../store/theme'

interface Props {
  title: string
  onClose: () => void
  children: React.ReactNode
  size?: 'sm' | 'md'
}

export default function Modal({ title, onClose, children, size = 'md' }: Props) {
  const { theme } = useThemeStore()
  const dark = theme === 'dark' || theme === 'night'

  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', h)
    return () => document.removeEventListener('keydown', h)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{
        background: 'rgba(0,0,0,0.35)',
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
      }}
      onClick={onClose}
    >
      <div
        className={`w-full ${size === 'sm' ? 'max-w-sm' : 'max-w-lg'}`}
        style={{
          background: dark ? 'rgba(10,18,32,0.97)' : 'rgba(255,255,255,0.95)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          border: dark
            ? '1px solid rgba(100,140,200,0.18)'
            : '1px solid rgba(255,255,255,0.7)',
          borderRadius: 20,
          boxShadow: dark
            ? '0 20px 60px rgba(0,0,0,0.5)'
            : '0 20px 60px rgba(0,0,0,0.12)',
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 24px',
            borderBottom: dark
              ? '1px solid rgba(100,140,200,0.15)'
              : '1px solid rgba(219,234,254,0.9)',
          }}
        >
          <h2
            style={{
              fontSize: 15,
              fontWeight: 700,
              color: dark ? '#e2e8f0' : '#1e3a5f',
              margin: 0,
            }}
          >
            {title}
          </h2>
          <button
            onClick={onClose}
            style={{
              width: 30,
              height: 30,
              borderRadius: 8,
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: dark ? '#64748b' : '#94a3b8',
              transition: 'background 0.15s, color 0.15s',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.background = 'rgba(239,68,68,0.1)'
              e.currentTarget.style.color = '#ef4444'
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = 'transparent'
              e.currentTarget.style.color = dark ? '#64748b' : '#94a3b8'
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: 24 }}>{children}</div>
      </div>
    </div>
  )
}
