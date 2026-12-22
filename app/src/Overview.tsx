import { useState } from 'react'
import type { Profile } from './profiles'
import './Professional.css'
const labels: Record<string,string> = {organisation:'Organisation',famille:'Famille',finances:'Finances',administration:'Administration',professionnel:'Vie professionnelle',entreprise:'Entrepreneuriat',apprentissage:'Apprentissage',equilibre:'Équilibre de vie',documents:'Documents',projets:'Projets',parcours:'Parcours de vie',extensions:'Extensions'}
function dateKey(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function displayDate(value:string){const [y,m,d]=value.split('-');return `${d}/${m}/${y}`}
function money(n:number){return new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'}).format(n/100)}
type Entry={id:string;module:string;title:string;details:string;date?:string;done:boolean}
export default function Overview({profile,onNavigate}:{profile:Profile;onNavigate:(page:string)=>void}){
  const [query,setQuery]=useState('')
  const today=dateKey(), month=today.slice(0,7)
  const items:Entry[]=[]
  if(profile.modules.includes('organisation'))for(const t of profile.tasks)items.push({id:t.id,module:'organisation',title:t.title,details:`${t.category||''} ${t.description||''}`,date:t.date,done:t.done})
  for(const [module,records] of Object.entries(profile.moduleData||{}))if(profile.modules.includes(module))for(const r of records)items.push({id:r.id,module,title:r.title,details:[r.type,r.status,...Object.values(r.values)].join(' '),date:r.values.date,done:r.status==='Terminé'})
  if(profile.modules.includes('finances'))for(const t of profile.finance?.transactions||[])items.push({id:t.id,module:'finances',title:t.title,details:`${t.category} ${t.description||''} ${money(t.amountCents)}`,done:true})
  const deadlines=items.filter(i=>i.date&&!i.done).sort((a,b)=>(a.date||'').localeCompare(b.date||''))
  const late=deadlines.filter(i=>i.date!<today).length
  const results=query.trim()?items.filter(i=>`${i.title} ${i.details} ${labels[i.module]}`.toLowerCase().includes(query.trim().toLowerCase())):[]
  const monthly=(profile.finance?.transactions||[]).filter(t=>t.date.startsWith(month))
  const balance=monthly.reduce((sum,t)=>sum+(t.type==='income'?t.amountCents:-t.amountCents),0)
  return <section className="professional-overview">
    <div className="pro-panel"><h2>Rechercher dans mes espaces</h2><input className="pro-input" type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Tâches, démarches, projets, opérations…" aria-label="Recherche globale"/>{query.trim()&&<><p>{results.length} résultat(s)</p>{results.slice(0,30).map(i=><button className="pro-result" key={`${i.module}-${i.id}`} onClick={()=>onNavigate(i.module)}><strong>{i.title}</strong><span>{labels[i.module]}</span></button>)}{results.length>30&&<p>30 résultats affichés. Affinez votre recherche.</p>}</>}</div>
    <div className="statistics"><article><span>Échéances ouvertes</span><strong>{deadlines.length}</strong></article><article><span>Échéances dépassées</span><strong className={late?'pro-danger':''}>{late}</strong></article>{profile.modules.includes('finances')&&<article><span>Solde du mois (flux saisis)</span><strong>{money(balance)}</strong></article>}</div>
    <div className="pro-panel"><h2>Mes prochaines échéances</h2>{!deadlines.length&&<p>Aucune échéance renseignée.</p>}{deadlines.slice(0,12).map(i=><button className="pro-result" key={`${i.module}-${i.id}`} onClick={()=>onNavigate(i.module)}><div><strong>{i.title}</strong><span>{labels[i.module]}</span></div><div className={i.date!<today?'pro-danger':''}>{displayDate(i.date!)}{i.date!<today?' · En retard':''}</div></button>)}{deadlines.length>12&&<p>12 premières échéances affichées.</p>}</div>
  </section>
}
