import { Settings, Sun, Moon, PanelLeftClose, PanelRightClose, Share2, Sparkles } from 'lucide-react'

type HeaderProps = {
  dark: boolean
  setDark: (v: boolean) => void
  leftOpen: boolean
  setLeftOpen: (v: boolean) => void
  rightOpen: boolean
  setRightOpen: (v: boolean) => void
}

export function Header({
  dark,
  setDark,
  leftOpen,
  setLeftOpen,
  rightOpen,
  setRightOpen,
}: HeaderProps) {
  return (
    <header className="h-12 flex items-center justify-between px-4 border-b border-[var(--border)] bg-[var(--bg-elevated)] shrink-0">
      <div className="flex items-center gap-3">
        <button
          onClick={() => setLeftOpen(!leftOpen)}
          className="p-1.5 rounded-md hover:bg-white/5 text-[var(--text-muted)]"
          title="Toggle integrations"
        >
          <PanelLeftClose className="w-4 h-4" />
        </button>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold text-sm tracking-tight">Nexus</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 font-medium">
            AI Workspace
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
        <span className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 pulse-dot" />
          3 online · Live sync
        </span>
      </div>

      <div className="flex items-center gap-1">
        <button
          className="p-1.5 rounded-md hover:bg-white/5 text-[var(--text-muted)]"
          title="Share"
        >
          <Share2 className="w-4 h-4" />
        </button>
        <button
          onClick={() => setDark(!dark)}
          className="p-1.5 rounded-md hover:bg-white/5 text-[var(--text-muted)]"
        >
          {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
        <button
          onClick={() => setRightOpen(!rightOpen)}
          className="p-1.5 rounded-md hover:bg-white/5 text-[var(--text-muted)]"
          title="Toggle project panel"
        >
          <PanelRightClose className="w-4 h-4" />
        </button>
        <button className="p-1.5 rounded-md hover:bg-white/5 text-[var(--text-muted)]">
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </header>
  )
}
