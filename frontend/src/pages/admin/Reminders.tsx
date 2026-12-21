import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Empty, ErrorBox, Modal, Pager, Spinner, useToast } from '../../components/ui'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { currentPeriod, fmtDateTime, fmtPeriod, fmtShort } from '../../lib/format'
import type { Paginated, Reminder, ReminderCandidate } from '../../lib/types'
import { useApi, useDocumentTitle } from '../../lib/useApi'

interface Preview {
  period: string
  api_configured: boolean
  auto_enabled: boolean
  reminder_day: number
  candidates: ReminderCandidate[]
}

const STATUS = {
  ouvert: <span className="badge badge-gold">Ouvert dans WhatsApp</span>,
  envoye: <span className="badge badge-ok">Envoyé</span>,
  echec: <span className="badge badge-red">Échec</span>,
}

export default function Reminders() {
  useDocumentTitle('Rappels WhatsApp')
  const [tab, setTab] = useState<'todo' | 'history'>('todo')
  const [period, setPeriod] = useState(currentPeriod())
  return (
    <>
      <div className="page-title">
        <div>
          <h1>Rappels WhatsApp</h1>
          <div className="muted">Relancer les membres en retard pour {fmtPeriod(period)}.</div>
        </div>
        <span className="spacer" />
        <input className="input" type="month" value={period} onChange={(e) => e.target.value && setPeriod(e.target.value)} aria-label="Période" style={{ width: 200 }} />
      </div>
      <div className="tabs" style={{ marginBottom: 16 }}>
        <button className={tab === 'todo' ? 'on' : ''} onClick={() => setTab('todo')}>À relancer</button>
        <button className={tab === 'history' ? 'on' : ''} onClick={() => setTab('history')}>Historique</button>
      </div>
      {tab === 'todo' ? <ToRemind period={period} /> : <History period={period} />}
    </>
  )
}

