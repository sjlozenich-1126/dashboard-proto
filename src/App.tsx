import { useState } from 'react'
import { Header, IntegrationsPanel, AIAgentPanel, ProjectPanel } from './components'
import { cn } from './lib/cn'

export default function App() {
  const [leftOpen, setLeftOpen] = useState(true)
  const [rightOpen, setRightOpen] = useState(true)
  const [dark, setDark] = useState(true)

  return (
    <div className="h-full flex flex-col" style={{ colorScheme: dark ? 'dark' : 'light' }}>
      <Header
        dark={dark}
        setDark={setDark}
        leftOpen={leftOpen}
        setLeftOpen={setLeftOpen}
        rightOpen={rightOpen}
        setRightOpen={setRightOpen}
      />

      <div className="flex-1 flex overflow-hidden">
        {/* Left — Integrations */}
        <div
          className={cn(
            'transition-all duration-200 ease-out shrink-0 overflow-hidden',
            leftOpen ? 'w-64' : 'w-0'
          )}
        >
          <div className="w-64 h-full">
            <IntegrationsPanel />
          </div>
        </div>

        {/* Center — AI Agent */}
        <div className="flex-1 min-w-0">
          <AIAgentPanel />
        </div>

        {/* Right — Projects & Data */}
        <div
          className={cn(
            'transition-all duration-200 ease-out shrink-0 overflow-hidden',
            rightOpen ? 'w-72' : 'w-0'
          )}
        >
          <div className="w-72 h-full">
            <ProjectPanel />
          </div>
        </div>
      </div>
    </div>
  )
}
