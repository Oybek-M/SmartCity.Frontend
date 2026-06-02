// frontend/src/pages/AiAssistantPage.tsx
// Task 7: Sun'iy intellekt assistent — mavjud DB ma'lumotlari asosida chat
import { useState, useRef, useEffect } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import { useThemeStore } from '../store/theme'
import {
  Cpu, Send, User, RotateCcw, ChevronRight,
  Activity, Bell, Building2, MessageSquare,
  Sparkles, Database,
} from 'lucide-react'

// ── Types ─────────────────────────────────────────────────────────────────────
interface ChatMessage {
  id: number
  role: 'user' | 'assistant'
  text: string
  time: Date
  dataType?: string
}

interface ChatResponse {
  reply: string
  dataType: string
  data: unknown
  timestamp: string
}

// ── Markdown-light renderer ───────────────────────────────────────────────────
function renderMd(text: string): string {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br/>')
}

// ── Bubble ────────────────────────────────────────────────────────────────────
function Bubble({ msg, dark }: { msg: ChatMessage; dark: boolean }) {
  const isUser = msg.role === 'user'
  const time   = msg.time.toLocaleTimeString('uz', { hour: '2-digit', minute: '2-digit' })

  if (isUser) {
    return (
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginBottom: 16 }}>
        <div style={{ maxWidth: '72%' }}>
          <div style={{
            background: '#1e3a5f',
            color: '#fff',
            borderRadius: '16px 16px 4px 16px',
            padding: '10px 14px',
            fontSize: 13.5,
            lineHeight: 1.55,
          }}>
            {msg.text}
          </div>
          <div style={{ fontSize: 10.5, color: dark ? '#64748b' : '#94a3b8', textAlign: 'right', marginTop: 3 }}>
            {time}
          </div>
        </div>
        <div style={{
          width: 32, height: 32, borderRadius: '50%', flexShrink: 0, marginTop: 2,
          background: dark ? 'rgba(100,140,200,0.15)' : '#e0f2fe',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <User size={16} style={{ color: '#0369a1' }} />
        </div>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
      <div style={{
        width: 32, height: 32, borderRadius: '50%', flexShrink: 0, marginTop: 2,
        background: 'linear-gradient(135deg, #7c3aed, #4f46e5)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <Sparkles size={15} style={{ color: '#fff' }} />
      </div>
      <div style={{ maxWidth: '78%' }}>
        <div style={{
          background: dark ? 'rgba(30,41,59,0.92)' : 'rgba(255,255,255,0.95)',
          border: `1px solid ${dark ? 'rgba(100,140,200,0.14)' : 'rgba(30,58,95,0.1)'}`,
          color: dark ? '#e2e8f0' : '#1e293b',
          borderRadius: '4px 16px 16px 16px',
          padding: '10px 14px',
          fontSize: 13.5,
          lineHeight: 1.6,
          backdropFilter: 'blur(8px)',
        }}
          dangerouslySetInnerHTML={{ __html: renderMd(msg.text) }}
        />
        <div style={{ fontSize: 10.5, color: dark ? '#64748b' : '#94a3b8', marginTop: 3 }}>{time}</div>
      </div>
    </div>
  )
}

// ── Typing indicator ──────────────────────────────────────────────────────────
function TypingIndicator({ dark }: { dark: boolean }) {
  return (
    <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
      <div style={{
        width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
        background: 'linear-gradient(135deg, #7c3aed, #4f46e5)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <Sparkles size={15} style={{ color: '#fff' }} />
      </div>
      <div style={{
        background: dark ? 'rgba(30,41,59,0.92)' : 'rgba(255,255,255,0.95)',
        border: `1px solid ${dark ? 'rgba(100,140,200,0.14)' : 'rgba(30,58,95,0.1)'}`,
        borderRadius: '4px 16px 16px 16px',
        padding: '12px 16px',
        display: 'flex', gap: 5, alignItems: 'center',
      }}>
        {[0, 1, 2].map(i => (
          <div key={i} style={{
            width: 7, height: 7, borderRadius: '50%',
            background: dark ? '#64748b' : '#94a3b8',
            animation: `bounce 1.2s ease-in-out ${i * 0.2}s infinite`,
          }} />
        ))}
      </div>
    </div>
  )
}

// ── Quick question button ─────────────────────────────────────────────────────
function QuickBtn({ label, onClick, dark }: { label: string; onClick: () => void; dark: boolean }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 5,
        fontSize: 12, fontWeight: 500,
        color: dark ? '#cbd5e1' : '#475569',
        background: dark ? 'rgba(255,255,255,0.04)' : 'rgba(30,58,95,0.04)',
        border: `1px solid ${dark ? 'rgba(100,140,200,0.12)' : 'rgba(30,58,95,0.1)'}`,
        borderRadius: 20, padding: '6px 12px', cursor: 'pointer',
        transition: 'all 0.15s',
        whiteSpace: 'nowrap',
      }}
      onMouseEnter={e => {
        (e.currentTarget as HTMLButtonElement).style.background = dark
          ? 'rgba(124,58,237,0.12)' : 'rgba(124,58,237,0.06)'
        ;(e.currentTarget as HTMLButtonElement).style.borderColor = '#7c3aed'
        ;(e.currentTarget as HTMLButtonElement).style.color = '#7c3aed'
      }}
      onMouseLeave={e => {
        (e.currentTarget as HTMLButtonElement).style.background = dark
          ? 'rgba(255,255,255,0.04)' : 'rgba(30,58,95,0.04)'
        ;(e.currentTarget as HTMLButtonElement).style.borderColor = dark
          ? 'rgba(100,140,200,0.12)' : 'rgba(30,58,95,0.1)'
        ;(e.currentTarget as HTMLButtonElement).style.color = dark ? '#cbd5e1' : '#475569'
      }}
    >
      <ChevronRight size={11} /> {label}
    </button>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────
// Module-level counter (safe: faqat bitta instance ishlaydi, SSR yo'q)
let _msgId = 100
const nextId = () => ++_msgId

function makeGreeting(): ChatMessage {
  return {
    id: nextId(),
    role: 'assistant',
    text: "Salom! Men SmartCity sun'iy intellekt assistentiman. 🤖\n\nMen tizimning haqiqiy ma'lumotlari asosida savollarga javob beraman:\n• Sensor holati va statistikasi\n• Harorat va namlik ko'rsatkichlari\n• Ogohlantirishlar va signallar\n• Binolar va tashkilotlar\n• Fuqaro murojaatlari\n\nSavol bering yoki quyidagi tugmalardan birini bosing.",
    time: new Date(),
    dataType: 'greeting',
  }
}

export default function AiAssistantPage() {
  const { theme } = useThemeStore()
  const dark = theme === 'dark' || theme === 'night'

  const [messages, setMessages] = useState<ChatMessage[]>(() => [makeGreeting()])
  const [input, setInput]       = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef  = useRef<HTMLTextAreaElement>(null)

  const { data: quickQs } = useQuery<string[]>({
    queryKey: ['assistant-quick-questions'],
    queryFn: () => api.get('/assistant/quick-questions').then(r => r.data),
  })

  const sendMutation = useMutation({
    mutationFn: (message: string) =>
      api.post<ChatResponse>('/assistant/chat', { message }).then(r => r.data),
    onSuccess: (data) => {
      setMessages(prev => [...prev, {
        id: nextId(), role: 'assistant',
        text: data.reply, time: new Date(), dataType: data.dataType,
      }])
    },
    onError: () => {
      setMessages(prev => [...prev, {
        id: nextId(), role: 'assistant',
        text: "❌ Xatolik yuz berdi. Iltimos, qayta urinib ko'ring.",
        time: new Date(),
      }])
    },
  })

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, sendMutation.isPending])

  const send = (text: string) => {
    const msg = text.trim()
    if (!msg || sendMutation.isPending) return
    setMessages(prev => [...prev, { id: nextId(), role: 'user', text: msg, time: new Date() }])
    setInput('')
    sendMutation.mutate(msg)
  }

  const handleKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input) }
  }

  const cardBg = dark ? 'rgba(30,41,59,0.9)' : 'rgba(255,255,255,0.92)'
  const border  = dark ? 'rgba(100,140,200,0.14)' : 'rgba(30,58,95,0.1)'
  const txtMain = dark ? '#e2e8f0' : '#1e293b'
  const txtSub  = dark ? '#94a3b8' : '#64748b'

  return (
    <div className="p-4 h-full flex flex-col gap-3" style={{ maxHeight: 'calc(100vh - 64px)' }}>
      {/* Header */}
      <div style={{
        background: cardBg, border: `1px solid ${border}`, borderRadius: 16,
        padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 14,
        backdropFilter: 'blur(10px)', flexShrink: 0,
      }}>
        <div style={{
          width: 44, height: 44, borderRadius: 14, flexShrink: 0,
          background: 'linear-gradient(135deg, #7c3aed, #4f46e5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 4px 16px rgba(124,58,237,0.3)',
        }}>
          <Cpu size={22} style={{ color: '#fff' }} />
        </div>
        <div>
          <h1 style={{ fontSize: 18, fontWeight: 800, color: txtMain, margin: 0 }}>
            Sun'iy intellekt assistent
          </h1>
          <p style={{ fontSize: 12, color: txtSub, margin: 0 }}>
            SmartCity ma'lumotlari asosida javob beradi
          </p>
        </div>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 16, flexShrink: 0 }}>
          {[
            { Icon: Database,    label: "Real ma'lumotlar", color: '#0891b2' },
            { Icon: Activity,    label: 'Sensorlar',         color: '#16a34a' },
            { Icon: Bell,        label: 'Signallar',          color: '#dc2626' },
            { Icon: Building2,   label: 'Binolar',            color: '#1e40af' },
          ].map(({ Icon, label, color }) => (
            <div key={label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
              <Icon size={16} style={{ color }} />
              <span style={{ fontSize: 9.5, color: txtSub, whiteSpace: 'nowrap' }}>{label}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 12, flex: 1, minHeight: 0 }}>

        {/* Chat area */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>

          {/* Messages */}
          <div style={{
            flex: 1, overflowY: 'auto', padding: '16px',
            background: dark ? 'rgba(14,22,38,0.5)' : 'rgba(248,250,252,0.8)',
            border: `1px solid ${border}`, borderRadius: '16px 16px 0 0',
            backdropFilter: 'blur(8px)',
          }}>
            {messages.map(m => (
              <Bubble key={m.id} msg={m} dark={dark} />
            ))}
            {sendMutation.isPending && <TypingIndicator dark={dark} />}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div style={{
            background: cardBg, border: `1px solid ${border}`,
            borderTop: 'none', borderRadius: '0 0 16px 16px',
            padding: '12px', display: 'flex', gap: 8, alignItems: 'flex-end',
            backdropFilter: 'blur(10px)', flexShrink: 0,
          }}>
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKey}
              placeholder="Savol bering… (Enter — yuborish, Shift+Enter — yangi qator)"
              rows={1}
              style={{
                flex: 1, resize: 'none', border: `1px solid ${border}`,
                borderRadius: 10, padding: '9px 12px', fontSize: 13.5,
                background: dark ? 'rgba(255,255,255,0.04)' : '#f8fafc',
                color: txtMain, outline: 'none', fontFamily: 'inherit',
                maxHeight: 120, overflowY: 'auto', lineHeight: 1.5,
              }}
              onInput={e => {
                const el = e.currentTarget
                el.style.height = 'auto'
                el.style.height = Math.min(el.scrollHeight, 120) + 'px'
              }}
            />
            <button
              onClick={() => send(input)}
              disabled={!input.trim() || sendMutation.isPending}
              style={{
                width: 38, height: 38, borderRadius: 10, border: 'none', cursor: 'pointer',
                background: input.trim() && !sendMutation.isPending
                  ? 'linear-gradient(135deg, #7c3aed, #4f46e5)'
                  : dark ? 'rgba(255,255,255,0.06)' : '#e2e8f0',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0, transition: 'all 0.15s',
              }}
            >
              <Send size={16} style={{ color: input.trim() ? '#fff' : '#94a3b8' }} />
            </button>
            {messages.length > 1 && (
              <button
                onClick={() => setMessages([makeGreeting()])}
                title="Yangi suhbat"
                style={{
                  width: 38, height: 38, borderRadius: 10, border: `1px solid ${border}`,
                  cursor: 'pointer', background: 'transparent', flexShrink: 0,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}
              >
                <RotateCcw size={14} style={{ color: txtSub }} />
              </button>
            )}
          </div>
        </div>

        {/* Sidebar: quick questions */}
        <div style={{
          width: 220, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 8,
        }}>
          <div style={{
            background: cardBg, border: `1px solid ${border}`,
            borderRadius: 16, padding: 14, backdropFilter: 'blur(10px)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 10 }}>
              <MessageSquare size={14} style={{ color: '#7c3aed' }} />
              <span style={{ fontSize: 12, fontWeight: 700, color: txtMain }}>Tezkor savollar</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {(quickQs ?? [
                'Nechta sensor bor?', 'Qancha sensor oflayn?',
                'Aktiv ogohlantirishlar?', "O'rtacha harorat qancha?",
                'Qancha bino bor?', "So'nggi murojaatlar?",
                'Tizim holati qanday?',
              ]).map(q => (
                <button
                  key={q}
                  onClick={() => send(q)}
                  disabled={sendMutation.isPending}
                  style={{
                    width: '100%', textAlign: 'left', padding: '7px 10px',
                    background: dark ? 'rgba(255,255,255,0.03)' : 'rgba(30,58,95,0.03)',
                    border: `1px solid ${border}`, borderRadius: 8,
                    fontSize: 12, color: txtSub, cursor: 'pointer',
                    transition: 'all 0.15s',
                  }}
                  onMouseEnter={e => {
                    (e.currentTarget as HTMLButtonElement).style.background =
                      dark ? 'rgba(124,58,237,0.1)' : 'rgba(124,58,237,0.06)'
                    ;(e.currentTarget as HTMLButtonElement).style.color = '#7c3aed'
                  }}
                  onMouseLeave={e => {
                    (e.currentTarget as HTMLButtonElement).style.background =
                      dark ? 'rgba(255,255,255,0.03)' : 'rgba(30,58,95,0.03)'
                    ;(e.currentTarget as HTMLButtonElement).style.color = txtSub
                  }}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Info */}
          <div style={{
            background: dark ? 'rgba(124,58,237,0.08)' : '#faf5ff',
            border: `1px solid ${dark ? 'rgba(124,58,237,0.2)' : '#e9d5ff'}`,
            borderRadius: 12, padding: 12,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
              <Sparkles size={13} style={{ color: '#7c3aed' }} />
              <span style={{ fontSize: 11.5, fontWeight: 700, color: '#7c3aed' }}>
                Qanday ishlaydi?
              </span>
            </div>
            <p style={{ fontSize: 11, color: dark ? '#a78bfa' : '#6d28d9', lineHeight: 1.5, margin: 0 }}>
              Assistent tizimning real ma'lumotlari (sensorlar, binolar, ogohlantirishlar)
              asosida javob beradi. Tashqi AI API kerak emas.
            </p>
          </div>

          {/* Wifi dot */}
          <div style={{
            background: cardBg, border: `1px solid ${border}`, borderRadius: 12, padding: 12,
            display: 'flex', alignItems: 'center', gap: 8,
          }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#16a34a', flexShrink: 0,
              boxShadow: '0 0 0 3px rgba(22,163,74,0.2)', animation: 'pulse 2s infinite' }} />
            <span style={{ fontSize: 11.5, color: txtSub }}>Backend bilan ulangan</span>
          </div>
        </div>
      </div>

      {/* Quick question chips (mobile-style, below input) */}
      <div style={{ flexShrink: 0, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {['Tizim holati', 'Oflayn sensorlar', 'Kritik signallar', "Harorat qancha?", 'Binolar'].map(q => (
          <QuickBtn key={q} label={q} dark={dark} onClick={() => send(q)} />
        ))}
      </div>

      <style>{`
        @keyframes bounce {
          0%, 80%, 100% { transform: translateY(0); opacity: 0.5; }
          40% { transform: translateY(-6px); opacity: 1; }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>
    </div>
  )
}
