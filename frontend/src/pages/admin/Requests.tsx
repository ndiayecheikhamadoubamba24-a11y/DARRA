import { Fragment, useState } from 'react'
import { Link } from 'react-router-dom'
import { Empty, ErrorBox, Field, Modal, Pager, Spinner, useToast } from '../../components/ui'
import { api } from '../../lib/api'
import { fmtDateTime } from '../../lib/format'
import type { Paginated } from '../../lib/types'
import { useApi, useDocumentTitle } from '../../lib/useApi'

type Status = 'en_attente' | 'acceptee' | 'refusee'
interface Req {
  id: number; full_name: string; first_name: string; email: string; phone: string; address: string | null; profession: string | null
  heard_from: string | null; motivation: string | null; answers: { question: string; answers: string[] }[] | null; status: Status; decision_note: string | null; member_id: number | null
  reviewer?: { id: number; name: string } | null; reviewed_at: string | null; created_at: string
  suggested_ids: number[]; whatsapp_link: string | null
}
interface FreeMember { id: number; full_name: string; phone: string | null }
type Page = Paginated<Req> & { members: FreeMember[] }
type Decided = Req & { mail_sent: boolean }

const TABS: [Status, string, string][] = [
  ['en_attente', 'À examiner', 'Aucune demande à examiner.'],
  ['acceptee', 'Acceptées', 'Aucune demande acceptée.'],
  ['refusee', 'Refusées', 'Aucune demande refusée.'],
]

