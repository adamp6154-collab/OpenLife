import { useEffect, useState } from 'react'
import './App.css'

const modules = [
  { id: 'organisation', icon: '📅', name: 'Organisation', description: 'Agenda, tâches et rappels' },
  { id: 'famille', icon: '👪', name: 'Famille', description: 'Organisation du foyer' },
  { id: 'finances', icon: '💳', name: 'Finances', description: 'Budget, revenus et dépenses' },
  { id: 'administration', icon: '🏛️', name: 'Administration', description: 'Démarches et obligations' },
  { id: 'professionnel', icon: '💼', name: 'Vie professionnelle', description: 'Carrière et compétences' },
  { id: 'entreprise', icon: '🏢', name: 'Entrepreneuriat', description: 'Gestion de votre activité' },
  { id: 'apprentissage', icon: '🎓', name: 'Apprentissage', description: 'Connaissances et autonomie' },
  { id: 'equilibre', icon: '🌿', name: 'Équilibre de vie', description: 'Habitudes et temps personnel' },
  { id: 'documents', icon: '📁', name: 'Documents', description: 'Classement et archivage' },
  { id: 'projets', icon: '🎯', name: 'Projets', description: 'Objectifs et réalisations' },
  { id: 'parcours', icon: '🧭', name: 'Parcours de vie', description: 'Accompagnement au quotidien' },
  { id: 'extensions', icon: '🧩', name: 'Extensions', description: 'Modules communautaires' },
]

type Task = {
  id: string
  title: string
  done: boolean
}

function App() {
  const [page, setPage] = useState('home')
  const [taskName, setTaskName] = useState('')
  const [tasks, setTasks] = useState<Task[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('openlife-tasks') || '[]')
    } catch {
      return []
    }
  })

  useEffect(() => {
    localStorage.setItem('openlife-tasks', JSON.stringify(tasks))
  }, [tasks])

  const selected = modules.find(module => module.id === page)
  const completed = tasks.filter(task => task.done).length

  function addTask() {
    if (!taskName.trim()) return

    setTasks(previous => [
      ...previous,
      {
        id: crypto.randomUUID(),
        title: taskName.trim(),
        done: false,
      },
    ])

    setTaskName('')
  }

  return (
    <div className="openlife">
      <aside className="sidebar">
        <div className="brand">
          <span className="logo">◈</span>
          <div>
            <strong>OpenLife</strong>
            <small>Votre espace de vie</small>
          </div>
        </div>

        <nav className="navigation">
          <button
            className={page === 'home' ? 'active' : ''}
            onClick={() => setPage('home')}
          >
            🏠 Tableau de bord
          </button>

          {modules.map(module => (
            <button
              key={module.id}
              className={page === module.id ? 'active' : ''}
              onClick={() => setPage(module.id)}
            >
              {module.icon} {module.name}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          OpenLife v0.1.0
          <small>Libre et open source</small>
        </div>
      </aside>

      <main className="workspace">
        <header className="topbar">
          <span>Espace personnel</span>
          <span>
            {new Date().toLocaleDateString('fr-FR')}
          </span>
        </header>

        {page === 'home' ? (
          <>
            <section className="welcome">
              <h1>Bienvenue dans OpenLife</h1>
              <p>Organisez votre quotidien, à votre rythme.</p>
            </section>

            <section className="statistics">
              <article>
                <span>Modules disponibles dans le menu</span>
                <strong>{modules.length}</strong>
              </article>
              <article>
                <span>Tâches à réaliser</span>
                <strong>{tasks.length - completed}</strong>
              </article>
              <article>
                <span>Tâches terminées</span>
                <strong>{completed}</strong>
              </article>
            </section>

            <h2>Mes espaces</h2>

            <section className="module-grid">
              {modules.map(module => (
                <button
                  className="module-card"
                  key={module.id}
                  onClick={() => setPage(module.id)}
                >
                  <span className="module-icon">{module.icon}</span>
                  <h3>{module.name}</h3>
                  <p>{module.description}</p>
                </button>
              ))}
            </section>
          </>
        ) : (
          <section className="module-page">
            <h1>{selected?.icon} {selected?.name}</h1>
            <p>{selected?.description}</p>

            {page === 'organisation' ? (
              <>
                <h2>Mes tâches</h2>

                <form onSubmit={event => {
                  event.preventDefault()
                  addTask()
                }}>
                  <input
                    value={taskName}
                    onChange={event => setTaskName(event.target.value)}
                    placeholder="Nouvelle tâche"
                    aria-label="Nouvelle tâche"
                    required
                  />
                  <button type="submit">Ajouter</button>
                </form>

                {tasks.length === 0 && (
                  <p>Aucune tâche pour le moment.</p>
                )}

                {tasks.map(task => (
                  <div className="task" key={task.id}>
                    <label>
                      <input
                        type="checkbox"
                        checked={task.done}
                        onChange={() => setTasks(previous =>
                          previous.map(item =>
                            item.id === task.id
                              ? { ...item, done: !item.done }
                              : item
                          )
                        )}
                      />
                      <span style={{
                        textDecoration: task.done ? 'line-through' : 'none'
                      }}>
                        {task.title}
                      </span>
                    </label>

                    <button onClick={() => setTasks(previous =>
                      previous.filter(item => item.id !== task.id)
                    )}>
                      Supprimer
                    </button>
                  </div>
                ))}
              </>
            ) : (
              <div className="development">
                <h2>Module en développement</h2>
                <p>Les fonctionnalités de cet espace seront intégrées progressivement.</p>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  )
}

export default App
