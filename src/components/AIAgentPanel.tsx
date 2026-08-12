import { useState, useRef, useEffect } from 'react'
import {
  Bot,
  Send,
  Paperclip,
  Search,
  Code2,
  Lightbulb,
  Target,
  Users,
  Layers,
  FolderOpen,
} from 'lucide-react'
import { cn } from '../lib/cn'
import type { Message } from '../types'

const AGENT_TOOLS = [
  { icon: Search, label: 'Research', desc: 'Web & Drive search' },
  { icon: Code2, label: 'Code', desc: 'Generate & edit' },
  { icon: Lightbulb, label: 'Plan', desc: 'Break down goals' },
  { icon: Target, label: 'Organize', desc: 'Structure projects' },
  { icon: Users, label: 'Collaborate', desc: 'Share & invite' },
  { icon: Layers, label: 'Build', desc: 'Scaffold apps' },
]

const MOCK_REPLIES = [
  "I've broken this into 4 tasks and added them to the board on the right. I also found related files in Drive — want me to attach the Product Specs folder?",
  "Here's a suggested architecture:\n\n1. **Frontend** — React + realtime presence\n2. **Agent layer** — tool-calling with Drive + code tools\n3. **Sync** — Supabase Realtime or Firebase\n\nShall I scaffold the project structure?",
  "Research complete. Top constraints from your Q3 Roadmap.docx: auth must support SSO, and the agent needs offline-capable context. I can draft the PRD section now.",
]

export function AIAgentPanel() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content:
        "Hi — I'm your project agent. I can research, plan, code, organize tasks, and pull context from Google Drive. What are we building today?",
      timestamp: new Date(),
    },
  ])
  const [input, setInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  const send = () => {
    if (!input.trim()) return
    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date(),
    }
    setMessages((prev) => [...prev, userMsg])
    setInput('')
    setIsTyping(true)

    setTimeout(() => {
      const reply: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: MOCK_REPLIES[Math.floor(Math.random() * MOCK_REPLIES.length)],
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, reply])
      setIsTyping(false)
    }, 1200 + Math.random() * 800)
  }

  return (
    <div className="flex flex-col h-full bg-[var(--bg)]">
      {/* Context bar */}
      <div className="px-4 py-2 border-b border-[var(--border)] flex items-center gap-2 flex-wrap bg-[var(--bg-elevated)]">
        <span className="text-[11px] text-[var(--text-muted)] uppercase tracking-wider font-medium">
          Project context
        </span>
        <span className="text-xs px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-300 border border-purple-500/30">
          Nexus Dashboard
        </span>
        <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-300 border border-blue-500/30 flex items-center gap-1">
          <FolderOpen className="w-3 h-3" /> Product Specs
        </span>
        <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
          6 tasks
        </span>
      </div>

      {/* Tools strip */}
      <div className="px-3 py-2 border-b border-[var(--border)] flex gap-1.5 overflow-x-auto">
        {AGENT_TOOLS.map((t) => (
          <button
            key={t.label}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs bg-[var(--bg-panel)] border border-[var(--border)] hover:border-blue-500/50 hover:bg-blue-500/5 transition shrink-0"
          >
            <t.icon className="w-3.5 h-3.5 text-blue-400" />
            {t.label}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((m) => (
          <div
            key={m.id}
            className={cn(
              'flex gap-3 animate-fade-in',
              m.role === 'user' ? 'justify-end' : 'justify-start'
            )}
          >
            {m.role === 'assistant' && (
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shrink-0 mt-0.5">
                <Bot className="w-4 h-4 text-white" />
              </div>
            )}
            <div
              className={cn(
                'max-w-[75%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap',
                m.role === 'user'
                  ? 'bg-blue-600 text-white rounded-br-md'
                  : 'bg-[var(--bg-panel)] border border-[var(--border)] rounded-bl-md'
              )}
            >
              {m.content}
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex gap-3">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4 text-white" />
            </div>
            <div className="bg-[var(--bg-panel)] border border-[var(--border)] rounded-2xl rounded-bl-md px-4 py-3 flex gap-1 items-center">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--text-muted)] pulse-dot" />
              <span
                className="w-1.5 h-1.5 rounded-full bg-[var(--text-muted)] pulse-dot"
                style={{ animationDelay: '0.2s' }}
              />
              <span
                className="w-1.5 h-1.5 rounded-full bg-[var(--text-muted)] pulse-dot"
                style={{ animationDelay: '0.4s' }}
              />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="p-3 border-t border-[var(--border)] bg-[var(--bg-elevated)]">
        <div className="flex items-end gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] focus-within:border-blue-500/60 transition">
          <button className="p-2.5 text-[var(--text-muted)] hover:text-[var(--text)]">
            <Paperclip className="w-4 h-4" />
          </button>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                send()
              }
            }}
            placeholder="Ask the agent to research, plan, code, or organize…"
            rows={1}
            className="flex-1 resize-none bg-transparent py-2.5 text-sm focus:outline-none placeholder:text-[var(--text-muted)] max-h-32"
          />
          <button
            onClick={send}
            disabled={!input.trim()}
            className="p-2.5 text-blue-400 hover:text-blue-300 disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
        <div className="mt-1.5 text-[10px] text-[var(--text-muted)] text-center">
          Agent can read Drive files · update tasks · generate code · research the web
        </div>
      </div>
    </div>
  )
}
