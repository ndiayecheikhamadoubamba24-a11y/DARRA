import { useState } from 'react'
import { Link } from 'react-router-dom'
import PaymentModal from '../../components/PaymentModal'
import { Spinner, useToast } from '../../components/ui'
import { useAuth } from '../../lib/auth'
import { currentPeriod, fmtMoney, fmtMonthShort, fmtPeriod, fmtShort } from '../../lib/format'
import type { Contribution } from '../../lib/types'
import { useApi, useDocumentTitle } from '../../lib/useApi'

interface Dash {
  unread_messages: number
  posts_published: number
  pending_requests?: number
  period?: string
  monthly_fee?: number
  collected_this_month?: number
  collected_this_year?: number
  collected_all_time?: number
  members_total?: number
  members_active?: number
  members_up_to_date?: number
  members_late?: number
  late_members?: { id: number; full_name: string; phone: string | null; last_payment_at: string | null }[]
  monthly?: { month: string; total: number }[]
  recent?: (Contribution & { member: { id: number; first_name: string; last_name: string } })[]
}

/** 75000 → « 75k », 1250000 → « 1,3M » pour tenir au-dessus des barres. */
const compact = (n: number) => (n >= 1e6 ? `${(n / 1e6).toLocaleString('fr-FR', { maximumFractionDigits: 1 })}M` : n >= 1e4 ? `${Math.round(n / 1e3)}k` : Math.round(n).toLocaleString('fr-FR'))

export default function Dashboard() {
  useDocumentTitle('Tableau de bord')
  const { user, can } = useAuth()
  const toast = useToast()
  const { data, loading, reload } = useApi<Dash>('/admin/dashboard')
  const [paying, setPaying] = useState(false)
  if (loading && !data) return <Spinner />
  if (!data) return null

  const finance = can('tresorier') && data.monthly
  const max = Math.max(1, ...(data.monthly ?? []).map((m) => m.total))
  const rate = data.members_active ? Math.round(((data.members_up_to_date ?? 0) / data.members_active) * 100) : 0

  return (
    <>
      <div className="page-title">
        <div>
          <h1>Salam, {user?.name.split(' ')[0]}</h1>
          <div className="muted">{finance ? `Situation de ${fmtPeriod(data.period ?? currentPeriod())}` : 'Bienvenue dans votre espace.'}</div>
        </div>
        <span className="spacer" />
        {finance && <button className="btn btn-gold btn-lg" onClick={() => setPaying(true)}>+ Enregistrer un paiement</button>}
        {can('editeur') && <Link to="/admin/evenements/nouveau" className="btn btn-ghost btn-lg">+ Événement</Link>}
        {can('editeur') && <Link to="/admin/publications/nouvelle" className="btn btn-ghost btn-lg">+ Actualité</Link>}
      </div>

      {!!data.pending_requests && (
        <Link to="/admin/adhesions" className="alert alert-info" style={{ display: 'block', marginBottom: 16 }}>
          <strong>{data.pending_requests} demande{data.pending_requests > 1 ? 's' : ''} d'adhésion à examiner</strong> →
        </Link>
      )}

      {finance && (
        <>
          <div className="stats">
            <div className="card stat accent">
              <div className="label">Collecté ce mois-ci</div>
              <div className="value">{fmtMoney(data.collected_this_month)}</div>
              <div className="sub">Cette année : {fmtMoney(data.collected_this_year)}</div>
            </div>
            <div className="card stat">
              <div className="label">Membres à jour</div>
              <div className="value">{data.members_up_to_date} <span className="small muted">/ {data.members_active}</span></div>
              <div className="sub">{rate} % des membres actifs</div>
            </div>
            <Link to="/admin/membres?status=en_retard" className="card stat warn" style={{ textDecoration: 'none' }}>
              <div className="label">En retard</div>
              <div className="value">{data.members_late}</div>
              <div className="sub">Voir la liste →</div>
            </Link>
            <div className="card stat">
              <div className="label">Total depuis le début</div>
              <div className="value">{fmtMoney(data.collected_all_time)}</div>
              <div className="sub">{data.members_total} membres inscrits</div>
            </div>
          </div>

          <div className="dash-grid">
            <div className="card card-body">
              <h3 className="card-title">Évolution des 12 derniers mois</h3>
              <div className="bars" role="img" aria-label="Montants collectés par mois">
                {data.monthly!.map((m, i) => (
                  <div key={m.month} className={`bar ${i === data.monthly!.length - 1 ? 'current' : ''}`} title={`${fmtPeriod(m.month)} : ${fmtMoney(m.total)}`}>
                    <div className="fill" style={{ height: `${(m.total / max) * 85}%` }}>{m.total > 0 && <span>{compact(m.total)}</span>}</div>
                    <div className="lbl">{fmtMonthShort(m.month)}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="card card-body">
              <div className="row" style={{ marginBottom: 6 }}>
                <h3 className="card-title" style={{ margin: 0 }}>Membres en retard</h3>
                <span className="spacer" />
                <Link to="/admin/membres?status=en_retard" className="small">Tout voir</Link>
              </div>
              {data.late_members!.length ? (
                <ul className="list">
                  {data.late_members!.map((m) => (
                    <li key={m.id}>
                      <Link to={`/admin/membres/${m.id}`} style={{ fontWeight: 600 }}>{m.full_name}</Link>
                      <span className="spacer" />
                      <span className="muted small">{m.last_payment_at ? `dernier : ${fmtShort(m.last_payment_at)}` : 'aucun paiement'}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted">Tout le monde est à jour. Alhamdoulillah !</p>
              )}
            </div>
          </div>

          <div className="card card-body" style={{ marginTop: 18 }}>
            <div className="row" style={{ marginBottom: 6 }}>
              <h3 className="card-title" style={{ margin: 0 }}>Derniers paiements</h3>
              <span className="spacer" />
              <Link to="/admin/paiements" className="small">Tous les paiements</Link>
            </div>
            <ul className="list">
              {data.recent!.map((c) => (
                <li key={c.id}>
                  <Link to={`/admin/membres/${c.member_id}`} style={{ fontWeight: 600 }}>{c.member.first_name} {c.member.last_name}</Link>
                  <span className="muted small">{fmtPeriod(c.period)} · {c.method_label}</span>
                  <span className="spacer" />
                  <strong>{fmtMoney(c.amount)}</strong>
                  <span className="muted small">{fmtShort(c.paid_at)}</span>
                </li>
              ))}
              {!data.recent!.length && <li className="muted">Aucun paiement pour le moment.</li>}
            </ul>
          </div>
        </>
      )}

      {can('editeur') && (
        <div className="stats" style={{ marginTop: 18 }}>
          <Link to="/admin/messages" className="card stat" style={{ textDecoration: 'none' }}>
            <div className="label">Messages non lus</div>
            <div className="value">{data.unread_messages}</div>
            <div className="sub">Formulaire de contact</div>
          </Link>
          <Link to="/admin/publications" className="card stat" style={{ textDecoration: 'none' }}>
            <div className="label">Publications en ligne</div>
            <div className="value">{data.posts_published}</div>
            <div className="sub">Actualités et événements</div>
          </Link>
        </div>
      )}

      {paying && (
        <PaymentModal
          monthlyFee={data.monthly_fee}
          onClose={() => setPaying(false)}
          onSaved={(c) => {
            setPaying(false)
            toast(`Paiement ${c.receipt_number} enregistré.`)
            reload()
          }}
        />
      )}
    </>
  )
}
