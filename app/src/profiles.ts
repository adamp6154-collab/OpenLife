export const roles = [
  'Enfant',
  'Adolescent',
  'Étudiant',
  'Parent',
  'Salarié',
  "Demandeur d'emploi",
  'Auto-entrepreneur',
  'Chef d’entreprise',
  'Retraité',
  'Bénévole',
  'Autre',
] as const

export type Role = typeof roles[number]

export type Task = {
  id: string
  title: string
  done: boolean
  description?: string
  date?: string
  time?: string
  priority?: 'low' | 'normal' | 'high' | 'urgent'
  category?: string
  createdAt?: string
  completedAt?: string
}



export type Transaction = {
  recurringId?: string
  recurringMonth?: string
  id: string
  title: string
  type: 'income' | 'expense'
  amountCents: number
  category: string
  date: string
  description?: string
}

export type SavingsGoal = {
  id: string
  title: string
  targetCents: number
  savedCents: number
}

export type RecurringOperation = {
  id: string
  title: string
  type: 'income' | 'expense'
  amountCents: number
  category: string
  description?: string
  day: number
  startMonth: string
}

export type FinanceData = {
  recurring?: RecurringOperation[]
  transactions: Transaction[]
  budgets: Record<string, number>
  goals: SavingsGoal[]
}

export type ModuleRecord = {
  id: string
  title: string
  type: string
  status: string
  values: Record<string, string>
  steps: { title: string; done: boolean }[]
  createdAt: string
}

export type Profile = {
  moduleData?: Record<string, ModuleRecord[]>

  finance?: FinanceData
  id: string
  name: string
  roles: Role[]
  modules: string[]
  tasks: Task[]
  createdAt: string
}

export type Workspace = {
  activeProfileId: string
  profiles: Profile[]
}

const storageKey = 'openlife-workspace-v1'

export function createProfile(
  name: string,
  selectedRoles: Role[],
  modules: string[]
): Profile {
  return {
    id: crypto.randomUUID(),
    name: name.trim(),
    roles: selectedRoles,
    modules: modules,
    tasks: [],
    createdAt: new Date().toISOString(),
  }
}

export function loadWorkspace(
  availableModules: string[]
): Workspace {
  try {
    const saved = localStorage.getItem(storageKey)

    if (saved) {
      const workspace = JSON.parse(saved) as Workspace

      if (
        Array.isArray(workspace.profiles) &&
        workspace.profiles.length > 0
      ) {
        return {
          profiles: workspace.profiles,
          activeProfileId: workspace.profiles.some(
            profile => profile.id === workspace.activeProfileId
          )
            ? workspace.activeProfileId
            : workspace.profiles[0].id,
        }
      }
    }
  } catch {
    // Réinitialisation si les données sont illisibles.
  }

  const profile = createProfile(
    'Mon profil',
    [],
    availableModules
  )

  try {
    const previousTasks = JSON.parse(
      localStorage.getItem('openlife-tasks') || '[]'
    )

    if (Array.isArray(previousTasks)) {
      profile.tasks = previousTasks
    }
  } catch {
    profile.tasks = []
  }

  return {
    activeProfileId: profile.id,
    profiles: [profile],
  }
}

export function saveWorkspace(
  workspace: Workspace
): void {
  localStorage.setItem(
    storageKey,
    JSON.stringify(workspace)
  )
}
