import { useState, useMemo } from 'react'
import { format, isPast, isToday, parseISO, isTomorrow } from 'date-fns'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { generateId } from '../utils/uuid'

const PRIORITIES = ['High', 'Medium', 'Low']

const PRIORITY_COLORS = {
  High: { dot: 'bg-red-500', badge: 'bg-red-900/30 text-red-400 border-red-800/30', border: 'border-l-red-500' },
  Medium: { dot: 'bg-amber-400', badge: 'bg-amber-900/30 text-amber-400 border-amber-800/30', border: 'border-l-amber-400' },
  Low: { dot: 'bg-slate-500', badge: 'bg-slate-800/60 text-slate-400 border-slate-700/30', border: 'border-l-slate-500' },
}

const FILTERS = ['All', 'Active', 'Overdue', 'Completed']

function dueDateLabel(dateStr) {
  if (!dateStr) return null
  const d = parseISO(dateStr)
  if (isToday(d)) return { label: 'Today', color: 'text-amber-400' }
  if (isTomorrow(d)) return { label: 'Tomorrow', color: 'text-sky-400' }
  if (isPast(d)) return { label: format(d, 'MMM d'), color: 'text-red-400' }
  return { label: format(d, 'MMM d'), color: 'text-slate-400' }
}

function isOverdue(task) {
  if (task.completed || !task.dueDate) return false
  return isPast(parseISO(task.dueDate)) && !isToday(parseISO(task.dueDate))
}

function newTask() {
  return {
    id: generateId(),
    title: '',
    dueDate: '',
    priority: 'Medium',
    notes: '',
    completed: false,
    createdAt: new Date().toISOString(),
  }
}

