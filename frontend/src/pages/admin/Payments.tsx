import { useState } from 'react'
import { Link } from 'react-router-dom'
import PaymentModal from '../../components/PaymentModal'
import { Empty, Pager, Spinner, useToast } from '../../components/ui'
import { download } from '../../lib/api'
import { fmtMoney, fmtPeriod, fmtShort, METHOD_LABEL } from '../../lib/format'
import type { Contribution, Paginated } from '../../lib/types'
import { useApi, useDocumentTitle } from '../../lib/useApi'

export default function Payments() {
  useDocumentTitle('Paiements')
  const toast = useToast()
  const [page, setPage] = useState(1)
  const [month, setMonth] = useState('')
  const [method, setMethod] = useState('')
  const [withCancelled, setWithCancelled] = useState(false)
  const [paying, setPaying] = useState(false)
  const q = new URLSearchParams({ page: String(page), month, method, with_cancelled: withCancelled ? '1' : '0' })
  const { data, loading, reload } = useApi<Paginated<Contribution>>(`/admin/contributions?${q}`)
  const year = month ? month.slice(0, 4) : String(new Date().getFullYear())

  return (
    <>
      <div className="page-title">
        <h1>Paiements</h1>
        <span className="spacer" />
        <button className="btn btn-ghost" onClick={() => download(`/admin/export?year=${year}`, `cotisations-${year}.xlsx`).catch((e) => toast(e.message, true))}>⬇ Export Excel {year}</button>
        <button className="btn btn-gold" onClick={() => setPaying(true)}>+ Enregistrer un paiement</button>
      </div>
      <div className="card card-body row" style={{ marginBottom: 16 }}>
        <label className="field">
          <span>Mois d'encaissement</span>
          <input className="input" type="month" value={month} onChange={(e) => { setMonth(e.target.value); setPage(1) }} />
        </label>
        <label className="field">
          <span>Mode</span>
          <select className="input" value={method} onChange={(e) => { setMethod(e.target.value); setPage(1) }}>
            <option value="">Tous</option>
            {Object.entries(METHOD_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </label>
        <label className="checkbox" style={{ alignSelf: 'end' }}>
          <input type="checkbox" checked={withCancelled} onChange={(e) => setWithCancelled(e.target.checked)} /> Afficher les annulés
        </label>
      </div>
      {loading && !data && <Spinner />}
      {data && !data.data.length && <Empty>Aucun paiement trouvé.</Empty>}
      {data && data.data.length > 0 && (
        <div className="card table-wrap">
          <table className="table responsive">
            <thead><tr><th>Date</th><th>Membre</th><th>Période</th><th className="num">Montant</th><th>Mode</th><th>Reçu</th><th>Saisi par</th></tr></thead>
            <tbody>
              {data.data.map((c) => (
                <tr key={c.id} className={c.cancelled_at ? 'cancelled' : ''}>
                  <td data-label="Date">{fmtShort(c.paid_at)}</td>
                  <td data-label="Membre"><Link to={`/admin/membres/${c.member_id}`}>{c.member?.full_name ?? `${c.member?.first_name} ${c.member?.last_name}`}</Link></td>
                  <td data-label="Période">{fmtPeriod(c.period)}</td>
                  <td data-label="Montant" className="num amount">{fmtMoney(c.amount)}</td>
                  <td data-label="Mode">{c.method_label}</td>
                  <td data-label="Reçu">
                    <button className="link-btn small" onClick={() => download(`/admin/contributions/${c.id}/receipt`, `recu-${c.receipt_number}.pdf`).catch((e) => toast(e.message, true))}>{c.receipt_number}</button>
                    {c.cancelled_at && <> <span className="badge badge-red">Annulé</span></>}
                  </td>
                  <td data-label="Saisi par" className="small muted">{c.recorder?.name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && <Pager page={data.current_page} last={data.last_page} onChange={setPage} />}
      {paying && <PaymentModal onClose={() => setPaying(false)} onSaved={(c) => { setPaying(false); toast(`Paiement ${c.receipt_number} enregistré.`); reload() }} />}
    </>
  )
}
