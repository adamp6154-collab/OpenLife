import { useState } from 'react'
import type { Task } from './profiles'

type Priority = NonNullable<Task['priority']>

type Props = {
  tasks: Task[]
  onChange: (tasks: Task[]) => void
}

const priorities: Record<Priority, string> = {
  low: 'Faible',
  normal: 'Normale',
  high: 'Haute',
  urgent: 'Urgente',
}

const categories = [
  'Personnel',
  'Famille',
  'Travail',
  'Administration',
  'Études',
  'Entreprise',
  'Autre',
]

function dateKey(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function isLate(task: Task) {
  if (!task.date || task.done) return false

  const deadline = new Date(
    `${task.date}T${task.time || '23:59'}`
  )

  return deadline.getTime() < Date.now()
}

function emptyForm() {
  return {
    title: '',
    description: '',
    date: '',
    time: '',
    priority: 'normal' as Priority,
    category: 'Personnel',
  }
}

export default function Organisation({
  tasks,
  onChange,
}: Props) {
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [selectedDate, setSelectedDate] = useState('')
  const [month, setMonth] = useState(() => new Date())

  const today = dateKey(new Date())

  const year = month.getFullYear()
  const monthIndex = month.getMonth()

  const firstDay = new Date(year, monthIndex, 1)
  const offset = (firstDay.getDay() + 6) % 7

  const daysInMonth = new Date(
    year, monthIndex + 1, 0
  ).getDate()

  const pending = tasks.filter(task => !task.done).length
  const completed = tasks.filter(task => task.done).length
  const overdue = tasks.filter(isLate).length

  const visibleTasks = tasks.filter(task => {
    if (
      search &&
      !`${task.title} ${task.description || ''}`
        .toLowerCase()
        .includes(search.toLowerCase())
    ) return false

    if (selectedDate && task.date !== selectedDate) return false

    if (filter === 'pending') return !task.done
    if (filter === 'completed') return task.done
    if (filter === 'overdue') return isLate(task)

    return true
  })

  function changeMonth(direction: number) {
    setMonth(new Date(year, monthIndex + direction, 1))
  }

  function cancelEdit() {
    setEditingId(null)
    setForm(emptyForm())
  }

  function saveTask() {
    if (!form.title.trim()) return

    const data = {
      ...form,
      title: form.title.trim(),
      time: form.date ? form.time : '',
    }

    if (editingId) {
      onChange(tasks.map(task =>
        task.id === editingId
          ? { ...task, ...data }
          : task
      ))
    } else {
      onChange([
        ...tasks,
        {
          ...data,
          id: crypto.randomUUID(),
          done: false,
          createdAt: new Date().toISOString(),
        },
      ])
    }

    cancelEdit()
  }

  function editTask(task: Task) {
    setEditingId(task.id)

    setForm({
      title: task.title,
      description: task.description || '',
      date: task.date || '',
      time: task.time || '',
      priority: task.priority || 'normal',
      category: task.category || 'Personnel',
    })
  }

  function toggleTask(id: string) {
    onChange(tasks.map(task =>
      task.id === id
        ? {
            ...task,
            done: !task.done,
            completedAt: !task.done
              ? new Date().toISOString()
              : undefined,
          }
        : task
    ))
  }

  function deleteTask(id: string) {
    if (!window.confirm('Supprimer cette tâche ?')) return

    onChange(tasks.filter(task => task.id !== id))

    if (editingId === id) cancelEdit()
  }

  return (
    <div className="organisation">

      <section className="statistics">
        <article>
          <span>Tâches à réaliser</span>
          <strong>{pending}</strong>
        </article>

        <article>
          <span>Tâches en retard</span>
          <strong className="overdue-number">{overdue}</strong>
        </article>

        <article>
          <span>Tâches terminées</span>
          <strong>{completed}</strong>
        </article>
      </section>

      <section className="calendar-panel">
        <div className="calendar-header">
          <button
            onClick={() => changeMonth(-1)}
            aria-label="Mois précédent"
          >
            ‹
          </button>

          <h2>
            {month.toLocaleDateString('fr-FR', {
              month: 'long',
              year: 'numeric',
            })}
          </h2>

          <button
            onClick={() => changeMonth(1)}
            aria-label="Mois suivant"
          >
            ›
          </button>
        </div>

        <div className="calendar-grid">

          {['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']
            .map(day => (
              <div className="calendar-weekday" key={day}>
                {day}
              </div>
            ))
          }

          {Array.from({ length: offset }, (_, i) => (
            <div key={`empty-${i}`} />
          ))}

          {Array.from({ length: daysInMonth }, (_, i) => {
            const day = i + 1
            const date = dateKey(
              new Date(year, monthIndex, day)
            )

            const count = tasks.filter(
              task => task.date === date && !task.done
            ).length

            return (
              <button
                key={date}
                className={[
                  'calendar-day',
                  date === today ? 'today' : '',
                  date === selectedDate ? 'selected' : '',
                ].join(' ')}
                aria-pressed={date === selectedDate}
                aria-label={`${date}, ${count} tâches à réaliser`}
                onClick={() => setSelectedDate(
                  selectedDate === date ? '' : date
                )}
              >
                <span>{day}</span>

                {count > 0 && (
                  <small className="calendar-count">
                    {count}
                  </small>
                )}
              </button>
            )
          })}
        </div>

        <button
          className="today-button"
          onClick={() => {
            setMonth(new Date())
            setSelectedDate('')
          }}
        >
          Aujourd'hui
        </button>
      </section>

      <section className="task-editor">
        <h2>
          {editingId ? 'Modifier une tâche' : 'Nouvelle tâche'}
        </h2>

        <form
          className="advanced-task-form"
          onSubmit={event => {
            event.preventDefault()
            saveTask()
          }}
        >
          <label>
            Intitulé
            <input
              required
              value={form.title}
              onChange={event => setForm({
                ...form,
                title: event.target.value,
              })}
              placeholder="Que devez-vous faire ?"
            />
          </label>

          <label>
            Description
            <textarea
              value={form.description}
              onChange={event => setForm({
                ...form,
                description: event.target.value,
              })}
              placeholder="Informations complémentaires"
            />
          </label>

          <div className="form-grid">
            <label>
              Date limite
              <input
                type="date"
                value={form.date}
                onChange={event => setForm({
                  ...form,
                  date: event.target.value,
                })}
              />
            </label>

            <label>
              Heure limite
              <input
                type="time"
                disabled={!form.date}
                value={form.time}
                onChange={event => setForm({
                  ...form,
                  time: event.target.value,
                })}
              />
            </label>

            <label>
              Priorité
              <select
                value={form.priority}
                onChange={event => setForm({
                  ...form,
                  priority: event.target.value as Priority,
                })}
              >
                {Object.entries(priorities).map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Catégorie
              <select
                value={form.category}
                onChange={event => setForm({
                  ...form,
                  category: event.target.value,
                })}
              >
                {categories.map(category => (
                  <option key={category}>{category}</option>
                ))}
              </select>
            </label>
          </div>

          <button type="submit">
            {editingId ? 'Enregistrer' : 'Ajouter la tâche'}
          </button>

          {editingId && (
            <button type="button" onClick={cancelEdit}>
              Annuler
            </button>
          )}
        </form>
      </section>

      <section className="task-list-panel">
        <h2>Mes tâches ({visibleTasks.length})</h2>

        <div className="task-filters">
          <input
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder="Rechercher une tâche"
            aria-label="Rechercher une tâche"
          />

          <select
            value={filter}
            onChange={event => setFilter(event.target.value)}
            aria-label="Filtrer les tâches"
          >
            <option value="all">Toutes</option>
            <option value="pending">En cours</option>
            <option value="completed">Terminées</option>
            <option value="overdue">En retard</option>
          </select>
        </div>

        {selectedDate && (
          <button onClick={() => setSelectedDate('')}>
            Retirer le filtre de date : {selectedDate}
          </button>
        )}

        {visibleTasks.length === 0 && (
          <p>Aucune tâche à afficher.</p>
        )}

        {visibleTasks.map(task => (
          <article
            className={`advanced-task ${isLate(task) ? 'late' : ''}`}
            key={task.id}
          >
            <label>
              <input
                type="checkbox"
                checked={task.done}
                onChange={() => toggleTask(task.id)}
              />

              <strong style={{
                textDecoration: task.done ? 'line-through' : 'none'
              }}>
                {task.title}
              </strong>
            </label>

            <p>{task.description}</p>

            <div className="task-metadata">
              <span className={`priority ${task.priority || 'normal'}`}>
                {priorities[task.priority || 'normal']}
              </span>

              <span>{task.category || 'Personnel'}</span>

              {task.date && (
                <span>
                  📅 {task.date} {task.time}
                </span>
              )}

              {isLate(task) && (
                <span className="late-badge">En retard</span>
              )}
            </div>

            <div className="task-actions">
              <button onClick={() => editTask(task)}>
                Modifier
              </button>

              <button onClick={() => deleteTask(task.id)}>
                Supprimer
              </button>
            </div>
          </article>
        ))}
      </section>

    </div>
  )
}
