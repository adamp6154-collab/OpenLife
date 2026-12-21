import RecurringFinance from "./RecurringFinance"
import { useState } from 'react'
import type { FinanceData, Transaction, SavingsGoal } from './profiles'
import './Finances.css'

const emptyData: FinanceData = {
  transactions: [],
  budgets: {},
  goals: [],
}

const categories = {
  income: ['Salaire', 'Prestations', 'Activite', 'Remboursement', 'Autres'],
  expense: ['Logement', 'Alimentation', 'Transport', 'Sante', 'Assurances', 'Abonnements', 'Loisirs', 'Impots', 'Autres'],
}

function categoryLabel(value: string) {
  return ({ Activite: 'Activité', Sante: 'Santé', Impots: 'Impôts' } as Record<string, string>)[value] || value
}

function today() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function money(cents: number) {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
  }).format(cents / 100)
}

function cents(value: string) {
  const clean = value.trim().replace(',', '.')
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(clean)) return NaN
  return Math.round(Number(clean) * 100)
}

function emptyTransaction() {
  return {
    title: '',
    type: 'expense' as Transaction['type'],
    amount: '',
    category: 'Alimentation',
    date: today(),
    description: '',
  }
}

type Props = {
  data?: FinanceData
  onChange: (data: FinanceData) => void
}

