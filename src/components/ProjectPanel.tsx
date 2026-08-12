import { useState } from 'react'
import {
  LayoutGrid,
  BarChart3,
  CheckCircle2,
  Circle,
  Clock,
  Plus,
} from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
} from 'recharts'
import { cn } from '../lib/cn'
import { MOCK_TASKS, CHART_DATA } from '../data/mockData'
import type { Task } from '../types'

export function ProjectPanel() {
  const [tasks, setTasks] = useState(MOCK_TASKS)
  const [view, setView] = useState<'board' | 'chart'>('board')

  const columns = [
    { key: 'todo' as const, label: 'To Do', color: 'text-[var(--text-muted)]' },
    { key: 'in-progress' as const, label: 'In Progress', color: 'text-amber-400' },
    { key: 'done' as const, label: 'Done', color: 'text-emerald-400' },
  ]

  const priorityColor = (p: Task['priority']) =>
    p === 'high'
      ? 'bg-red-500/20 text-red-300'
      : p === 'med'
        ? 'bg-amber-500/20 text-amber-300'
        : 'bg-slate-500/20 text-slate-300'

  const cycleStatus = (id: string) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t
        const next =
          t.status === 'todo'
            ? 'in-progress'
            : t.status === 'in-progress'
              ? 'done'
              : 'todo'
        return { ...t, status: next }
      })
    )
  }

  return (
    <div className="flex flex-col h-full bg-[var(--bg-panel)] border-l border-[var(--border)]">
      <div className="p-3 border-b border-[var(--border)] flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Projects & Data
        </h2>
        <div className="flex gap-1">
          <button
            onClick={() => setView('board')}
            className={cn(
              'p-1.5 rounded-md',
              view === 'board'
                ? 'bg-white/10 text-white'
                : 'text-[var(--text-muted)] hover:bg-white/5'
            )}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setView('chart')}
            className={cn(
              'p-1.5 rounded-md',
              view === 'chart'
                ? 'bg-white/10 text-white'
                : 'text-[var(--text-muted)] hover:bg-white/5'
            )}
          >
            <BarChart3 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {view === 'board' ? (
        <div className="flex-1 overflow-y-auto p-3 space-y-4">
          {columns.map((col) => (
            <div key={col.key}>
              <div
                className={cn(
                  'text-[11px] font-semibold uppercase tracking-wider mb-2 flex items-center gap-1.5',
                  col.color
                )}
              >
                {col.key === 'done' ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : col.key === 'in-progress' ? (
                  <Clock className="w-3.5 h-3.5" />
                ) : (
                  <Circle className="w-3.5 h-3.5" />
                )}
                {col.label}
                <span className="text-[var(--text-muted)] font-normal">
                  ({tasks.filter((t) => t.status === col.key).length})
                </span>
              </div>
              <div className="space-y-1.5">
                {tasks
                  .filter((t) => t.status === col.key)
                  .map((t) => (
                    <button
                      key={t.id}
                      onClick={() => cycleStatus(t.id)}
                      className="w-full text-left px-2.5 py-2 rounded-lg bg-[var(--bg)] border border-[var(--border)] hover:border-blue-500/40 transition group"
                    >
                      <div className="text-sm leading-snug">{t.title}</div>
                      <div className="mt-1.5 flex items-center gap-1.5">
                        <span
                          className={cn(
                            'text-[10px] px-1.5 py-0.5 rounded font-medium',
                            priorityColor(t.priority)
                          )}
                        >
                          {t.priority}
                        </span>
                      </div>
                    </button>
                  ))}
              </div>
            </div>
          ))}
          <button className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg border border-dashed border-[var(--border)] text-xs text-[var(--text-muted)] hover:border-blue-500/50 hover:text-blue-300 transition">
            <Plus className="w-3.5 h-3.5" /> Add task
          </button>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-3 space-y-4">
          <div>
            <h3 className="text-xs font-medium text-[var(--text-muted)] mb-2">
              Weekly velocity
            </h3>
            <div className="h-40 rounded-lg bg-[var(--bg)] border border-[var(--border)] p-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={CHART_DATA}>
                  <defs>
                    <linearGradient id="colorTasks" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#58a6ff" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#58a6ff" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#30363d" />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: '#8b949e', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#8b949e', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    width={24}
                  />
                  <Tooltip
                    contentStyle={{
                      background: '#1c2128',
                      border: '1px solid #30363d',
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="tasks"
                    stroke="#58a6ff"
                    fill="url(#colorTasks)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div>
            <h3 className="text-xs font-medium text-[var(--text-muted)] mb-2">
              Commits vs tasks
            </h3>
            <div className="h-40 rounded-lg bg-[var(--bg)] border border-[var(--border)] p-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={CHART_DATA}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#30363d" />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: '#8b949e', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#8b949e', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    width={24}
                  />
                  <Tooltip
                    contentStyle={{
                      background: '#1c2128',
                      border: '1px solid #30363d',
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="tasks" fill="#58a6ff" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="commits" fill="#a371f7" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg bg-[var(--bg)] border border-[var(--border)] p-3">
              <div className="text-[10px] text-[var(--text-muted)] uppercase">
                Done this week
              </div>
              <div className="text-xl font-semibold mt-0.5 text-emerald-400">12</div>
            </div>
            <div className="rounded-lg bg-[var(--bg)] border border-[var(--border)] p-3">
              <div className="text-[10px] text-[var(--text-muted)] uppercase">Open</div>
              <div className="text-xl font-semibold mt-0.5 text-amber-400">4</div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
