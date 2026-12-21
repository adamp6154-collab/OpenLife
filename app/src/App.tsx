import { useEffect, useState } from 'react'
import {
  roles,
  createProfile,
  loadWorkspace,
  saveWorkspace,
} from './profiles'
import type { Profile, Role } from './profiles'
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

const moduleIds = modules.map(module => module.id)

function App() {
  const [workspace, setWorkspace] = useState(
    () => loadWorkspace(moduleIds)
  )

  const [page, setPage] = useState('home')
  const [taskName, setTaskName] = useState('')
  const [profileName, setProfileName] = useState('')
  const [selectedRoles, setSelectedRoles] = useState<Role[]>([])
  const [selectedModules, setSelectedModules] = useState<string[]>(moduleIds)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [storageError, setStorageError] = useState(false)

  const profile = workspace.profiles.find(
    item => item.id === workspace.activeProfileId
  ) || workspace.profiles[0]

  const activeModules = modules.filter(
    module => profile.modules.includes(module.id)
  )

  const selected = activeModules.find(module => module.id === page)
  const tasks = profile.tasks
  const completed = tasks.filter(task => task.done).length

  useEffect(() => {
    try {
      saveWorkspace(workspace)
      setStorageError(false)
    } catch {
      setStorageError(true)
    }
  }, [workspace])

  function updateProfile(
    update: (current: Profile) => Profile
  ) {
    setWorkspace(previous => ({
      ...previous,
      profiles: previous.profiles.map(item =>
        item.id === profile.id ? update(item) : item
      ),
    }))
  }

  function switchProfile(id: string) {
    setWorkspace(previous => ({
      ...previous,
      activeProfileId: id,
    }))
    setTaskName('')
    setPage('home')
  }

  function resetForm() {
    setEditingId(null)
    setProfileName('')
    setSelectedRoles([])
    setSelectedModules(moduleIds)
  }

  function editProfile(item: Profile) {
    setEditingId(item.id)
    setProfileName(item.name)
    setSelectedRoles([...item.roles])
    setSelectedModules([...item.modules])
    setPage('profiles')
  }

  function toggleRole(role: Role) {
    setSelectedRoles(previous =>
      previous.includes(role)
        ? previous.filter(item => item !== role)
        : [...previous, role]
    )
  }

  function toggleModule(id: string) {
    setSelectedModules(previous =>
      previous.includes(id)
        ? previous.filter(item => item !== id)
        : [...previous, id]
    )
  }

  function registerProfile() {
    if (!profileName.trim()) return

    if (editingId) {
      setWorkspace(previous => ({
        ...previous,
        profiles: previous.profiles.map(item =>
          item.id === editingId
            ? {
                ...item,
                name: profileName.trim(),
                roles: selectedRoles,
                modules: selectedModules,
              }
            : item
        ),
      }))
    } else {
      const newProfile = createProfile(
        profileName,
        selectedRoles,
        selectedModules
      )

      setWorkspace(previous => ({
        activeProfileId: newProfile.id,
        profiles: [...previous.profiles, newProfile],
      }))
    }

    resetForm()
  }

  function deleteProfile(id: string) {
    if (workspace.profiles.length <= 1) return

    if (!window.confirm(
      'Supprimer définitivement ce profil et ses tâches ?'
    )) return

    setWorkspace(previous => {
      const remaining = previous.profiles.filter(
        item => item.id !== id
      )

      return {
        profiles: remaining,
        activeProfileId:
          previous.activeProfileId === id
            ? remaining[0].id
            : previous.activeProfileId,
      }
    })

    if (editingId === id) resetForm()
  }

  function addTask() {
    if (!taskName.trim()) return

    const title = taskName.trim()

    updateProfile(current => ({
      ...current,
      tasks: [
        ...current.tasks,
        {
          id: crypto.randomUUID(),
          title,
          done: false,
        },
      ],
    }))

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

        <div className="profile-switch">
          <label htmlFor="active-profile">Profil actif</label>

          <select
            id="active-profile"
            value={profile.id}
            onChange={event => switchProfile(event.target.value)}
          >
            {workspace.profiles.map(item => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </div>

        <nav className="navigation">
          <button
            className={page === 'home' ? 'active' : ''}
            onClick={() => setPage('home')}
          >
            🏠 Tableau de bord
          </button>

          {activeModules.map(module => (
            <button
              key={module.id}
              className={page === module.id ? 'active' : ''}
              onClick={() => setPage(module.id)}
            >
              {module.icon} {module.name}
            </button>
          ))}

          <button
            className={page === 'profiles' ? 'active' : ''}
            onClick={() => setPage('profiles')}
          >
            ⚙️ Gestion des profils
          </button>
        </nav>

        <div className="sidebar-footer">
          OpenLife v0.2.0
          <small>Libre et open source</small>
        </div>
      </aside>

      <main className="workspace">
        <header className="topbar">
          <span>{profile.name}</span>
          <span>
            {new Date().toLocaleDateString('fr-FR')}
          </span>
        </header>

        {storageError && (
          <p role="alert">
            Attention : les données ne peuvent pas être sauvegardées.
          </p>
        )}

        {page === 'home' ? (
          <>
            <section className="welcome">
              <h1>Bienvenue, {profile.name}</h1>
              <p>Votre espace personnel OpenLife.</p>

              <div className="role-badges">
                {profile.roles.map(role => (
                  <span key={role}>{role}</span>
                ))}
              </div>
            </section>

            <section className="statistics">
              <article>
                <span>Modules activés</span>
                <strong>{activeModules.length}</strong>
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
              {activeModules.map(module => (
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

            {activeModules.length === 0 && (
              <p>
                Activez vos modules dans la gestion des profils.
              </p>
            )}
          </>
        ) : page === 'profiles' ? (
          <section className="module-page profiles-page">
            <h1>Gestion des profils</h1>
            <p>Personnalisez les espaces de chaque utilisateur.</p>

            <h2>Mes profils</h2>

            <div className="profiles-grid">
              {workspace.profiles.map(item => (
                <article className="profile-card" key={item.id}>
                  <div className="avatar">
                    {item.name.charAt(0).toUpperCase()}
                  </div>

                  <h3>{item.name}</h3>

                  <p>
                    {item.roles.join(' · ') || 'Profil général'}
                  </p>

                  <p>{item.modules.length} modules activés</p>

                  <div className="profile-actions">
                    <button onClick={() => switchProfile(item.id)}>
                      Utiliser
                    </button>

                    <button onClick={() => editProfile(item)}>
                      Modifier
                    </button>

                    <button
                      disabled={workspace.profiles.length <= 1}
                      onClick={() => deleteProfile(item.id)}
                    >
                      Supprimer
                    </button>
                  </div>
                </article>
              ))}
            </div>

            <h2>
              {editingId ? 'Modifier le profil' : 'Créer un profil'}
            </h2>

            <form
              className="profile-form"
              onSubmit={event => {
                event.preventDefault()
                registerProfile()
              }}
            >
              <label htmlFor="profile-name">Nom du profil</label>

              <input
                id="profile-name"
                value={profileName}
                onChange={event => setProfileName(event.target.value)}
                placeholder="Exemple : Pierre"
                required
                maxLength={60}
              />

              <h3>Choisir les rôles</h3>

              <div className="choice-grid">
                {roles.map(role => (
                  <label className="choice-card" key={role}>
                    <input
                      type="checkbox"
                      checked={selectedRoles.includes(role)}
                      onChange={() => toggleRole(role)}
                    />
                    {role}
                  </label>
                ))}
              </div>

              <h3>Modules à activer</h3>

              <div className="choice-grid">
                {modules.map(module => (
                  <label className="choice-card" key={module.id}>
                    <input
                      type="checkbox"
                      checked={selectedModules.includes(module.id)}
                      onChange={() => toggleModule(module.id)}
                    />
                    {module.icon} {module.name}
                  </label>
                ))}
              </div>

              <div className="profile-actions">
                <button type="submit">
                  {editingId ? 'Enregistrer' : 'Créer le profil'}
                </button>

                {editingId && (
                  <button type="button" onClick={resetForm}>
                    Annuler
                  </button>
                )}
              </div>
            </form>
          </section>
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
                        onChange={() => updateProfile(current => ({
                          ...current,
                          tasks: current.tasks.map(item =>
                            item.id === task.id
                              ? { ...item, done: !item.done }
                              : item
                          ),
                        }))}
                      />

                      <span style={{
                        textDecoration: task.done
                          ? 'line-through'
                          : 'none'
                      }}>
                        {task.title}
                      </span>
                    </label>

                    <button onClick={() => updateProfile(current => ({
                      ...current,
                      tasks: current.tasks.filter(
                        item => item.id !== task.id
                      ),
                    }))}>
                      Supprimer
                    </button>
                  </div>
                ))}
              </>
            ) : (
              <div className="development">
                <h2>Module en développement</h2>
                <p>Les fonctionnalités seront intégrées progressivement.</p>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  )
}

export default App