function ToRemind({ period }: { period: string }) {
  const toast = useToast()
  const { can } = useAuth()
  const { data, loading, error, reload } = useApi<Preview>(`/admin/reminders/preview?period=${period}`)
  const [open, setOpen] = useState<number | null>(null)
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [confirming, setConfirming] = useState(false)
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState<unknown>(null)

  const sendable = useMemo(() => (data?.candidates ?? []).filter((c) => c.can_send), [data])
  const blocked = useMemo(() => (data?.candidates ?? []).filter((c) => !c.can_send), [data])

  if (loading && !data) return <Spinner />
  if (error) return <ErrorBox error={error} />
  if (!data) return null

  const openWhatsApp = (c: ReminderCandidate) => {
    // On garde la trace, sans bloquer l'ouverture de WhatsApp.
    api.post('/admin/reminders/link', { member_id: c.member.id, period }).then(reload).catch(() => undefined)
  }

  const toggle = (id: number) => {
    const s = new Set(selected)
    if (s.has(id)) s.delete(id)
    else s.add(id)
    setSelected(s)
  }

  const sendApi = async () => {
    setSending(true)
    setSendError(null)
    try {
      const r = await api.post<{ sent: number; failed: { member_id: number; error: string }[] }>('/admin/reminders/send', { period, member_ids: [...selected] })
      setConfirming(false)
      setSelected(new Set())
      toast(r.failed.length ? `${r.sent} envoyé(s), ${r.failed.length} échec(s) — voir l'historique.` : `${r.sent} rappel(s) envoyé(s).`, r.failed.length > 0)
      reload()
    } catch (e) {
      setSendError(e)
    } finally {
      setSending(false)
    }
  }

  return (
    <>
      <div className={`alert ${data.api_configured ? 'alert-success' : 'alert-info'}`} style={{ marginBottom: 16 }}>
        {data.api_configured ? (
          <>
            <strong>Envoi automatique disponible.</strong>{' '}
            {data.auto_enabled ? `Les rappels partent seuls le ${data.reminder_day} de chaque mois, une fois par membre.` : "L'envoi mensuel automatique est désactivé."}
          </>
        ) : (
          <>
            <strong>Mode « lien ».</strong> Touchez « Ouvrir WhatsApp » : le message s'ouvre déjà écrit dans votre WhatsApp, il ne reste qu'à appuyer sur Envoyer.
            L'envoi entièrement automatique demande la configuration de l'API WhatsApp sur le serveur (voir le README).
          </>
        )}{' '}
        {can() && <Link to="/admin/parametres">Modifier le message</Link>}
      </div>

      {!data.candidates.length && <Empty>Aucun membre en retard pour {fmtPeriod(period)}. Alhamdoulillah !</Empty>}

      {sendable.length > 0 && (
        <div className="card">
          {data.api_configured && (
            <div className="row" style={{ padding: '12px 16px', borderBottom: '1px solid var(--line)' }}>
              <label className="checkbox" style={{ minHeight: 0 }}>
                <input
                  type="checkbox"
                  checked={selected.size === sendable.length}
                  onChange={(e) => setSelected(e.target.checked ? new Set(sendable.map((c) => c.member.id)) : new Set())}
                />
                Tout sélectionner
              </label>
              <span className="spacer" />
              <button className="btn btn-sm" disabled={!selected.size} onClick={() => setConfirming(true)}>Envoyer automatiquement ({selected.size})</button>
            </div>
          )}
          <ul className="list" style={{ padding: '0 16px' }}>
            {sendable.map((c) => (
              <li key={c.member.id} style={{ flexWrap: 'wrap' }}>
                {data.api_configured && (
                  <input type="checkbox" checked={selected.has(c.member.id)} onChange={() => toggle(c.member.id)} aria-label={`Sélectionner ${c.member.full_name}`} style={{ width: 20, height: 20 }} />
                )}
                <div style={{ minWidth: 180, flex: 1 }}>
                  <Link to={`/admin/membres/${c.member.id}`} style={{ fontWeight: 700 }}>{c.member.full_name}</Link>
                  <div className="muted small">
                    +{c.phone} · {c.member.last_payment_at ? `dernier paiement ${fmtShort(c.member.last_payment_at)}` : 'aucun paiement'}
                  </div>
                  {c.reminded_count > 0 && <div className="small" style={{ color: 'var(--gold-600)' }}>Déjà relancé {c.reminded_count} fois · {fmtDateTime(c.last_reminded_at)}</div>}
                </div>
                <button className="btn btn-ghost btn-sm" onClick={() => setOpen(open === c.member.id ? null : c.member.id)}>{open === c.member.id ? 'Masquer' : 'Voir le message'}</button>
                <a className="btn btn-sm" style={{ background: '#1f9d55' }} href={c.link ?? '#'} target="_blank" rel="noreferrer" onClick={() => openWhatsApp(c)}>
                  Ouvrir WhatsApp
                </a>
                {open === c.member.id && (
                  <div className="pre small" style={{ flexBasis: '100%', background: '#e7f6ec', borderRadius: 10, padding: 12, marginTop: 4 }}>{c.message}</div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {blocked.length > 0 && (
        <div className="card card-body" style={{ marginTop: 16 }}>
          <h3 className="card-title">Impossible à relancer par WhatsApp ({blocked.length})</h3>
          <ul className="list">
            {blocked.map((c) => (
              <li key={c.member.id}>
                <Link to={`/admin/membres/${c.member.id}`}>{c.member.full_name}</Link>
                <span className="spacer" />
                <span className="muted small">{c.reason === 'refuse' ? 'a refusé les rappels' : 'numéro absent ou invalide'}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {confirming && (
        <Modal
          title="Envoyer les rappels"
          onClose={() => setConfirming(false)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setConfirming(false)}>Annuler</button>
              <button className="btn" disabled={sending} onClick={sendApi}>{sending ? 'Envoi…' : `Envoyer ${selected.size} rappel(s)`}</button>
            </>
          }
        >
          <ErrorBox error={sendError} />
          <p>
            {selected.size} membre(s) vont recevoir le rappel de {fmtPeriod(period)} sur WhatsApp, avec le modèle de message approuvé par WhatsApp.
            Chaque envoi est enregistré dans l'historique.
          </p>
        </Modal>
      )}
    </>
  )
}

function History({ period }: { period: string }) {
  const [page, setPage] = useState(1)
  const { data, loading } = useApi<Paginated<Reminder>>(`/admin/reminders?period=${period}&page=${page}`)
  if (loading && !data) return <Spinner />
  if (!data?.data.length) return <Empty>Aucun rappel pour {fmtPeriod(period)}.</Empty>
  return (
    <>
      <div className="card table-wrap">
        <table className="table responsive">
          <thead><tr><th>Date</th><th>Membre</th><th>Mode</th><th>État</th><th>Par</th></tr></thead>
          <tbody>
            {data.data.map((r) => (
              <tr key={r.id}>
                <td data-label="Date">{fmtDateTime(r.created_at)}</td>
                <td data-label="Membre"><Link to={`/admin/membres/${r.member_id}`}>{r.member?.full_name}</Link></td>
                <td data-label="Mode">{r.mode === 'api' ? (r.automatic ? 'Automatique (mensuel)' : 'Automatique') : 'Lien WhatsApp'}</td>
                <td data-label="État">{STATUS[r.status]}{r.error && <div className="error-text">{r.error}</div>}</td>
                <td data-label="Par" className="muted small">{r.sender?.name ?? 'système'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager page={data.current_page} last={data.last_page} onChange={setPage} />
    </>
  )
}