export default function Finances({ data, onChange }: Props) {
  const finance = data || emptyData
  const [month, setMonth] = useState(today().slice(0, 7))
  const [form, setForm] = useState(emptyTransaction)
  const [editing, setEditing] = useState<string | null>(null)
  const [budgetText, setBudgetText] = useState(
    String((finance.budgets[month] || 0) / 100)
  )
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [error, setError] = useState('')
  const [goal, setGoal] = useState({
    title: '', target: '', saved: '0',
  })
  const [goalId, setGoalId] = useState<string | null>(null)

  const operations = finance.transactions.filter(
    item => item.date.startsWith(month)
  )

  const income = operations
    .filter(item => item.type === 'income')
    .reduce((sum, item) => sum + item.amountCents, 0)

  const expenses = operations
    .filter(item => item.type === 'expense')
    .reduce((sum, item) => sum + item.amountCents, 0)

  const balance = income - expenses
  const budget = finance.budgets[month] || 0
  const usage = budget > 0 ? expenses / budget * 100 : 0

  const breakdown = categories.expense.map(category => ({
    category,
    total: operations
      .filter(item => item.type === 'expense' && item.category === category)
      .reduce((sum, item) => sum + item.amountCents, 0),
  })).filter(item => item.total > 0)
    .sort((a, b) => b.total - a.total)

  const visible = operations.filter(item =>
    (filter === 'all' || item.type === filter) &&
    `${item.title} ${item.category} ${item.description || ''}`
      .toLowerCase().includes(search.toLowerCase())
  ).sort((a, b) => b.date.localeCompare(a.date))

  function changeMonth(value: string) {
    if (!value) return
    setMonth(value)
    setBudgetText(String((finance.budgets[value] || 0) / 100))
  }

  function saveTransaction() {
    const amount = cents(form.amount)

    if (!form.title.trim() || !form.date || !Number.isFinite(amount) || amount <= 0) {
      setError('Veuillez renseigner une date, un intitulé et un montant positif valide.')
      return
    }

    const item: Transaction = {
      ...(finance.transactions.find(t => t.id === editing) || {}),
      id: editing || crypto.randomUUID(),
      title: form.title.trim(),
      type: form.type,
      amountCents: amount,
      category: form.category,
      date: form.date,
      description: form.description,
    }

    onChange({
      ...finance,
      transactions: editing
        ? finance.transactions.map(t => t.id === editing ? item : t)
        : [...finance.transactions, item],
    })

    changeMonth(form.date.slice(0, 7))
    setForm(emptyTransaction())
    setEditing(null)
    setError('')
  }

  function edit(item: Transaction) {
    setEditing(item.id)
    setForm({
      title: item.title,
      type: item.type,
      amount: String(item.amountCents / 100),
      category: item.category,
      date: item.date,
      description: item.description || '',
    })
    document.getElementById('finance-editor')?.scrollIntoView({
      behavior: 'smooth',
    })
  }

  function remove(id: string) {
    if (!window.confirm('Supprimer cette opération ?')) return
    onChange({
      ...finance,
      transactions: finance.transactions.filter(t => t.id !== id),
    })
    if (editing === id) {
      setEditing(null)
      setForm(emptyTransaction())
    }
  }

  function saveBudget() {
    const value = cents(budgetText)
    if (!Number.isFinite(value) || value <= 0) {
      setError('Le budget doit être un montant positif.')
      return
    }
    onChange({
      ...finance,
      budgets: { ...finance.budgets, [month]: value },
    })
    setError('')
  }

  function saveGoal() {
    const target = cents(goal.target)
    const saved = cents(goal.saved)

    if (!goal.title.trim() || !Number.isFinite(target) ||
        !Number.isFinite(saved) || target <= 0 || saved < 0) {
      setError("Veuillez vérifier les montants de l'objectif.")
      return
    }

    const item: SavingsGoal = {
      id: goalId || crypto.randomUUID(),
      title: goal.title.trim(),
      targetCents: target,
      savedCents: saved,
    }

    onChange({
      ...finance,
      goals: goalId
        ? finance.goals.map(g => g.id === goalId ? item : g)
        : [...finance.goals, item],
    })

    setGoal({ title: '', target: '', saved: '0' })
    setGoalId(null)
    setError('')
  }

  function exportCSV() {
    function cell(value: string) {
      const safe = /^[\s]*[=+\-@]/.test(value)
        ? "'" + value : value
      return '"' + safe.replace(/"/g, '""') + '"'
    }

    const rows = [
      ['Date', 'Intitulé', 'Type', 'Catégorie', 'Montant EUR', 'Description'],
      ...operations.map(item => [
        item.date,
        item.title,
        item.type === 'income' ? 'Revenu' : 'Dépense',
        item.category,
        (item.amountCents / 100).toFixed(2).replace('.', ','),
        item.description || '',
      ]),
    ]

    const csv = '\uFEFF' + rows.map(row =>
      row.map(cell).join(';')
    ).join('\r\n')

    const url = URL.createObjectURL(
      new Blob([csv], { type: 'text/csv;charset=utf-8' })
    )
    const link = document.createElement('a')
    link.href = url
    link.download = `OpenLife-Finances-${month}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="finances">

      <div className="finance-toolbar">
        <label>
          Mois de consultation
          <input type="month" value={month}
            onChange={e => changeMonth(e.target.value)} />
        </label>
        <button onClick={exportCSV}>Exporter CSV</button>
      </div>

      {error && <p role="alert">{error}</p>}

      <div className="statistics">
        <article>
          <span>Revenus du mois</span>
          <strong className="positive">{money(income)}</strong>
        </article>
        <article>
          <span>Dépenses du mois</span>
          <strong className="negative">{money(expenses)}</strong>
        </article>
        <article>
          <span>Solde mensuel</span>
          <strong className={balance < 0 ? 'negative' : 'positive'}>
            {money(balance)}
          </strong>
        </article>
      </div>

      <section className="finance-panel">
        <h2>Budget mensuel</h2>

        <div className="finance-toolbar">
          <label>
            Budget en €
            <input inputMode="decimal" value={budgetText}
              onChange={e => setBudgetText(e.target.value)} />
          </label>
          <button onClick={saveBudget}>Enregistrer</button>
          {budget > 0 && (
            <button onClick={() => {
              const budgets = { ...finance.budgets }
              delete budgets[month]
              onChange({ ...finance, budgets })
              setBudgetText('0')
            }}>Retirer le budget</button>
          )}
        </div>

        {budget > 0 ? (
          <>
            <div className="finance-progress">
              <div className={usage > 100 ? 'danger' : ''}
                style={{ width: `${Math.min(usage, 100)}%` }} />
            </div>
            <p>{money(expenses)} sur {money(budget)} — {usage.toFixed(1)} %</p>
            <strong className={usage > 100 ? 'negative' : 'positive'}>
              {usage > 100
                ? `Budget dépassé de ${money(expenses - budget)}`
                : `Budget restant : ${money(budget - expenses)}`}
            </strong>
          </>
        ) : <p>Aucun budget défini pour ce mois.</p>}
      </section>

      <section className="finance-panel">
        <h2>Répartition des dépenses</h2>

        {breakdown.length === 0 && <p>Aucune dépense pour ce mois.</p>}

        {breakdown.map(item => (
          <div className="finance-chart-row" key={item.category}>
            <div>
              <span>{categoryLabel(item.category)}</span>
              <strong>{money(item.total)}</strong>
            </div>
            <div className="finance-progress">
              <div style={{ width: `${item.total / expenses * 100}%` }} />
            </div>
          </div>
        ))}
      </section>

      <RecurringFinance finance={finance} month={month} onChange={onChange} />

      <section className="finance-panel" id="finance-editor">
        <h2>{editing ? 'Modifier une opération' : 'Nouvelle opération'}</h2>

        <form className="finance-form" onSubmit={e => {
          e.preventDefault()
          saveTransaction()
        }}>
          <label>Intitulé
            <input required value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })} />
          </label>

          <div className="finance-grid">
            <label>Type
              <select value={form.type} onChange={e => {
                const type = e.target.value as Transaction['type']
                setForm({ ...form, type, category: categories[type][0] })
              }}>
                <option value="income">Revenu</option>
                <option value="expense">Dépense</option>
              </select>
            </label>

            <label>Montant en €
              <input required inputMode="decimal" value={form.amount}
                placeholder="0,00"
                onChange={e => setForm({ ...form, amount: e.target.value })} />
            </label>

            <label>Date
              <input type="date" required value={form.date}
                onChange={e => setForm({ ...form, date: e.target.value })} />
            </label>

            <label>Catégorie
              <select value={form.category}
                onChange={e => setForm({ ...form, category: e.target.value })}>
                {categories[form.type].map(category => (
                  <option key={category} value={category}>{categoryLabel(category)}</option>
                ))}
              </select>
            </label>
          </div>

          <label>Description
            <textarea value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })} />
          </label>

          <button type="submit">{editing ? 'Enregistrer' : 'Ajouter'}</button>
          {editing && <button type="button" onClick={() => {
            setEditing(null)
            setForm(emptyTransaction())
          }}>Annuler</button>}
        </form>
      </section>

      <section className="finance-panel">
        <h2>Mes opérations ({visible.length})</h2>

        <div className="finance-toolbar">
          <input placeholder="Rechercher" aria-label="Rechercher une opération"
            value={search} onChange={e => setSearch(e.target.value)} />
          <select value={filter} onChange={e => setFilter(e.target.value)}
            aria-label="Filtrer les opérations">
            <option value="all">Toutes</option>
            <option value="income">Revenus</option>
            <option value="expense">Dépenses</option>
          </select>
        </div>

        {visible.length === 0 && <p>Aucune opération.</p>}

        {visible.map(item => (
          <article className="finance-operation" key={item.id}>
            <div>
              <strong>{item.title}</strong>
              <p>{item.date} · {categoryLabel(item.category)}</p>
            </div>
            <strong className={item.type === 'income' ? 'positive' : 'negative'}>
              {item.type === 'income' ? '+' : '-'}{money(item.amountCents)}
            </strong>
            <div className="finance-actions">
              <button onClick={() => edit(item)}>Modifier</button>
              <button onClick={() => remove(item.id)}>Supprimer</button>
            </div>
          </article>
        ))}
      </section>

      <section className="finance-panel">
        <h2>Objectifs d’épargne</h2>
        <p>Suivi manuel des sommes mises de côté.</p>

        <form className="finance-form" onSubmit={e => {
          e.preventDefault()
          saveGoal()
        }}>
          <label>Nom de l'objectif
            <input required value={goal.title}
              onChange={e => setGoal({ ...goal, title: e.target.value })} />
          </label>
          <div className="finance-grid">
            <label>Montant cible
              <input required inputMode="decimal" value={goal.target}
                onChange={e => setGoal({ ...goal, target: e.target.value })} />
            </label>
            <label>Montant déjà épargné
              <input required inputMode="decimal" value={goal.saved}
                onChange={e => setGoal({ ...goal, saved: e.target.value })} />
            </label>
          </div>
          <button type="submit">{goalId ? 'Enregistrer' : "Créer l’objectif"}</button>
          {goalId && <button type="button" onClick={() => {
            setGoalId(null)
            setGoal({ title: '', target: '', saved: '0' })
          }}>Annuler</button>}
        </form>

        {finance.goals.map(item => (
          <article className="finance-goal" key={item.id}>
            <strong>{item.title}</strong>
            <p>{money(item.savedCents)} / {money(item.targetCents)}</p>
            <div className="finance-progress">
              <div style={{
                width: `${Math.min(item.savedCents / item.targetCents * 100, 100)}%`,
              }} />
            </div>
            <div className="finance-actions">
              <button onClick={() => {
                setGoalId(item.id)
                setGoal({
                  title: item.title,
                  target: String(item.targetCents / 100),
                  saved: String(item.savedCents / 100),
                })
              }}>Modifier</button>
              <button onClick={() => {
                if (!window.confirm("Supprimer cet objectif ?")) return
                onChange({
                  ...finance,
                  goals: finance.goals.filter(g => g.id !== item.id),
                })
                if (goalId === item.id) {
                  setGoalId(null)
                  setGoal({ title: '', target: '', saved: '0' })
                }
              }}>Supprimer</button>
            </div>
          </article>
        ))}
      </section>
    </div>
  )
}
