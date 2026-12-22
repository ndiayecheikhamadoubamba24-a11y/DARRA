import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Empty, ErrorBox, Field, fieldError, Modal, Spinner, useToast } from '../../components/ui'
import { api, ApiError } from '../../lib/api'
import type { MembershipQuestion } from '../../lib/types'
import { useApi, useDocumentTitle } from '../../lib/useApi'

function QuestionModal({ item, onClose, onSaved }: { item?: MembershipQuestion; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ question: item?.question ?? '', multiple: item?.multiple ?? false, required: item?.required ?? true, visible: item?.visible ?? true })
  const [options, setOptions] = useState<string[]>(item?.options ?? ['', ''])
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const optionsError = error instanceof ApiError ? Object.entries(error.errors).find(([k]) => k.startsWith('options'))?.[1][0] : undefined

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const body = { ...form, options: options.map((o) => o.trim()).filter(Boolean) }
    try {
      if (item) await api.put(`/admin/membership-questions/${item.id}`, body)
      else await api.post('/admin/membership-questions', body)
      onSaved()
    } catch (err) {
      setError(err)
      setBusy(false)
    }
  }
  return (
    <Modal title={item ? 'Modifier la question' : 'Nouvelle question'} onClose={onClose}
      footer={<><button className="btn btn-ghost" onClick={onClose}>Annuler</button><button form="q-form" className="btn" disabled={busy}>Enregistrer</button></>}>
      <form id="q-form" onSubmit={submit} className="stack">
        <ErrorBox error={error} />
        <Field label="Question" error={fieldError(error, 'question')}><input className="input" value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} required maxLength={200} /></Field>
        <div className="stack" style={{ gap: 8 }}>
          <strong>Réponses proposées</strong>
          {options.map((o, i) => (
            <div key={i} className="row" style={{ flexWrap: 'nowrap' }}>
              <input className="input" value={o} maxLength={120} aria-label={`Réponse ${i + 1}`} placeholder={`Réponse ${i + 1}`} onChange={(e) => setOptions(options.map((x, j) => (j === i ? e.target.value : x)))} />
              <button type="button" className="icon-btn" disabled={options.length <= 2} aria-label={`Retirer la réponse ${i + 1}`} onClick={() => setOptions(options.filter((_, j) => j !== i))}>✕</button>
            </div>
          ))}
          {optionsError && <span className="error-text">{optionsError}</span>}
          {options.length < 12 && <button type="button" className="btn btn-ghost btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => setOptions([...options, ''])}>+ Ajouter une réponse</button>}
        </div>
        <div>
          <label className="checkbox"><input type="checkbox" checked={form.multiple} onChange={(e) => setForm({ ...form, multiple: e.target.checked })} /> On peut choisir plusieurs réponses</label>
          <label className="checkbox"><input type="checkbox" checked={form.required} onChange={(e) => setForm({ ...form, required: e.target.checked })} /> Réponse obligatoire</label>
          <label className="checkbox"><input type="checkbox" checked={form.visible} onChange={(e) => setForm({ ...form, visible: e.target.checked })} /> Visible dans le formulaire</label>
        </div>
      </form>
    </Modal>
  )
}

/** Questions à choix posées dans « Faire partie du Daara ». */
export default function Questions() {
  useDocumentTitle("Questions d'adhésion")
  const toast = useToast()
  const { data, loading, error, reload } = useApi<MembershipQuestion[]>('/admin/membership-questions')
  const [editing, setEditing] = useState<MembershipQuestion | 'new' | null>(null)

  const run = async (action: () => Promise<unknown>, done?: string) => {
    try {
      await action()
      if (done) toast(done)
    } catch (e) {
      toast((e as Error).message, true)
    }
    reload()
  }
  const move = (i: number, dir: -1 | 1) => run(async () => {
    const a = data![i]
    const b = data![i + dir]
    await api.put(`/admin/membership-questions/${a.id}`, { position: b.position === a.position ? Math.max(0, a.position + dir) : b.position })
    await api.put(`/admin/membership-questions/${b.id}`, { position: a.position })
  })

  return (
    <>
      <Link to="/admin/adhesions" className="small">← Demandes d'adhésion</Link>
      <div className="page-title" style={{ marginTop: 8 }}>
        <div>
          <h1>Questions d'adhésion</h1>
          <div className="muted">Le petit QCM du formulaire « Faire partie du Daara ». Vos changements ne touchent pas les demandes déjà reçues.</div>
        </div>
        <span className="spacer" />
        <button className="btn" onClick={() => setEditing('new')}>+ Nouvelle question</button>
      </div>
      <ErrorBox error={error} />
      {loading && !data && <Spinner />}
      {data && !data.length && <Empty>Aucune question : le formulaire demande seulement les coordonnées.</Empty>}
      <div className="stack">
        {data?.map((q, i) => (
          <article key={q.id} className="card card-body row" style={{ opacity: q.visible ? 1 : 0.6 }}>
            <div style={{ flex: '1 1 300px', minWidth: 0 }}>
              <h3 style={{ margin: '0 0 4px' }}>{i + 1}. {q.question}</h3>
              <div className="small">{q.options.join(' · ')}</div>
              <div className="muted small">{q.multiple ? 'Plusieurs réponses possibles' : 'Une seule réponse'}{!q.required && ' · facultative'}{!q.visible && ' · masquée'}</div>
            </div>
            <div className="row">
              <button className="icon-btn" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Monter">↑</button>
              <button className="icon-btn" disabled={i === data.length - 1} onClick={() => move(i, 1)} aria-label="Descendre">↓</button>
              <button className="btn btn-ghost btn-sm" onClick={() => setEditing(q)}>Modifier</button>
              <button className="btn btn-danger btn-sm" onClick={() => confirm(`Supprimer « ${q.question} » ?`) && run(() => api.del(`/admin/membership-questions/${q.id}`), 'Question supprimée.')}>Supprimer</button>
            </div>
          </article>
        ))}
      </div>
      {editing && <QuestionModal item={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); toast('Question enregistrée.'); reload() }} />}
    </>
  )
}
