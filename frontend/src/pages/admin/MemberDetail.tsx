import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import MemberFormModal from '../../components/MemberFormModal'
import PaymentModal, { CancelModal } from '../../components/PaymentModal'
import AuditList from '../../components/AuditList'
import { Empty, ErrorBox, initials, Spinner, StatusBadge, useToast } from '../../components/ui'
import { api, download, protectedImage } from '../../lib/api'
import { fmtDate, fmtMoney, fmtPeriod, fmtShort } from '../../lib/format'
import type { AuditEntry, Contribution, Member } from '../../lib/types'
import { useApi, useDocumentTitle } from '../../lib/useApi'

interface Detail {
  member: Member
  contributions: Contribution[]
  totals: { all: number; count: number; by_year: Record<string, number> }
  history: AuditEntry[]
  monthly_fee: number
}

export default function MemberDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const toast = useToast()
  const { data, loading, error, reload } = useApi<Detail>(`/admin/members/${id}`)
  const [paying, setPaying] = useState(false)
  const [editing, setEditing] = useState(false)
  const [correcting, setCorrecting] = useState<Contribution | null>(null)
  const [cancelling, setCancelling] = useState<Contribution | null>(null)
  const [photo, setPhoto] = useState<string | null>(null)
  const [showHistory, setShowHistory] = useState(false)
  useDocumentTitle(data?.member.full_name ?? 'Membre')

  useEffect(() => {
    if (!data?.member.has_photo) return setPhoto(null)
    let url: string | null = null
    protectedImage(`/admin/members/${data.member.id}/photo?v=${Date.now()}`).then((u) => setPhoto((url = u)))
    return () => {
      if (url) URL.revokeObjectURL(url)
    }
  }, [data?.member.id, data?.member.has_photo])

  if (loading && !data) return <Spinner />
  if (error) return <ErrorBox error={error} />
  if (!data) return null
  const { member: m, contributions, totals } = data
  const fee = data.monthly_fee

  const remove = async () => {
    if (!confirm(`Supprimer définitivement ${m.full_name} ? Cette action est impossible s'il a des cotisations.`)) return
    try {
      await api.del(`/admin/members/${m.id}`)
      toast('Membre supprimé.')
      nav('/admin/membres')
    } catch (e) {
      toast((e as Error).message, true)
    }
  }

  return (
    <>
      <Link to="/admin/membres" className="small no-print">← Tous les membres</Link>
      <div className="card card-body" style={{ marginTop: 10 }}>
        <div className="member-head">
          <span className="avatar lg">{photo ? <img src={photo} alt="" /> : initials(m.full_name)}</span>
          <div>
            <h1 style={{ fontSize: '1.5rem', margin: 0 }}>{m.full_name}</h1>
            <div className="muted">
              {m.phone && <a href={`tel:${m.phone.replace(/\s/g, '')}`}>{m.phone}</a>}
              {m.phone && ' · '}Inscrit(e) le {fmtDate(m.joined_at)}
            </div>
            {m.address && <div className="muted small">{m.address}</div>}
            <div style={{ marginTop: 6 }}><StatusBadge status={m.status} /></div>
          </div>
          <span className="spacer" />
          <div className="row no-print">
            <button className="btn btn-ghost btn-sm" onClick={() => setEditing(true)}>Modifier</button>
            <button className="btn btn-ghost btn-sm" onClick={() => window.print()}>Imprimer</button>
            {m.status === 'en_retard' && m.reminders_enabled && m.phone && (
              <Link to="/admin/rappels" className="btn btn-ghost btn-sm">💬 Rappel WhatsApp</Link>
            )}
            {m.active && <button className="btn btn-gold" onClick={() => setPaying(true)}>+ Enregistrer un paiement</button>}
          </div>
        </div>
        {m.notes && <p className="muted small pre" style={{ marginTop: 12, marginBottom: 0 }}>{m.notes}</p>}
        {!m.active && <div className="alert alert-info" style={{ marginTop: 12 }}>Ce membre est désactivé. Son historique reste conservé.</div>}
      </div>

      <div className="grid-2" style={{ marginTop: 16 }}>
        <div className="total-box">
          <div className="muted small">Total cotisé</div>
          <div className="v">{fmtMoney(totals.all)}</div>
          <div className="muted small">{totals.count} versement{totals.count > 1 ? 's' : ''}</div>
        </div>
        <div className="card card-body" style={{ padding: 14 }}>
          <div className="muted small" style={{ marginBottom: 6 }}>Par année</div>
          {Object.keys(totals.by_year).length ? (
            <div className="row" style={{ gap: 18 }}>
              {Object.entries(totals.by_year).sort(([a], [b]) => b.localeCompare(a)).map(([y, v]) => (
                <div key={y}><div className="small muted">{y}</div><strong>{fmtMoney(v)}</strong></div>
              ))}
            </div>
          ) : <span className="muted">—</span>}
        </div>
      </div>

      <h2 style={{ marginTop: 28, fontSize: '1.25rem' }}>Fiche de cotisation</h2>
      {!contributions.length ? (
        <Empty>Aucun versement enregistré pour ce membre.</Empty>
      ) : (
        <div className="card table-wrap">
          <table className="table responsive">
            <thead>
              <tr><th>Date</th><th>Période</th><th className="num">Montant</th><th>Mode</th><th>Reçu</th><th className="no-print" /></tr>
            </thead>
            <tbody>
              {contributions.map((c) => (
                <tr key={c.id} className={c.cancelled_at ? 'cancelled' : ''}>
                  <td data-label="Date">{fmtShort(c.paid_at)}</td>
                  <td data-label="Période">{fmtPeriod(c.period)}{c.note && <div className="muted small">{c.note}</div>}</td>
                  <td data-label="Montant" className="num amount">{fmtMoney(c.amount)}</td>
                  <td data-label="Mode">{c.method_label}</td>
                  <td data-label="Reçu">
                    <span className="small">{c.receipt_number}</span>
                    {c.cancelled_at && <div><span className="badge badge-red">Annulé</span> <span className="small">{c.cancel_reason}</span></div>}
                  </td>
                  <td className="no-print" style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <button className="btn btn-ghost btn-sm" title="Télécharger le reçu PDF" onClick={() => download(`/admin/contributions/${c.id}/receipt`, `recu-${c.receipt_number}.pdf`).catch((e) => toast(e.message, true))}>PDF</button>{' '}
                    {!c.cancelled_at && (
                      <>
                        <button className="btn btn-ghost btn-sm" onClick={() => setCorrecting(c)}>Corriger</button>{' '}
                        <button className="btn btn-danger btn-sm" onClick={() => setCancelling(c)}>Annuler</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr><td colSpan={2}>Total cotisé</td><td className="num">{fmtMoney(totals.all)}</td><td colSpan={3} /></tr>
            </tfoot>
          </table>
        </div>
      )}

      <div className="no-print" style={{ marginTop: 24 }}>
        <button className="link-btn" onClick={() => setShowHistory((s) => !s)}>{showHistory ? 'Masquer' : 'Afficher'} l'historique des modifications ({data.history.length})</button>
        {showHistory && <div className="card card-body" style={{ marginTop: 10 }}><AuditList entries={data.history} /></div>}
        {!contributions.length && <div style={{ marginTop: 16 }}><button className="btn btn-danger btn-sm" onClick={remove}>Supprimer ce membre</button></div>}
      </div>

      {paying && (
        <PaymentModal member={m} monthlyFee={fee} onClose={() => setPaying(false)} onSaved={(c) => { setPaying(false); toast(`Paiement ${c.receipt_number} enregistré.`); reload() }} />
      )}
      {correcting && (
        <PaymentModal member={m} edit={correcting} onClose={() => setCorrecting(null)} onSaved={() => { setCorrecting(null); toast('Correction enregistrée.'); reload() }} />
      )}
      {cancelling && (
        <CancelModal contribution={cancelling} onClose={() => setCancelling(null)} onDone={() => { setCancelling(null); toast('Paiement annulé.'); reload() }} />
      )}
      {editing && (
        <MemberFormModal member={m} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); toast('Fiche mise à jour.'); reload() }} />
      )}
    </>
  )
}
