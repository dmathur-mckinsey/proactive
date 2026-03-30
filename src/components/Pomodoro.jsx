import { useState, useCallback, useEffect } from 'react'
import { format } from 'date-fns'
import { useTimer } from '../hooks/useTimer'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { playFocusComplete, playBreakComplete, resumeAudioContext } from '../utils/audio'

const MODES = [
  { id: 'focus', label: 'Focus', defaultMins: 25, color: 'violet' },
  { id: 'short', label: 'Short Break', defaultMins: 5, color: 'emerald' },
  { id: 'long', label: 'Long Break', defaultMins: 15, color: 'sky' },
]

const COLOR_MAP = {
  violet: {
    ring: '#7c3aed',
    ringBg: '#2e1065',
    text: 'text-violet-400',
    btn: 'bg-violet-600 hover:bg-violet-500',
    badge: 'bg-violet-900/40 text-violet-300',
    glow: 'shadow-violet-500/30',
  },
  emerald: {
    ring: '#059669',
    ringBg: '#022c22',
    text: 'text-emerald-400',
    btn: 'bg-emerald-600 hover:bg-emerald-500',
    badge: 'bg-emerald-900/40 text-emerald-300',
    glow: 'shadow-emerald-500/30',
  },
  sky: {
    ring: '#0284c7',
    ringBg: '#082f49',
    text: 'text-sky-400',
    btn: 'bg-sky-600 hover:bg-sky-500',
    badge: 'bg-sky-900/40 text-sky-300',
    glow: 'shadow-sky-500/30',
  },
}

const RADIUS = 110
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

function pad(n) {
  return String(n).padStart(2, '0')
}