export default function Tasks() {
  const [tasks, setTasks] = useLocalStorage('proactive_tasks', [])
  const [filter, setFilter] = useState('All')
  const [showForm, setShowForm] = useState(false)
  const [editingTask, setEditingTask] = useState(null)
  const [draft, setDraft] = useState(newTask())

  const openAdd = () => {
    setDraft(newTask())
    setEditingTask(null)
    setShowForm(true)
  }

  const openEdit = (task) => {
    setDraft({ ...task })
    setEditingTask(task.id)
    setShowForm(true)
  }

  const saveTask = () => {
    if (!draft.title.trim()) return
    if (editingTask) {
      setTasks((prev) => prev.map((t) => (t.id === editingTask ? draft : t)))
    } else {
      setTasks((prev) => [...prev, { ...draft, id: generateId() }])
    }
    setShowForm(false)
  }

  const deleteTask = (id) => {
    setTasks((prev) => prev.filter((t) => t.id !== id))
  }

  const toggleComplete = (id) => {
    setTasks((prev) => prev.map((t) => t.id === id ? { ...t, completed: !t.completed } : t))
  }

  const filtered = useMemo(() => {
    let list = [...tasks]
    if (filter === 'Active') list = list.filter((t) => !t.completed)
    if (filter === 'Completed') list = list.filter((t) => t.completed)
    if (filter === 'Overdue') list = list.filter(isOverdue)

    return list.sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1
      const pOrder = { High: 0, Medium: 1, Low: 2 }
      if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate)
      if (a.dueDate) return -1
      if (b.dueDate) return 1
      return pOrder[a.priority] - pOrder[b.priority]
    })
  }, [tasks, filter])

  const counts = useMemo(() => ({
    active: tasks.filter((t) => !t.completed).length,
    overdue: tasks.filter(isOverdue).length,
    completed: tasks.filter((t) => t.completed).length,
  }), [tasks])

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex-shrink-0 px-8 pt-8 pb-4">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Tasks</h1>
            <p className="text-slate-400 text-sm mt-0.5">
              {counts.active} active · {counts.overdue > 0 && <span className="text-red-400">{counts.overdue} overdue · </span>}
              {counts.completed} done
            </p>
          </div>
          <button
            onClick={openAdd}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors shadow-lg shadow-violet-500/20"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-4 h-4">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Add Task
          </button>
        </div>

        {/* Filters */}
        <div className="flex gap-1.5 mt-4">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`
                px-3 py-1.5 rounded-lg text-xs font-medium transition-all
                ${filter === f
                  ? 'bg-violet-600/20 text-violet-400 border border-violet-500/30'
                  : 'text-slate-500 hover:text-slate-300 border border-transparent hover:border-white/5'
                }
              `}
            >
              {f}
              {f === 'Overdue' && counts.overdue > 0 && (
                <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-red-500/20 text-red-400 text-[10px]">
                  {counts.overdue}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Task list */}
      <div className="flex-1 overflow-y-auto px-8 pb-8">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-slate-500">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-12 h-12 mb-3 opacity-30">
              <path d="M9 11l3 3L22 4" />
              <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" />
            </svg>
            <p className="text-sm">
              {filter === 'All' ? 'No tasks yet. Add your first task!' : `No ${filter.toLowerCase()} tasks.`}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2 mt-2">
            {filtered.map((task) => {
              const overdue = isOverdue(task)
              const pc = PRIORITY_COLORS[task.priority]
              const due = dueDateLabel(task.dueDate)
              return (
                <div
                  key={task.id}
                  className={`
                    group flex items-start gap-4 p-4 rounded-xl border-l-2
                    bg-[#13131f] border border-[#1e1e32] transition-all duration-200
                    hover:border-[#2a2a45]
                    ${task.completed ? 'opacity-50 border-l-slate-700' : pc.border}
                    ${overdue ? 'bg-red-950/10' : ''}
                  `}
                >
                  {/* Checkbox */}
                  <button
                    onClick={() => toggleComplete(task.id)}
                    className={`
                      mt-0.5 w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-all
                      ${task.completed
                        ? 'bg-violet-600 border-violet-600'
                        : 'border-slate-600 hover:border-violet-500'
                      }
                    `}
                  >
                    {task.completed && (
                      <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" className="w-3 h-3">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )}
                  </button>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <p className={`font-medium text-sm leading-snug ${task.completed ? 'line-through text-slate-500' : 'text-white'}`}>
                      {task.title}
                    </p>
                    {task.notes && (
                      <p className="text-xs text-slate-500 mt-0.5 truncate">{task.notes}</p>
                    )}
                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                      <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${pc.badge}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${pc.dot}`} />
                        {task.priority}
                      </span>
                      {due && (
                        <span className={`text-xs ${overdue && !task.completed ? 'text-red-400 font-semibold' : due.color}`}>
                          {overdue && !task.completed ? '⚠ ' : ''}
                          {due.label}
                          {task.dueDate && task.dueDate.includes('T') && (
                            <span className="ml-1 opacity-70">{format(parseISO(task.dueDate), 'h:mm a')}</span>
                          )}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => openEdit(task)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-slate-200 hover:bg-white/5 transition-colors"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5">
                        <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                        <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                      </svg>
                    </button>
                    <button
                      onClick={() => deleteTask(task.id)}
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
              )
            })}
          </div>
        )}
      </div>

      {/* Add/Edit modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50"
          onClick={() => setShowForm(false)}>
          <div className="bg-[#1a1a2e] border border-[#2a2a45] rounded-2xl p-6 w-full max-w-md shadow-2xl mx-4"
            onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-white mb-5">
              {editingTask ? 'Edit Task' : 'New Task'}
            </h2>

            <div className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Title *</label>
                <input
                  autoFocus
                  type="text"
                  placeholder="What needs to be done?"
                  value={draft.title}
                  onChange={(e) => setDraft((p) => ({ ...p, title: e.target.value }))}
                  onKeyDown={(e) => e.key === 'Enter' && saveTask()}
                  className="w-full bg-[#0f0f14] border border-[#2a2a45] rounded-xl px-4 py-2.5 text-white text-sm placeholder:text-slate-600 focus:outline-none focus:border-violet-500 transition-colors"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">Due Date & Time</label>
                  <input
                    type="datetime-local"
                    value={draft.dueDate}
                    onChange={(e) => setDraft((p) => ({ ...p, dueDate: e.target.value }))}
                    className="w-full bg-[#0f0f14] border border-[#2a2a45] rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-violet-500 transition-colors [color-scheme:dark]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">Priority</label>
                  <div className="flex gap-1">
                    {PRIORITIES.map((p) => (
                      <button
                        key={p}
                        onClick={() => setDraft((prev) => ({ ...prev, priority: p }))}
                        className={`
                          flex-1 py-2 rounded-xl text-xs font-semibold transition-all
                          ${draft.priority === p
                            ? p === 'High' ? 'bg-red-600 text-white'
                              : p === 'Medium' ? 'bg-amber-500 text-black'
                              : 'bg-slate-600 text-white'
                            : 'bg-white/5 text-slate-400 hover:bg-white/10'
                          }
                        `}
                      >
                        {p[0]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Notes</label>
                <textarea
                  rows={2}
                  placeholder="Optional notes..."
                  value={draft.notes}
                  onChange={(e) => setDraft((p) => ({ ...p, notes: e.target.value }))}
                  className="w-full bg-[#0f0f14] border border-[#2a2a45] rounded-xl px-4 py-2.5 text-white text-sm placeholder:text-slate-600 focus:outline-none focus:border-violet-500 transition-colors resize-none"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowForm(false)}
                className="flex-1 py-2.5 rounded-xl bg-white/5 text-slate-300 hover:bg-white/10 transition-colors text-sm font-medium">
                Cancel
              </button>
              <button
                onClick={saveTask}
                disabled={!draft.title.trim()}
                className="flex-1 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed text-white transition-colors text-sm font-medium"
              >
                {editingTask ? 'Save Changes' : 'Add Task'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
