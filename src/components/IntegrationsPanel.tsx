import { useState } from 'react'
import {
  HardDrive,
  Folder,
  FileText,
  Search,
  Plus,
  MoreHorizontal,
  Link2,
  RefreshCw,
  File,
  Image as ImageIcon,
} from 'lucide-react'
import { MOCK_DRIVE } from '../data/mockData'
import type { DriveItem } from '../types'

function DriveIcon({ type }: { type: DriveItem['type'] }) {
  if (type === 'folder') return <Folder className="w-4 h-4 text-amber-400" />
  if (type === 'sheet') return <FileText className="w-4 h-4 text-emerald-400" />
  if (type === 'image') return <ImageIcon className="w-4 h-4 text-purple-400" />
  return <File className="w-4 h-4 text-blue-400" />
}

export function IntegrationsPanel() {
  const [query, setQuery] = useState('')
  const filtered = MOCK_DRIVE.filter((i) =>
    i.name.toLowerCase().includes(query.toLowerCase())
  )

  return (
    <div className="flex flex-col h-full bg-[var(--bg-panel)] border-r border-[var(--border)]">
      <div className="p-3 border-b border-[var(--border)]">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
          Integrations
        </h2>
        <div className="flex flex-col gap-1.5">
          <button className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg bg-blue-500/10 border border-blue-500/30 text-sm hover:bg-blue-500/15 transition">
            <HardDrive className="w-4 h-4 text-blue-400" />
            <span className="flex-1 text-left">Google Drive</span>
            <span className="text-[10px] text-emerald-400 font-medium">Connected</span>
          </button>
          <button className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-white/5 text-sm text-[var(--text-muted)] transition">
            <Link2 className="w-4 h-4" />
            <span className="flex-1 text-left">Notion</span>
            <span className="text-[10px]">Connect</span>
          </button>
          <button className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-white/5 text-sm text-[var(--text-muted)] transition">
            <Link2 className="w-4 h-4" />
            <span className="flex-1 text-left">GitHub</span>
            <span className="text-[10px]">Connect</span>
          </button>
        </div>
      </div>

      <div className="p-3 border-b border-[var(--border)]">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--text-muted)]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Drive…"
            className="w-full pl-8 pr-3 py-1.5 text-sm rounded-md bg-[var(--bg)] border border-[var(--border)] focus:outline-none focus:border-blue-500 placeholder:text-[var(--text-muted)]"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        <div className="flex items-center justify-between px-2 mb-1.5">
          <span className="text-[11px] font-medium text-[var(--text-muted)]">My Drive</span>
          <button className="p-1 rounded hover:bg-white/5">
            <Plus className="w-3.5 h-3.5 text-[var(--text-muted)]" />
          </button>
        </div>
        {filtered.map((item) => (
          <button
            key={item.id}
            className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-md hover:bg-white/5 text-left group transition"
          >
            <DriveIcon type={item.type} />
            <div className="flex-1 min-w-0">
              <div className="text-sm truncate">{item.name}</div>
              <div className="text-[10px] text-[var(--text-muted)]">
                {item.modified}
                {item.size ? ` · ${item.size}` : ''}
              </div>
            </div>
            <MoreHorizontal className="w-3.5 h-3.5 text-[var(--text-muted)] opacity-0 group-hover:opacity-100" />
          </button>
        ))}
      </div>

      <div className="p-3 border-t border-[var(--border)] text-[10px] text-[var(--text-muted)]">
        <div className="flex items-center gap-1.5">
          <RefreshCw className="w-3 h-3" />
          Last synced 12s ago
        </div>
      </div>
    </div>
  )
}