export default function Pomodoro() {
  const [settings, setSettings] = useLocalStorage('proactive_pomodoro_settings', {
    focusMins: 25,
    shortBreakMins: 5,
    longBreakMins: 15,
  })
  const [sessions, setSessions] = useLocalStorage('proactive_pomodoro_sessions', {})
  const [modeId, setModeId] = useState('focus')
  const [showSettings, setShowSettings] = useState(false)
  const [draftSettings, setDraftSettings] = useState(settings)

  const today = format(new Date(), 'yyyy-MM-dd')
  const todaySessions = sessions[today] || 0

  const getModeSeconds = useCallback((id) => {
    if (id === 'focus') return settings.focusMins * 60
    if (id === 'short') return settings.shortBreakMins * 60
    return settings.longBreakMins * 60
  }, [settings])

  const currentMode = MODES.find((m) => m.id === modeId)
  const colors = COLOR_MAP[currentMode.color]

  const handleComplete = useCallback(() => {
    if (modeId === 'focus') {
      playFocusComplete()
      setSessions((prev) => ({
        ...prev,
        [today]: (prev[today] || 0) + 1,
      }))
    } else {
      playBreakComplete()
    }
    if (Notification.permission === 'granted') {
      new Notification('Proactive', {
        body: modeId === 'focus' ? '🎯 Focus session complete! Take a break.' : '⚡ Break over. Time to focus!',
        icon: '/favicon.ico',
      })
    }
  }, [modeId, today, setSessions])

  const totalSeconds = getModeSeconds(modeId)
  const { secondsLeft, isRunning, toggle, reset } = useTimer(totalSeconds, handleComplete)

  const mins = Math.floor(secondsLeft / 60)
  const secs = secondsLeft % 60
  const progress = (totalSeconds - secondsLeft) / totalSeconds
  const strokeDashoffset = CIRCUMFERENCE * (1 - progress)

  const switchMode = (id) => {
    setModeId(id)
  }

  const handleStart = () => {
    resumeAudioContext()
    if (Notification.permission === 'default') {
      Notification.requestPermission()
    }
    toggle()
  }

  const saveSettings = () => {
    setSettings(draftSettings)
    setShowSettings(false)
  }

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - 6 + i)
    return {
      label: format(d, 'EEE'),
      key: format(d, 'yyyy-MM-dd'),
      isToday: format(d, 'yyyy-MM-dd') === today,
    }
  })

  return (
    <div className="h-full overflow-y-auto flex flex-col items-center justify-start py-10 px-6 gap-8">
      {/* Header */}
      <div className="w-full max-w-lg flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Pomodoro Timer</h1>
          <p className="text-slate-400 text-sm mt-0.5">Stay focused, one session at a time</p>
        </div>
        <button
          onClick={() => { setDraftSettings(settings); setShowSettings(true) }}
          className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
          </svg>
        </button>
      </div>

      {/* Mode selector */}
      <div className="flex gap-2 bg-[#1a1a2e] p-1.5 rounded-xl">
        {MODES.map((m) => (
          <button
            key={m.id}
            onClick={() => switchMode(m.id)}
            className={`
              px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200
              ${modeId === m.id
                ? `bg-[#0f0f14] text-white shadow`
                : 'text-slate-400 hover:text-slate-200'
              }
            `}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Timer ring */}
      <div className={`relative flex items-center justify-center rounded-full shadow-2xl ${colors.glow}`}
        style={{ width: 280, height: 280 }}>
        <svg width="280" height="280" viewBox="0 0 280 280" className="absolute top-0 left-0 -rotate-90">
          <circle
            cx="140" cy="140" r={RADIUS}
            fill="none"
            stroke={colors.ringBg}
            strokeWidth="12"
          />
          <circle
            cx="140" cy="140" r={RADIUS}
            fill="none"
            stroke={colors.ring}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={strokeDashoffset}
            style={{ transition: 'stroke-dashoffset 1s linear' }}
          />
        </svg>
        <div className="flex flex-col items-center z-10">
          <span className="text-6xl font-bold text-white tracking-tight tabular-nums">
            {pad(mins)}:{pad(secs)}
          </span>
          <span className={`text-sm font-medium mt-1 ${colors.text}`}>
            {isRunning ? 'In progress...' : secondsLeft === totalSeconds ? 'Ready' : 'Paused'}
          </span>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-4">
        <button
          onClick={reset}
          className="w-12 h-12 rounded-full bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-all flex items-center justify-center"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
            <polyline points="1 4 1 10 7 10" />
            <path d="M3.51 15a9 9 0 102.13-9.36L1 10" />
          </svg>
        </button>

        <button
          onClick={handleStart}
          className={`
            w-20 h-20 rounded-full ${colors.btn} text-white font-semibold text-lg
            shadow-lg transition-all duration-200 flex items-center justify-center
            active:scale-95
          `}
        >
          {isRunning ? (
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8">
              <rect x="6" y="4" width="4" height="16" rx="1" />
              <rect x="14" y="4" width="4" height="16" rx="1" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8 ml-1">
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
          )}
        </button>

        <div className={`w-12 h-12 rounded-full flex items-center justify-center ${colors.badge} text-xs font-bold`}>
          {todaySessions}
          <br />
        </div>
      </div>

      <p className="text-slate-500 text-sm -mt-2">
        {todaySessions === 0
          ? 'No focus sessions yet today'
          : `${todaySessions} focus session${todaySessions > 1 ? 's' : ''} completed today`}
      </p>

      {/* Weekly activity */}
      <div className="w-full max-w-lg bg-[#13131f] border border-[#1e1e32] rounded-2xl p-5">
        <h3 className="text-sm font-semibold text-slate-300 mb-4">Weekly Focus Sessions</h3>
        <div className="flex justify-between gap-2">
          {weekDays.map((d) => {
            const count = sessions[d.key] || 0
            return (
              <div key={d.key} className="flex flex-col items-center gap-2 flex-1">
                <div className="flex flex-col gap-1">
                  {Array.from({ length: Math.min(count, 8) }).map((_, i) => (
                    <div key={i} className="w-5 h-1.5 rounded-full bg-violet-500" />
                  ))}
                  {count === 0 && <div className="w-5 h-1.5 rounded-full bg-white/5" />}
                </div>
                <span className={`text-xs ${d.isToday ? 'text-violet-400 font-semibold' : 'text-slate-500'}`}>
                  {d.label}
                </span>
                <span className="text-[10px] text-slate-600">{count > 0 ? count : ''}</span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Settings modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50"
          onClick={() => setShowSettings(false)}>
          <div className="bg-[#1a1a2e] border border-[#2a2a45] rounded-2xl p-6 w-80 shadow-2xl"
            onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-white mb-5">Timer Settings</h2>
            {[
              { key: 'focusMins', label: 'Focus (minutes)', min: 1, max: 90 },
              { key: 'shortBreakMins', label: 'Short Break (minutes)', min: 1, max: 30 },
              { key: 'longBreakMins', label: 'Long Break (minutes)', min: 1, max: 60 },
            ].map(({ key, label, min, max }) => (
              <div key={key} className="mb-4">
                <label className="block text-sm text-slate-400 mb-1">{label}</label>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={min}
                    max={max}
                    value={draftSettings[key]}
                    onChange={(e) => setDraftSettings((p) => ({ ...p, [key]: Number(e.target.value) }))}
                    className="flex-1 accent-violet-500"
                  />
                  <span className="text-white font-semibold w-8 text-center">{draftSettings[key]}</span>
                </div>
              </div>
            ))}
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowSettings(false)}
                className="flex-1 py-2.5 rounded-xl bg-white/5 text-slate-300 hover:bg-white/10 transition-colors text-sm font-medium">
                Cancel
              </button>
              <button onClick={saveSettings}
                className="flex-1 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white transition-colors text-sm font-medium">
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
