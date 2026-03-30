import { useState } from 'react'
import Pomodoro from './components/Pomodoro'
import Tasks from './components/Tasks'
import Exercise from './components/Exercise'
import MealPlan from './components/MealPlan'

const TABS = [
  {
    id: 'pomodoro',
    label: 'Focus',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-6 h-6">
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </svg>
    ),
  },
  {
    id: 'tasks',
    label: 'Tasks',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-6 h-6">
        <path d="M9 11l3 3L22 4" />
        <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" />
      </svg>
    ),
  },
  {
    id: 'exercise',
    label: 'Exercise',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-6 h-6">
        <path d="M18 8h1a4 4 0 010 8h-1" />
        <path d="M2 8h16v9a4 4 0 01-4 4H6a4 4 0 01-4-4V8z" />
        <line x1="6" y1="1" x2="6" y2="4" />
        <line x1="10" y1="1" x2="10" y2="4" />
        <line x1="14" y1="1" x2="14" y2="4" />
      </svg>
    ),
  },
  {
    id: 'meals',
    label: 'Meals',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-6 h-6">
        <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 002-2V2" />
        <path d="M7 2v20" />
        <path d="M21 15V2a5 5 0 00-5 5v6c0 1.1.9 2 2 2h3zm0 0v7" />
      </svg>
    ),
  },
]

export default function App() {
  const [activeTab, setActiveTab] = useState('pomodoro')

  return (
    <div className="flex h-screen overflow-hidden bg-[#0f0f14]">
      {/* Sidebar */}
      <aside className="w-20 flex flex-col items-center py-6 gap-2 bg-[#13131f] border-r border-[#1e1e32] flex-shrink-0">
        {/* Logo */}
        <div className="mb-4 flex flex-col items-center">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-500/20">
            <svg viewBox="0 0 24 24" fill="white" className="w-5 h-5">
              <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
            </svg>
          </div>
        </div>

        {/* Nav items */}
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            title={tab.label}
            className={`
              w-14 h-14 rounded-xl flex flex-col items-center justify-center gap-1 transition-all duration-200 group
              ${activeTab === tab.id
                ? 'bg-violet-600/20 text-violet-400 shadow-inner'
                : 'text-slate-500 hover:text-slate-300 hover:bg-white/5'
              }
            `}
          >
            {tab.icon}
            <span className="text-[9px] font-medium uppercase tracking-wide">{tab.label}</span>
          </button>
        ))}
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-hidden">
        {activeTab === 'pomodoro' && <Pomodoro />}
        {activeTab === 'tasks' && <Tasks />}
        {activeTab === 'exercise' && <Exercise />}
        {activeTab === 'meals' && <MealPlan />}
      </main>
    </div>
  )
}