function DecisionModal({ req, accept, members, onClose, onDone }: { req: Req; accept: boolean; members: FreeMember[]; onClose: () => void; onDone: (r: Decided) => void }) {
  const suggested = members.filter((m) => req.suggested_ids.includes(m.id))
  const others = members.filter((m) => !req.suggested_ids.includes(m.id))
  // Rien n'est choisi d'avance quand une fiche ressemble : le responsable doit trancher.
  const [memberId, setMemberId] = useState(suggested.length ? '' : 'new')
  const [note, setNote] = useState('')
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const label = (m: FreeMember) => `${m.full_name}${m.phone ? ` · ${m.phone}` : ''}`

  const submit = async () => {
    setBusy(true)
    setError(null)
    try {
      onDone(await api.post<Decided>(`/admin/membership-requests/${req.id}/${accept ? 'accept' : 'refuse'}`,
        accept ? { member_id: memberId === 'new' ? null : Number(memberId) } : { decision_note: note || null }))
    } catch (e) {
      setError(e)
      setBusy(false)
    }
  }
  return (
    <Modal title={`${accept ? 'Accepter' : 'Refuser'} la demande de ${req.full_name} ?`} onClose={onClose}
      footer={<><button className="btn btn-ghost" onClick={onClose}>Retour</button>
        <button className={accept ? 'btn' : 'btn btn-danger'} disabled={busy || (accept && !memberId)} onClick={submit}>{accept ? 'Accepter' : 'Refuser'}</button></>}>
      <div className="stack">
        <ErrorBox error={error} />
        {accept ? (
          <>
            {!!suggested.length && <div className="alert alert-info">Une fiche membre ressemble à cette personne. Si c'est bien elle, reliez-la pour garder son historique de cotisations.</div>}
            <Field label="Fiche membre">
              <select className="input" value={memberId} onChange={(e) => setMemberId(e.target.value)}>
                {!!suggested.length && <option value="" disabled>Choisir…</option>}
                {!!suggested.length && <optgroup label="Fiche ressemblante">{suggested.map((m) => <option key={m.id} value={m.id}>{label(m)}</option>)}</optgroup>}
                <option value="new">Nouveau membre : créer sa fiche</option>
                {!!others.length && <optgroup label="Autres membres sans compte">{others.map((m) => <option key={m.id} value={m.id}>{label(m)}</option>)}</optgroup>}
              </select>
            </Field>
            <p className="muted small" style={{ margin: 0 }}>La personne pourra se connecter et voir toutes les cotisations de cette fiche. Vérifiez bien son identité avant de relier une fiche existante.</p>
          </>
        ) : (
          <Field label="Motif" hint="facultatif, envoyé à la personne par e-mail"><textarea className="input" rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        )}
      </div>
    </Modal>
  )
}

export default function Requests() {
  useDocumentTitle("Demandes d'adhésion")
  const toast = useToast()
  const [status, setStatus] = useState<Status>('en_attente')
  const [page, setPage] = useState(1)
  const { data, loading, error, reload, setData } = useApi<Page>(`/admin/membership-requests?status=${status}&page=${page}`)
  const [deciding, setDeciding] = useState<{ req: Req; accept: boolean } | null>(null)
  const [welcome, setWelcome] = useState<Decided | null>(null)

  const show = (s: Status) => { setData(null); setPage(1); setStatus(s) }
  const done = (r: Decided) => {
    setDeciding(null)
    setWelcome(r.status === 'acceptee' ? r : null)
    toast(r.status === 'acceptee' ? `${r.full_name} fait maintenant partie du Daara.` : 'Demande refusée.')
    setPage(1)
    reload()
    window.dispatchEvent(new Event('daara:counts'))
  }

  return (
    <>
      <div className="page-title">
        <h1>Demandes d'adhésion</h1>
        <span className="spacer" />
        <Link to="/admin/adhesions/questions" className="btn btn-ghost">Modifier les questions</Link>
      </div>
      <div className="row" style={{ marginBottom: 16 }}>
        {TABS.map(([s, l]) => <button key={s} className={`btn btn-sm ${s === status ? '' : 'btn-ghost'}`} aria-pressed={s === status} onClick={() => show(s)}>{l}</button>)}
      </div>
      <ErrorBox error={error} />
      {welcome && (
        <div className="alert alert-success" style={{ marginBottom: 16 }}>
          <strong>Le compte de {welcome.full_name} est ouvert.</strong>{' '}
          {welcome.mail_sent ? 'Un e-mail vient de lui être envoyé.' : "L'e-mail n'a pas pu être envoyé : prévenez la personne."}
          {welcome.whatsapp_link && <div style={{ marginTop: 10 }}><a className="btn btn-sm" href={welcome.whatsapp_link} target="_blank" rel="noreferrer">Prévenir par WhatsApp</a></div>}
        </div>
      )}
      {loading && !data && <Spinner />}
      {data && !data.data.length && <Empty>{TABS.find(([s]) => s === status)![2]}</Empty>}
      <div className="stack">
        {data?.data.map((r) => (
          <article key={r.id} className="card card-body" style={{ borderLeft: r.status === 'en_attente' ? '4px solid var(--gold-500)' : undefined }}>
            <div className="row">
              <strong style={{ fontSize: '1.1rem' }}>{r.full_name}</strong>
              {!!r.suggested_ids.length && r.status === 'en_attente' && <span className="badge badge-gold">Peut-être déjà membre</span>}
              <span className="spacer" />
              <span className="muted small">{fmtDateTime(r.created_at)}</span>
            </div>
            <div className="small" style={{ margin: '4px 0 12px' }}>
              <a href={`tel:${r.phone.replace(/\s/g, '')}`}>{r.phone}</a> · <a href={`mailto:${r.email}`}>{r.email}</a>
            </div>
            <dl className="answers">
              {r.address && <><dt>Quartier et ville</dt><dd>{r.address}</dd></>}
              {r.profession && <><dt>Profession ou études</dt><dd>{r.profession}</dd></>}
              {r.heard_from && <><dt>A connu le Daara par</dt><dd>{r.heard_from}</dd></>}
              {r.answers?.map((a, i) => <Fragment key={i}><dt>{a.question}</dt><dd>{a.answers.join(' · ')}</dd></Fragment>)}
              {r.motivation && <><dt>Message</dt><dd className="pre">{r.motivation}</dd></>}
            </dl>
            {r.status === 'en_attente' ? (
              <div className="row">
                <button className="btn" onClick={() => setDeciding({ req: r, accept: true })}>Accepter</button>
                <button className="btn btn-danger" onClick={() => setDeciding({ req: r, accept: false })}>Refuser</button>
              </div>
            ) : (
              <div className="row small">
                <span className="muted">{r.status === 'acceptee' ? 'Acceptée' : 'Refusée'} le {fmtDateTime(r.reviewed_at)}{r.reviewer && ` par ${r.reviewer.name}`}{r.decision_note && ` · ${r.decision_note}`}</span>
                {r.member_id && <Link to={`/admin/membres/${r.member_id}`}>Voir la fiche</Link>}
                {r.whatsapp_link && <a href={r.whatsapp_link} target="_blank" rel="noreferrer">Prévenir par WhatsApp</a>}
              </div>
            )}
          </article>
        ))}
      </div>
      {data && <Pager page={data.current_page} last={data.last_page} onChange={setPage} />}
      {deciding && data && <DecisionModal {...deciding} members={data.members} onClose={() => setDeciding(null)} onDone={done} />}
    </>
  )
}
