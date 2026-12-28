import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import PasswordForm from '../../components/PasswordForm'
import { Empty, ErrorBox, Spinner, StatusBadge, useToast } from '../../components/ui'
import { download } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { fmtDate, fmtMoney, fmtPeriod, fmtShort } from '../../lib/format'
import type { Contribution, Member } from '../../lib/types'
import { useApi, useDocumentTitle } from '../../lib/useApi'

interface Space {
  period: string
  monthly_fee: number
  member: Pick<Member, 'full_name' | 'phone' | 'address' | 'joined_at' | 'active' | 'status' | 'paid_for_period'>
  totals: { all: number; count: number; by_year: Record<string, number> }
  contributions: Pick<Contribution, 'id' | 'receipt_number' | 'amount' | 'paid_at' | 'period' | 'method_label' | 'cancelled_at'>[]
}

/** Espace personnel : le membre consulte ses cotisations et télécharge ses reçus. */
export default function MySpace() {
  useDocumentTitle('Mon espace', null, true)
  const { user, loading: authLoading, logout } = useAuth()
  const toast = useToast()
  const { data, error } = useApi<Space>(user?.has_member ? '/member' : null)
  const [showPassword, setShowPassword] = useState(false)

  if (authLoading) return <Spinner />
  if (!user) return <Navigate to="/connexion" replace state={{ from: '/mon-espace' }} />
  if (!user.has_member && user.role !== 'membre') return <Navigate to="/admin" replace />

  const receipt = (c: Space['contributions'][number]) =>
    download(`/member/contributions/${c.id}/receipt`, `recu-${c.receipt_number}.pdf`).catch((e) => toast(e.message, true))

  return (
    <>
      <div className="page-hero">
        <div className="container">
          <div className="eyebrow" style={{ color: 'var(--gold-500)' }}>Mon espace</div>
          <h1>Salam, {user.name.split(' ')[0]}</h1>
          <p>Vos cotisations et vos reçus.</p>
        </div>
      </div>
      <section className="section">
        <div className="container stack" style={{ gap: 18 }}>
          <ErrorBox error={error} />
          {!user.has_member && <div className="alert alert-info">Votre compte n'est relié à aucune fiche membre. Contactez un responsable du Daara.</div>}
          {user.has_member && !data && !error && <Spinner />}
          {data && (
            <>
              <div className="stats">
                <div className="card stat">
                  <div className="label">{fmtPeriod(data.period)}</div>
                  <div style={{ margin: '8px 0' }}><StatusBadge status={data.member.status} /></div>
                  <div className="sub">Versé ce mois : {fmtMoney(data.member.paid_for_period)}{data.monthly_fee > 0 && ` sur ${fmtMoney(data.monthly_fee)}`}</div>
                </div>
                <div className="card stat accent">
                  <div className="label">Total cotisé</div>
                  <div className="value">{fmtMoney(data.totals.all)}</div>
                  <div className="sub">{data.totals.count} versement{data.totals.count > 1 ? 's' : ''}</div>
                </div>
                <div className="card stat">
                  <div className="label">Par année</div>
                  {Object.entries(data.totals.by_year).sort(([a], [b]) => b.localeCompare(a)).map(([y, v]) => <div key={y}>{y} : <strong>{fmtMoney(v)}</strong></div>)}
                  {!data.totals.count && <div className="muted">Aucun versement</div>}
                </div>
              </div>

              <h2 style={{ margin: '10px 0 0', fontSize: '1.35rem' }}>Mes cotisations</h2>
              {!data.contributions.length ? <Empty>Aucun versement enregistré pour le moment.</Empty> : (
                <div className="card table-wrap">
                  <table className="table responsive">
                    <thead><tr><th>Date</th><th>Période</th><th className="num">Montant</th><th>Mode</th><th>N° de reçu</th><th /></tr></thead>
                    <tbody>
                      {data.contributions.map((c) => (
                        <tr key={c.id} className={c.cancelled_at ? 'cancelled' : ''}>
                          <td data-label="Date">{fmtShort(c.paid_at)}</td>
                          <td data-label="Période">{fmtPeriod(c.period)}</td>
                          <td data-label="Montant" className="num amount">{fmtMoney(c.amount)}</td>
                          <td data-label="Mode">{c.method_label}</td>
                          <td data-label="N° de reçu"><span className="small">{c.receipt_number}</span>{c.cancelled_at && <> <span className="badge badge-red">Annulé</span></>}</td>
                          <td style={{ textAlign: 'right' }}><button className="btn btn-ghost btn-sm" onClick={() => receipt(c)}>Reçu PDF</button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <p className="muted small" style={{ margin: 0 }}>Une erreur dans vos versements ? <Link to="/contact">Écrivez aux responsables</Link>.</p>

              <div className="card card-body">
                <h3 className="card-title">Mes informations</h3>
                <div>{data.member.full_name} · {user.email}</div>
                <div className="muted">{[data.member.phone, data.member.address].filter(Boolean).join(' · ')}</div>
                <div className="muted small">Membre depuis le {fmtDate(data.member.joined_at)}</div>
              </div>
            </>
          )}
          <div className="row">
            <button className="btn btn-ghost" onClick={() => setShowPassword((s) => !s)}>Changer mon mot de passe</button>
            {user.role !== 'membre' && <Link to="/admin" className="btn btn-ghost">Espace des responsables</Link>}
            <button className="btn btn-ghost" onClick={logout}>Me déconnecter</button>
          </div>
          {showPassword && <PasswordForm />}
        </div>
      </section>
    </>
  )
}
