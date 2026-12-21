import { useState } from 'react'
import type { FinanceData, RecurringOperation, Transaction } from './profiles'
export default function RecurringFinance({finance,month,onChange}:{finance:FinanceData;month:string;onChange:(data:FinanceData)=>void}) {
  const [selected,setSelected]=useState('')
  const [message,setMessage]=useState('')
  const recurring=finance.recurring||[]
  const candidates=finance.transactions.filter(t=>!recurring.some(r=>r.id===t.recurringId))
  function activate(){
    const source=candidates.find(t=>t.id===selected)
    if(!source)return
    const item:RecurringOperation={id:crypto.randomUUID(),title:source.title,type:source.type,amountCents:source.amountCents,category:source.category,description:source.description,day:Number(source.date.slice(8,10)),startMonth:source.date.slice(0,7)}
    onChange({...finance,recurring:[...recurring,item],transactions:finance.transactions.map(t=>t.id===source.id?{...t,recurringId:item.id,recurringMonth:item.startMonth}:t)})
    setSelected('');setMessage('Récurrence mensuelle créée.')
  }
  function generate(){
    const [year,m]=month.split('-').map(Number)
    const last=new Date(year,m,0).getDate()
    const newItems:Transaction[]=recurring.filter(r=>r.startMonth<=month&&!finance.transactions.some(t=>t.recurringId===r.id&&t.recurringMonth===month)).map(r=>({id:crypto.randomUUID(),title:r.title,type:r.type,amountCents:r.amountCents,category:r.category,description:r.description,date:`${month}-${String(Math.min(last,r.day)).padStart(2,'0')}`,recurringId:r.id,recurringMonth:month}))
    if(newItems.length)onChange({...finance,transactions:[...finance.transactions,...newItems]})
    setMessage(`${newItems.length} opération(s) ajoutée(s) pour ${month}.`)
  }
  return <section className="finance-panel"><h2>Opérations mensuelles récurrentes</h2><p>Transformez une opération existante en modèle mensuel. Générez ensuite les opérations du mois sélectionné, sans doublon par modèle.</p><div className="finance-toolbar"><label>Opération à répéter<select value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Sélectionner</option>{candidates.map(t=><option key={t.id} value={t.id}>{t.title} ({t.date})</option>)}</select></label><button disabled={!selected} onClick={activate}>Créer la récurrence</button><button onClick={generate}>Générer le mois</button></div><p role="status">{message}</p>{recurring.map(r=><article className="finance-goal" key={r.id}><strong>{r.title}</strong><p>{new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'}).format(r.amountCents/100)} · Jour {r.day} (ou dernier jour du mois)</p><div className="finance-actions"><button onClick={()=>{if(window.confirm('Retirer ce modèle sans supprimer les opérations existantes ?'))onChange({...finance,recurring:recurring.filter(item=>item.id!==r.id)})}}>Retirer le modèle</button></div></article>)}<p>La génération est manuelle. Une opération générée supprimée peut être recréée.</p></section>
}
