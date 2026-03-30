import { useState, useMemo } from 'react'
import { format, startOfWeek, addDays, parseISO } from 'date-fns'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { generateId } from '../utils/uuid'

const MEAL_TYPES = ['Breakfast', 'Lunch', 'Dinner', 'Snacks']

const MEAL_ICONS = {
  Breakfast: '🌅',
  Lunch: '☀️',
  Dinner: '🌙',
  Snacks: '🍎',
}

const MEAL_COLORS = {
  Breakfast: 'border-amber-800/40 bg-amber-900/10',
  Lunch: 'border-orange-800/40 bg-orange-900/10',
  Dinner: 'border-indigo-800/40 bg-indigo-900/10',
  Snacks: 'border-teal-800/40 bg-teal-900/10',
}

function getWeekKey(date) {
  return format(startOfWeek(date, { weekStartsOn: 1 }), 'yyyy-MM-dd')
}

function getWeekDays(weekKey) {
  const start = parseISO(weekKey)
  return Array.from({ length: 7 }, (_, i) => {
    const d = addDays(start, i)
    return {
      date: d,
      key: format(d, 'yyyy-MM-dd'),
      label: format(d, 'EEE'),
      num: format(d, 'd'),
      isToday: format(d, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd'),
    }
  })
}

export default function MealPlan() {
  const [mealPlan, setMealPlan] = useLocalStorage('proactive_meal_plan', {})
  const [mealLog, setMealLog] = useLocalStorage('proactive_meal_log', [])
  const [calorieGoal, setCalorieGoal] = useLocalStorage('proactive_calorie_goal', 2000)
  const [tab, setTab] = useState('planner')
  const [weekKey, setWeekKey] = useState(getWeekKey(new Date()))
  const [logDate, setLogDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [editingCell, setEditingCell] = useState(null) // { day, meal }
  const [cellDraft, setCellDraft] = useState('')
  const [showLogForm, setShowLogForm] = useState(false)
  const [logDraft, setLogDraft] = useState({ meal: 'Breakfast', name: '', calories: '' })
  const [editingGoal, setEditingGoal] = useState(false)
  const [goalDraft, setGoalDraft] = useState(calorieGoal)

  const weekDays = useMemo(() => getWeekDays(weekKey), [weekKey])

  const getPlan = (dayKey, meal) => mealPlan[weekKey]?.[dayKey]?.[meal] || ''
  const setPlan = (dayKey, meal, value) => {
    setMealPlan((prev) => ({
      ...prev,
      [weekKey]: {
        ...prev[weekKey],
        [dayKey]: {
          ...prev[weekKey]?.[dayKey],
          [meal]: value,
        },
      },
    }))
  }

  const todayLog = useMemo(() => mealLog.filter((e) => e.date === logDate), [mealLog, logDate])
  const todayCalories = todayLog.reduce((s, e) => s + Number(e.calories || 0), 0)
  const caloriePercent = Math.min(100, Math.round((todayCalories / calorieGoal) * 100))

  const addLogEntry = () => {
    if (!logDraft.name.trim()) return
    setMealLog((prev) => [...prev, {
      id: generateId(),
      date: logDate,
      ...logDraft,
      calories: Number(logDraft.calories) || 0,
    }])
    setLogDraft({ meal: 'Breakfast', name: '', calories: '' })
    setShowLogForm(false)
  }

  const deleteLogEntry = (id) => {
    setMealLog((prev) => prev.filter((e) => e.id !== id))
  }

  const openCell = (dayKey, meal) => {
    setCellDraft(getPlan(dayKey, meal))
    setEditingCell({ day: dayKey, meal })
  }

  const saveCell = () => {
    if (editingCell) {
      setPlan(editingCell.day, editingCell.meal, cellDraft)
      setEditingCell(null)
    }
  }

  const prevWeek = () => {
    const d = parseISO(weekKey)
    setWeekKey(format(addDays(d, -7), 'yyyy-MM-dd'))
  }

  const nextWeek = () => {
    const d = parseISO(weekKey)
    setWeekKey(format(addDays(d, 7), 'yyyy-MM-dd'))
  }

  const todayWeekKey = getWeekKey(new Date())
  const isCurrentWeek = weekKey === todayWeekKey

  // Group today's log by meal type
  const logByMeal = useMemo(() => {
    const grouped = {}
    MEAL_TYPES.forEach((m) => { grouped[m] = [] })
    todayLog.forEach((e) => {
      if (grouped[e.meal]) grouped[e.meal].push(e)
      else grouped['Snacks'].push(e)
    })
    return grouped
  }, [todayLog])

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex-shrink-0 px-8 pt-8 pb-4">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Meal Plan</h1>
            <p className="text-slate-400 text-sm mt-0.5">Plan your nutrition, fuel your focus</p>
          </div>
          {tab === 'log' && (
            <button
              onClick={() => setShowLogForm(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors shadow-lg shadow-violet-500/20"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-4 h-4">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              Log Food
            </button>
          )}
        </div>

        {/* Tab switcher */}
        <div className="flex gap-1.5 mt-4 bg-[#1a1a2e] p-1.5 rounded-xl w-fit">
          {[
            { id: 'planner', label: '📅 Weekly Planner' },
            { id: 'log', label: '📝 Daily Log' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`
                px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200
                ${tab === t.id
                  ? 'bg-[#0f0f14] text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
                }
              `}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-8 pb-8">

        {/* ── WEEKLY PLANNER ── */}
        {tab === 'planner' && (
          <div>
            {/* Week nav */}
            <div className="flex items-center gap-3 mb-4">
              <button onClick={prevWeek}
                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
              <span className="text-sm font-medium text-slate-300">
                {format(parseISO(weekKey), 'MMM d')} – {format(addDays(parseISO(weekKey), 6), 'MMM d, yyyy')}
                {isCurrentWeek && <span className="ml-2 text-violet-400 text-xs">(This week)</span>}
              </span>
              <button onClick={nextWeek}
                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            </div>

            {/* Grid */}
            <div className="overflow-x-auto">
              <table className="w-full border-collapse min-w-[700px]">
                <thead>
                  <tr>
                    <th className="w-28 text-left pb-2 pr-3">
                      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Meal</span>
                    </th>
                    {weekDays.map((d) => (
                      <th key={d.key} className="pb-2 px-2">
                        <div className={`flex flex-col items-center py-1.5 px-2 rounded-lg ${d.isToday ? 'bg-violet-600/20' : ''}`}>
                          <span className={`text-[10px] font-semibold uppercase tracking-wide ${d.isToday ? 'text-violet-400' : 'text-slate-500'}`}>
                            {d.label}
                          </span>
                          <span className={`text-base font-bold ${d.isToday ? 'text-violet-300' : 'text-slate-300'}`}>{d.num}</span>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {MEAL_TYPES.map((meal) => (
                    <tr key={meal}>
                      <td className="py-1.5 pr-3">
                        <div className="flex items-center gap-2 text-sm text-slate-400 font-medium">
                          <span>{MEAL_ICONS[meal]}</span>
                          <span>{meal}</span>
                        </div>
                      </td>
                      {weekDays.map((d) => {
                        const val = getPlan(d.key, meal)
                        const isEditing = editingCell?.day === d.key && editingCell?.meal === meal
                        return (
                          <td key={d.key} className="py-1.5 px-2">
                            {isEditing ? (
                              <textarea
                                autoFocus
                                rows={2}
                                value={cellDraft}
                                onChange={(e) => setCellDraft(e.target.value)}
                                onBlur={saveCell}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); saveCell() }
                                  if (e.key === 'Escape') setEditingCell(null)
                                }}
                                className="w-full bg-[#0f0f14] border border-violet-500/60 rounded-lg px-2.5 py-1.5 text-white text-xs resize-none focus:outline-none"
                              />
                            ) : (
                              <button
                                onClick={() => openCell(d.key, meal)}
                                className={`
                                  w-full min-h-[52px] text-left rounded-lg border px-2.5 py-1.5 text-xs transition-all
                                  hover:border-violet-500/40 hover:bg-violet-600/5
                                  ${val
                                    ? `${MEAL_COLORS[meal]} text-slate-200`
                                    : 'border-[#1e1e32] bg-transparent text-slate-600 hover:text-slate-400'
                                  }
                                `}
                              >
                                {val || <span className="italic">+ Add</span>}
                              </button>
                            )}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── DAILY LOG ── */}
        {tab === 'log' && (
          <div>
            {/* Date selector + calorie goal */}
            <div className="flex items-center gap-4 mb-5 flex-wrap">
              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-500">Date:</label>
                <input
                  type="date"
                  value={logDate}
                  onChange={(e) => setLogDate(e.target.value)}
                  className="bg-[#13131f] border border-[#1e1e32] rounded-lg px-3 py-1.5 text-white text-sm focus:outline-none focus:border-violet-500 transition-colors [color-scheme:dark]"
                />
              </div>

              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-500">Daily Goal:</label>
                {editingGoal ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      value={goalDraft}
                      onChange={(e) => setGoalDraft(Number(e.target.value))}
                      className="w-20 bg-[#13131f] border border-violet-500/60 rounded-lg px-2 py-1 text-white text-sm focus:outline-none"
                    />
                    <button onClick={() => { setCalorieGoal(goalDraft); setEditingGoal(false) }}
                      className="px-2 py-1 rounded-lg bg-violet-600 text-white text-xs">Save</button>
                    <button onClick={() => setEditingGoal(false)}
                      className="px-2 py-1 rounded-lg bg-white/5 text-slate-400 text-xs">Cancel</button>
                  </div>
                ) : (
                  <button onClick={() => { setGoalDraft(calorieGoal); setEditingGoal(true) }}
                    className="text-sm font-semibold text-violet-400 hover:underline">
                    {calorieGoal} kcal
                  </button>
                )}
              </div>
            </div>

            {/* Calorie summary */}
            <div className="bg-[#13131f] border border-[#1e1e32] rounded-2xl p-5 mb-5">
              <div className="flex items-end justify-between mb-3">
                <div>
                  <p className="text-3xl font-bold text-white">{todayCalories}</p>
                  <p className="text-sm text-slate-500">of {calorieGoal} kcal</p>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-semibold ${todayCalories > calorieGoal ? 'text-red-400' : 'text-emerald-400'}`}>
                    {todayCalories > calorieGoal
                      ? `+${todayCalories - calorieGoal} over`
                      : `${calorieGoal - todayCalories} remaining`}
                  </p>
                  <p className="text-xs text-slate-500">{caloriePercent}% of goal</p>
                </div>
              </div>
              <div className="w-full bg-[#1e1e32] rounded-full h-2.5">
                <div
                  className={`h-2.5 rounded-full transition-all duration-500 ${
                    caloriePercent >= 100 ? 'bg-red-500' : caloriePercent >= 80 ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${caloriePercent}%` }}
                />
              </div>
            </div>

            {/* Meals by type */}
            <div className="flex flex-col gap-4">
              {MEAL_TYPES.map((meal) => {
                const entries = logByMeal[meal]
                const mealCals = entries.reduce((s, e) => s + Number(e.calories || 0), 0)
                return (
                  <div key={meal} className={`border rounded-xl overflow-hidden ${MEAL_COLORS[meal]}`}>
                    <div className="flex items-center justify-between px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{MEAL_ICONS[meal]}</span>
                        <span className="font-semibold text-sm text-white">{meal}</span>
                      </div>
                      {mealCals > 0 && (
                        <span className="text-xs text-slate-400 font-medium">{mealCals} kcal</span>
                      )}
                    </div>
                    {entries.length > 0 && (
                      <div className="px-4 pb-3 flex flex-col gap-1.5">
                        {entries.map((e) => (
                          <div key={e.id} className="flex items-center justify-between group">
                            <div className="flex items-center gap-2 flex-1 min-w-0">
                              <span className="text-slate-300 text-sm truncate">{e.name}</span>
                            </div>
                            <div className="flex items-center gap-3">
                              {e.calories > 0 && (
                                <span className="text-xs text-slate-500">{e.calories} kcal</span>
                              )}
                              <button
                                onClick={() => deleteLogEntry(e.id)}
                                className="opacity-0 group-hover:opacity-100 p-1 rounded text-slate-600 hover:text-red-400 transition-all"
                              >
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5">
                                  <line x1="18" y1="6" x2="6" y2="18" />
                                  <line x1="6" y1="6" x2="18" y2="18" />
                                </svg>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {entries.length === 0 && (
                      <p className="px-4 pb-3 text-xs text-slate-600 italic">Nothing logged yet</p>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* Log Food modal */}
      {showLogForm && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50"
          onClick={() => setShowLogForm(false)}>
          <div className="bg-[#1a1a2e] border border-[#2a2a45] rounded-2xl p-6 w-full max-w-sm shadow-2xl mx-4"
            onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-white mb-5">Log Food</h2>

            <div className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Meal</label>
                <div className="flex gap-1.5 flex-wrap">
                  {MEAL_TYPES.map((m) => (
                    <button
                      key={m}
                      onClick={() => setLogDraft((p) => ({ ...p, meal: m }))}
                      className={`
                        flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all border
                        ${logDraft.meal === m
                          ? 'bg-violet-600/20 border-violet-500/40 text-violet-300'
                          : 'bg-white/5 border-transparent text-slate-400 hover:bg-white/10'
                        }
                      `}
                    >
                      {MEAL_ICONS[m]} {m}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Food Name *</label>
                <input
                  autoFocus
                  type="text"
                  placeholder="e.g. Oatmeal with banana..."
                  value={logDraft.name}
                  onChange={(e) => setLogDraft((p) => ({ ...p, name: e.target.value }))}
                  className="w-full bg-[#0f0f14] border border-[#2a2a45] rounded-xl px-4 py-2.5 text-white text-sm placeholder:text-slate-600 focus:outline-none focus:border-violet-500 transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Calories (optional)</label>
                <input
                  type="number"
                  min={0}
                  placeholder="e.g. 350"
                  value={logDraft.calories}
                  onChange={(e) => setLogDraft((p) => ({ ...p, calories: e.target.value }))}
                  className="w-full bg-[#0f0f14] border border-[#2a2a45] rounded-xl px-4 py-2.5 text-white text-sm placeholder:text-slate-600 focus:outline-none focus:border-violet-500 transition-colors"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowLogForm(false)}
                className="flex-1 py-2.5 rounded-xl bg-white/5 text-slate-300 hover:bg-white/10 transition-colors text-sm font-medium">
                Cancel
              </button>
              <button
                onClick={addLogEntry}
                disabled={!logDraft.name.trim()}
                className="flex-1 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed text-white transition-colors text-sm font-medium"
              >
                Add Food
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
