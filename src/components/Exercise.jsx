import { useState, useMemo } from 'react'
import { format, parseISO, subDays, isToday } from 'date-fns'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { generateId } from '../utils/uuid'

const EXERCISE_TYPES = ['Cardio', 'Strength', 'Flexibility', 'Sport', 'Other']

const TYPE_COLORS = {
  Cardio: 'bg-rose-900/30 text-rose-400 border-rose-800/30',
  Strength: 'bg-orange-900/30 text-orange-400 border-orange-800/30',
  Flexibility: 'bg-teal-900/30 text-teal-400 border-teal-800/30',
  Sport: 'bg-sky-900/30 text-sky-400 border-sky-800/30',
  Other: 'bg-slate-800/60 text-slate-400 border-slate-700/30',
}

const TYPE_ICONS = {
  Cardio: '🏃',
  Strength: '💪',
  Flexibility: '🧘',
  Sport: '⚽',
  Other: '🏋️',
}

function newEntry(dateStr) {
  return {
    id: generateId(),
    date: dateStr,
    name: '',
    type: 'Strength',
    duration: 30,
    notes: '',
  }
}

function calcStreak(exercises) {
  let streak = 0
  const today = format(new Date(), 'yyyy-MM-dd')
  const activeDates = new Set(exercises.map((e) => e.date))
  if (!activeDates.has(today)) {
    const yesterday = format(subDays(new Date(), 1), 'yyyy-MM-dd')
    if (!activeDates.has(yesterday)) return 0
  }
  let d = activeDates.has(today) ? new Date() : subDays(new Date(), 1)
  while (activeDates.has(format(d, 'yyyy-MM-dd'))) {
    streak++
    d = subDays(d, 1)
  }
  return streak
}

