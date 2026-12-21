import { useState } from 'react'
import type { ModuleRecord } from './profiles'
import './ModuleHub.css'

type Field = { key: string; label: string; kind?: 'date' | 'number' | 'textarea' | 'select'; options?: string[] }
type Config = { title: string; singular: string; types: string[]; statuses: string[]; fields: Field[]; checklist?: boolean; note?: string }
const date = (key: string, label: string): Field => ({ key, label, kind: 'date' })
const number = (key: string, label: string): Field => ({ key, label, kind: 'number' })
const select = (key: string, label: string, options: string[]): Field => ({ key, label, kind: 'select', options })
const text = (key: string, label: string): Field => ({ key, label })
const notes = (key: string, label: string): Field => ({ key, label, kind: 'textarea' })
const configs: Record<string, Config> = {
  famille: { title: 'Vie familiale', singular: 'élément familial', types: ['Responsabilité', 'Rendez-vous', 'Activité', 'Membre du foyer', 'Courses'], statuses: ['À faire', 'En cours', 'Terminé'], fields: [text('person', 'Personne concernée'), date('date', 'Date prévue'), select('frequency', 'Fréquence', ['Ponctuelle', 'Quotidienne', 'Hebdomadaire', 'Mensuelle']), notes('details', 'Informations')], checklist: true },
  administration: { title: 'Mes démarches', singular: 'démarche', types: ['Impôts', 'Logement', 'Santé', 'Identité', 'Emploi', 'Prestations', 'Autre'], statuses: ['À préparer', 'En cours', 'Transmis', 'Terminé'], fields: [text('organisme', 'Organisme'), text('reference', 'Référence du dossier'), date('date', 'Échéance'), text('link', 'Lien ou coordonnées'), notes('details', 'Informations et suivi')], checklist: true, note: 'Outil de suivi personnel : vérifiez les démarches et délais auprès des organismes compétents.' },
  professionnel: { title: 'Ma vie professionnelle', singular: 'élément professionnel', types: ['Candidature', 'Entretien', 'Formation', 'Compétence', 'Mission', 'Objectif'], statuses: ['À faire', 'En cours', 'En attente', 'Terminé'], fields: [text('organisation', 'Entreprise ou organisme'), text('contact', 'Contact'), date('date', 'Date ou échéance'), notes('details', 'Notes et prochaines actions')], checklist: true },
  entreprise: { title: 'Suivi de mon activité', singular: 'élément d’activité', types: ['Recette', 'Dépense', 'Client', 'Prospect', 'Devis', 'Facture', 'Obligation'], statuses: ['À traiter', 'En cours', 'En attente', 'Terminé'], fields: [text('contact', 'Client ou fournisseur'), text('reference', 'Référence'), number('amount', 'Montant en EUR (facultatif)'), date('date', 'Date ou échéance'), notes('details', 'Informations')], note: 'Suivi indicatif uniquement : ce module ne produit pas de factures conformes ni de déclarations fiscales ou comptables.' },
  apprentissage: { title: 'Mes apprentissages', singular: 'apprentissage', types: ['Cours', 'Compétence', 'Lecture', 'Exercice', 'Projet pédagogique'], statuses: ['À commencer', 'En cours', 'Terminé'], fields: [text('subject', 'Matière ou thème'), date('date', 'Date cible'), number('minutes', 'Temps consacré (minutes)'), notes('details', 'Notes et ressources')], checklist: true },
  equilibre: { title: 'Mes habitudes et mon équilibre', singular: 'élément de suivi', types: ['Habitude', 'Loisir', 'Temps personnel', 'Repos', 'Activité', 'Journal'], statuses: ['Prévu', 'En cours', 'Terminé'], fields: [date('date', 'Date'), number('minutes', 'Durée (minutes)'), select('feeling', 'Ressenti', ['Non renseigné', 'Très bien', 'Bien', 'Mitigé', 'Difficile']), notes('details', 'Notes personnelles')], checklist: true, note: 'Journal personnel, sans évaluation médicale ni recommandations de santé.' },
  documents: { title: 'Mon classement documentaire', singular: 'fiche document', types: ['Identité', 'Administratif', 'Logement', 'Professionnel', 'Financier', 'Scolarité', 'Autre'], statuses: ['À classer', 'Classé', 'À renouveler', 'Terminé'], fields: [text('location', 'Emplacement du fichier ou du dossier'), text('issuer', 'Émetteur'), date('date', 'Expiration ou renouvellement'), text('reference', 'Référence'), notes('details', 'Notes')], note: 'Ce registre conserve les références et emplacements, pas les fichiers eux-mêmes. Ne saisissez pas de numéros sensibles.' },
  projets: { title: 'Mes projets', singular: 'projet', types: ['Personnel', 'Familial', 'Professionnel', 'Associatif', 'Créatif', 'Autre'], statuses: ['À lancer', 'En cours', 'En pause', 'Terminé'], fields: [text('owner', 'Responsable'), date('date', 'Échéance'), number('budget', 'Budget prévu en EUR'), notes('details', 'Objectif et notes')], checklist: true },
  parcours: { title: 'Mes parcours de vie', singular: 'parcours', types: ['Déménagement', 'Recherche d’emploi', 'Création d’activité', 'Études et orientation', 'Projet familial', 'Retraite', 'Autre'], statuses: ['À commencer', 'En cours', 'Terminé'], fields: [date('date', 'Date cible'), notes('details', 'Objectif personnel')], checklist: true, note: 'Les étapes proposées sont des repères d’organisation, non des obligations légales exhaustives.' },
  extensions: { title: 'Mes extensions et idées', singular: 'extension', types: ['Idée de module', 'Ressource', 'Intégration', 'Suggestion'], statuses: ['À étudier', 'En cours', 'Activé', 'Terminé'], fields: [text('source', 'Lien ou source'), text('version', 'Version'), notes('details', 'Fonction attendue')], note: 'Catalogue local de suggestions et ressources. Aucun code tiers n’est téléchargé ni exécuté.' },
}
const templates: Record<string, string[]> = {
  'Déménagement': ['Lister les besoins', 'Préparer le budget', 'Organiser les documents', 'Planifier le transport', 'Vérifier les changements d’adresse'],
  'Recherche d’emploi': ['Définir les objectifs', 'Mettre à jour le CV', 'Rechercher des offres', 'Préparer les candidatures', 'Faire le bilan'],
  'Création d’activité': ['Définir le projet', 'Étudier le marché', 'Préparer un budget', 'Vérifier les démarches officielles', 'Organiser le suivi'],
  'Études et orientation': ['Identifier les envies', 'Comparer les formations', 'Vérifier les échéances', 'Préparer les dossiers'],
  'Projet familial': ['Définir le projet ensemble', 'Répartir les responsabilités', 'Préparer les ressources', 'Faire le bilan'],
  'Retraite': ['Lister les projets', 'Rassembler les documents', 'Vérifier les informations officielles', 'Planifier la transition'],
}
function blank(config: Config) { return { title: '', type: config.types[0], status: config.statuses[0], values: {} as Record<string, string>, steps: '' } }
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}` }
const isDone = (item: ModuleRecord) => item.status === 'Terminé'
function csvCell(value: string) { const safe = /^\s*[=+\-@]/.test(value) ? "'" + value : value; return '"' + safe.replace(/"/g, '""') + '"' }
function fmt(value: number) { return new Intl.NumberFormat('fr-FR', {style:'currency',currency:'EUR'}).format(value) }
export default function ModuleHub({ moduleId, records, onChange }: { moduleId: string; records: ModuleRecord[]; onChange: (records: ModuleRecord[]) => void }) {
  const config = configs[moduleId]
  const [form, setForm] = useState(() => blank(config))
  const [editing, setEditing] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [error, setError] = useState('')
  const overdue = (item: ModuleRecord) => !!item.values.date && item.values.date < today() && !isDone(item)
  const visible = records.filter(item => (!query || [item.title,item.type,item.status,...Object.values(item.values)].join(' ').toLowerCase().includes(query.toLowerCase())) && (filter === 'all' || (filter === 'late' ? overdue(item) : item.status === filter)))
  function reset() { setForm(blank(config)); setEditing(null); setError('') }
  function save() {
    if (!form.title.trim()) { setError('Veuillez renseigner un intitulé.'); return }
    const old = records.find(item => item.id === editing)
    const steps = form.steps.split('\n').map(s=>s.trim()).filter(Boolean).map(title => ({ title, done: old?.steps.some(s=>s.title===title && s.done) || false }))
    const item: ModuleRecord = { id: editing || crypto.randomUUID(), title: form.title.trim(), type: form.type, status: form.status, values: form.values, steps, createdAt: old?.createdAt || new Date().toISOString() }
    onChange(editing ? records.map(r=>r.id===editing ? item : r) : [...records,item]); reset()
  }
  function edit(item: ModuleRecord) { setEditing(item.id); setForm({ title:item.title, type:item.type, status:item.status, values:{...item.values}, steps:item.steps.map(s=>s.title).join('\n') }); document.getElementById('hub-editor')?.scrollIntoView({behavior:'smooth'}) }
  function update(item: ModuleRecord) { onChange(records.map(r=>r.id===item.id ? item : r)) }
  function exportRows() {
    const rows = [['Intitulé','Type','Statut',...config.fields.map(f=>f.label),'Étapes'],...visible.map(r=>[r.title,r.type,r.status,...config.fields.map(f=>r.values[f.key]||''),r.steps.map(s=>`${s.done?'[x]':'[ ]'} ${s.title}`).join(' | ')])]
    const url = URL.createObjectURL(new Blob(['\uFEFF'+rows.map(row=>row.map(csvCell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'})); const a=document.createElement('a'); a.href=url; a.download=`OpenLife-${moduleId}.csv`; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  const totalByType = (type: string) => records.filter(r=>r.type===type).reduce((sum,r)=>sum+Math.round((Number(r.values.amount)||0)*100),0)/100
  return <div className="hub" aria-label={config.title}>
    {config.note && <p className="hub-note">{config.note}</p>}
    <div className="statistics"><article><span>Total</span><strong>{records.length}</strong></article><article><span>Terminés</span><strong>{records.filter(isDone).length}</strong></article><article><span>Échéances dépassées</span><strong className="hub-late">{records.filter(overdue).length}</strong></article></div>
    {moduleId==='entreprise' && <div className="statistics"><article><span>Recettes saisies</span><strong>{fmt(totalByType('Recette'))}</strong></article><article><span>Dépenses saisies</span><strong>{fmt(totalByType('Dépense'))}</strong></article><article><span>Différence indicative</span><strong>{fmt(totalByType('Recette')-totalByType('Dépense'))}</strong></article></div>}
    <section className="hub-panel" id="hub-editor"><h2>{editing ? 'Modifier' : 'Ajouter : '+config.singular}</h2>
      {error && <p role="alert">{error}</p>}
      <form className="hub-form" onSubmit={e=>{e.preventDefault();save()}}>
      <label>Intitulé<input required maxLength={150} value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label>
      <div className="hub-grid"><label>Type<select value={form.type} onChange={e=>setForm({...form,type:e.target.value})}>{config.types.map(t=><option key={t}>{t}</option>)}</select></label>
      <label>Statut<select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}>{config.statuses.map(t=><option key={t}>{t}</option>)}</select></label>
      {config.fields.map(f=><label key={f.key}>{f.label}{f.kind==='select' ? <select value={form.values[f.key]||''} onChange={e=>setForm({...form,values:{...form.values,[f.key]:e.target.value}})}><option value="">Non renseigné</option>{f.options?.map(o=><option key={o}>{o}</option>)}</select> : f.kind==='textarea' ? <textarea value={form.values[f.key]||''} onChange={e=>setForm({...form,values:{...form.values,[f.key]:e.target.value}})}/> : <input type={f.kind||'text'} min={f.kind==='number'?0:undefined} step={f.kind==='number'?'0.01':undefined} value={form.values[f.key]||''} onChange={e=>setForm({...form,values:{...form.values,[f.key]:e.target.value}})}/>}</label>)}
      </div>
      {config.checklist && <label>Étapes (une par ligne)<textarea rows={4} value={form.steps} onChange={e=>setForm({...form,steps:e.target.value})}/></label>}
      {moduleId==='parcours' && templates[form.type] && <button type="button" className="hub-secondary" onClick={()=>setForm({...form,steps:templates[form.type].join('\n')})}>Insérer les étapes proposées</button>}
      <div className="hub-actions"><button type="submit">{editing?'Enregistrer':'Ajouter'}</button>{editing&&<button type="button" onClick={reset}>Annuler</button>}</div>
      </form>
    </section>
    <section className="hub-panel"><h2>{config.title} ({visible.length})</h2><div className="hub-filters"><input aria-label="Recherche" placeholder="Rechercher…" value={query} onChange={e=>setQuery(e.target.value)}/><select aria-label="Filtrer par statut" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">Tous les statuts</option><option value="late">En retard</option>{config.statuses.map(s=><option key={s}>{s}</option>)}</select><button onClick={exportRows}>Exporter CSV</button></div>
    {!visible.length && <p>Aucun élément à afficher.</p>}
    {visible.map(item=>{const progress=item.steps.length?Math.round(item.steps.filter(s=>s.done).length/item.steps.length*100):0;return <article key={item.id} className={'hub-record'+(overdue(item)?' hub-overdue':'')}><div className="hub-record-top"><strong>{item.title}</strong><span className="hub-tag">{item.type}</span>{overdue(item)&&<span className="hub-tag hub-late">En retard</span>}</div><label className="hub-status">Statut<select value={item.status} onChange={e=>update({...item,status:e.target.value})}>{config.statuses.map(s=><option key={s}>{s}</option>)}</select></label>
    <dl>{config.fields.filter(f=>item.values[f.key]).map(f=><div key={f.key}><dt>{f.label}</dt><dd>{item.values[f.key]}</dd></div>)}</dl>
    {item.steps.length>0&&<div className="hub-steps"><p>Progression : {progress} %</p><progress value={progress} max={100}/>{item.steps.map((step,i)=><label key={i}><input type="checkbox" checked={step.done} onChange={()=>update({...item,steps:item.steps.map((s,j)=>j===i?{...s,done:!s.done}:s)})}/>{step.title}</label>)}</div>}
    <div className="hub-actions"><button onClick={()=>edit(item)}>Modifier</button><button className="hub-delete" onClick={()=>{if(window.confirm('Supprimer cet élément ?')) {onChange(records.filter(r=>r.id!==item.id));if(editing===item.id)reset()}}}>Supprimer</button></div></article>})}
    </section>
  </div>
}