export default function Exercise() {
  const [exercises, setExercises] = useLocalStorage('proactive_exercises', [])
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [draft, setDraft] = useState(newEntry(selectedDate))

  const streak = useMemo(() => calcStreak(exercises), [exercises])
  const todayEntries = exercises.filter((e) => e.date === selectedDate)
  const totalDuration = todayEntries.reduce((s, e) => s + Number(e.duration), 0)

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = subDays(new Date(), 6 - i)
    const key = format(d, 'yyyy-MM-dd')
    return {
      key,
      label: format(d, 'EEE'),
      num: format(d, 'd'),
      isToday: isToday(d),
      hasActivity: exercises.some((e) => e.date === key),
    }
  })

  const openAdd = () => {
    setDraft(newEntry(selectedDate))
    setEditingId(null)
    setShowForm(true)
  }

  const openEdit = (entry) => {
    setDraft({ ...entry })
    setEditingId(entry.id)
    setShowForm(true)
  }

  const save = () => {
    if (!draft.name.trim()) return
    if (editingId) {
      setExercises((prev) => prev.map((e) => (e.id === editingId ? draft : e)))
    } else {
      setExercises((prev) => [...prev, { ...draft, id: generateId() }])
    }
    setShowForm(false)
  }

  const deleteEntry = (id) => {
    setExercises((prev) => prev.filter((e) => e.id !== id))
  }

  const selectDay = (key) => {
    setSelectedDate(key)
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex-shrink-0 px-8 pt-8 pb-4">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Exercise</h1>
            <p className="text-slate-400 text-sm mt-0.5">Stay consistent, stay fit</p>
          </div>
          <button
            onClick={openAdd}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors shadow-lg shadow-violet-500/20"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-4 h-4">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Log Workout
          </button>
        </div>

        {/* Stats row */}
        <div className="flex gap-3 mt-4">
          <div className="flex items-center gap-3 bg-[#13131f] border border-[#1e1e32] rounded-xl px-4 py-3 flex-1">
            <div className="text-2xl">🔥</div>
            <div>
              <p className="text-xl font-bold text-white">{streak}</p>
              <p className="text-xs text-slate-500">Day streak</p>
            </div>
          </div>
          <div className="flex items-center gap-3 bg-[#13131f] border border-[#1e1e32] rounded-xl px-4 py-3 flex-1">
            <div className="text-2xl">⏱</div>
            <div>
              <p className="text-xl font-bold text-white">{totalDuration}</p>
              <p className="text-xs text-slate-500">Min today</p>
            </div>
          </div>
          <div className="flex items-center gap-3 bg-[#13131f] border border-[#1e1e32] rounded-xl px-4 py-3 flex-1">
            <div className="text-2xl">📋</div>
            <div>
              <p className="text-xl font-bold text-white">{todayEntries.length}</p>
              <p className="text-xs text-slate-500">
                {selectedDate === format(new Date(), 'yyyy-MM-dd') ? "Today's" : 'Day'} workouts
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Week strip */}
      <div className="flex-shrink-0 px-8 mb-4">
        <div className="flex gap-2">
          {weekDays.map((d) => (
            <button
              key={d.key}
              onClick={() => selectDay(d.key)}
              className={`
                flex-1 flex flex-col items-center py-2.5 rounded-xl border transition-all duration-200
                ${selectedDate === d.key
                  ? 'bg-violet-600/20 border-violet-500/40 text-violet-300'
                  : 'bg-[#13131f] border-[#1e1e32] text-slate-500 hover:border-[#2a2a45] hover:text-slate-300'
                }
              `}
            >
              <span className="text-[10px] font-medium uppercase tracking-wide">{d.label}</span>
              <span className={`text-base font-bold mt-0.5 ${d.isToday ? 'text-violet-400' : ''}`}>{d.num}</span>
              <div className={`w-1.5 h-1.5 rounded-full mt-1 ${d.hasActivity ? 'bg-emerald-400' : 'bg-transparent'}`} />
            </button>
          ))}
        </div>
      </div>

      {/* Entry list */}
      <div className="flex-1 overflow-y-auto px-8 pb-8">
        <h3 className="text-sm font-semibold text-slate-400 mb-3">
          {selectedDate === format(new Date(), 'yyyy-MM-dd')
            ? "Today's Workouts"
            : format(parseISO(selectedDate), 'EEEE, MMM d')}
        </h3>

        {todayEntries.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 text-slate-500">
            <span className="text-4xl mb-3">🏋️</span>
            <p className="text-sm">No workouts logged for this day.</p>
            {selectedDate === format(new Date(), 'yyyy-MM-dd') && (
              <button onClick={openAdd} className="mt-3 text-violet-400 text-sm hover:underline">
                Log your first workout →
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {todayEntries.map((entry) => (
              <div
                key={entry.id}
                className="group flex items-center gap-4 p-4 bg-[#13131f] border border-[#1e1e32] rounded-xl hover:border-[#2a2a45] transition-all"
              >
                <div className="text-2xl w-10 flex-shrink-0 flex items-center justify-center">
                  {TYPE_ICONS[entry.type]}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-white text-sm">{entry.name}</p>
                  <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${TYPE_COLORS[entry.type]}`}>
                      {entry.type}
                    </span>
                    <span className="text-xs text-slate-400">
                      {entry.duration} min
                    </span>
                    {entry.notes && (
                      <span className="text-xs text-slate-600 truncate max-w-xs">{entry.notes}</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => openEdit(entry)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-200 hover:bg-white/5 transition-colors"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5">
                      <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                      <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                    </svg>
                  </button>
                  <button
                    onClick={() => deleteEntry(entry.id)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5">
                      <polyline points="3 6 5 6 21 6" />
                      <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
                      <path d="M10 11v6M14 11v6" />
                      <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Form modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50"
          onClick={() => setShowForm(false)}>
          <div className="bg-[#1a1a2e] border border-[#2a2a45] rounded-2xl p-6 w-full max-w-md shadow-2xl mx-4"
            onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-white mb-5">
              {editingId ? 'Edit Workout' : 'Log Workout'}
            </h2>

            <div className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Exercise Name *</label>
                <input
                  autoFocus
                  type="text"
                  placeholder="e.g. Running, Push-ups, Yoga..."
                  value={draft.name}
                  onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
                  className="w-full bg-[#0f0f14] border border-[#2a2a45] rounded-xl px-4 py-2.5 text-white text-sm placeholder:text-slate-600 focus:outline-none focus:border-violet-500 transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Type</label>
                <div className="flex gap-1.5 flex-wrap">
                  {EXERCISE_TYPES.map((t) => (
                    <button
                      key={t}
                      onClick={() => setDraft((p) => ({ ...p, type: t }))}
                      className={`
                        px-3 py-1.5 rounded-lg text-xs font-medium transition-all border
                        ${draft.type === t
                          ? TYPE_COLORS[t]
                          : 'bg-white/5 text-slate-400 border-transparent hover:bg-white/10'
                        }
                      `}
                    >
                      {TYPE_ICONS[t]} {t}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  Duration: <span className="text-white font-semibold">{draft.duration} min</span>
                </label>
                <input
                  type="range"
                  min={5}
                  max={180}
                  step={5}
                  value={draft.duration}
                  onChange={(e) => setDraft((p) => ({ ...p, duration: Number(e.target.value) }))}
                  className="w-full accent-violet-500"
                />
                <div className="flex justify-between text-[10px] text-slate-600 mt-1">
                  <span>5 min</span>
                  <span>3 hours</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Date</label>
                <input
                  type="date"
                  value={draft.date}
                  onChange={(e) => setDraft((p) => ({ ...p, date: e.target.value }))}
                  className="w-full bg-[#0f0f14] border border-[#2a2a45] rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-violet-500 transition-colors [color-scheme:dark]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Notes</label>
                <input
                  type="text"
                  placeholder="Sets, reps, intensity..."
                  value={draft.notes}
                  onChange={(e) => setDraft((p) => ({ ...p, notes: e.target.value }))}
                  className="w-full bg-[#0f0f14] border border-[#2a2a45] rounded-xl px-4 py-2.5 text-white text-sm placeholder:text-slate-600 focus:outline-none focus:border-violet-500 transition-colors"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowForm(false)}
                className="flex-1 py-2.5 rounded-xl bg-white/5 text-slate-300 hover:bg-white/10 transition-colors text-sm font-medium">
                Cancel
              </button>
              <button
                onClick={save}
                disabled={!draft.name.trim()}
                className="flex-1 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed text-white transition-colors text-sm font-medium"
              >
                {editingId ? 'Save Changes' : 'Log Workout'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
