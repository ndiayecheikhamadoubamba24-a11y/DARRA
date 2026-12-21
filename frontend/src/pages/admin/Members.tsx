import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import MemberFormModal from '../../components/MemberFormModal'
import PaymentModal from '../../components/PaymentModal'
import { Empty, ErrorBox, initials, SearchIcon, Spinner, StatusBadge, useToast } from '../../components/ui'
import { download } from '../../lib/api'
import { currentPeriod, fmtMoney, fmtPeriod, fmtShort } from '../../lib/format'
import type { Member } from '../../lib/types'
import { useApi, useDocumentTitle } from '../../lib/useApi'

interface Resp { period: string; monthly_fee: number; data: Member[] }

export default function Members() {
  useDocumentTitle('Membres')
  const nav = useNavigate()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState(params.get('q') ?? '')
  const [debounced, setDebounced] = useState(search)
  const status = params.get('status') ?? ''
  const period = params.get('period') ?? currentPeriod()
  const [creating, setCreating] = useState(false)
  const [paying, setPaying] = useState<Member | null>(null)

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 250)
    return () => clearTimeout(t)
  }, [search])

  const { data, loading, error, reload } = useApi<Resp>(`/admin/members?search=${encodeURIComponent(debounced)}&period=${period}`)
  const list = useMemo(() => (data?.data ?? []).filter((m) => !status || m.status === status), [data, status])
  const counts = useMemo(() => {
    const c = { a_jour: 0, en_retard: 0, inactif: 0 }
    data?.data.forEach((m) => m.status && c[m.status]++)
    return c
  }, [data])

  const setParam = (k: string, v: string) => {
    const p = new URLSearchParams(params)
    if (v) p.set(k, v)
    else p.delete(k)
    setParams(p, { replace: true })
  }

  return (
    <>
      <div className="page-title">
        <h1>Membres</h1>
        <span className="spacer" />
        <button className="btn btn-ghost" onClick={() => download(`/admin/export?period=${period}&year=${period.slice(0, 4)}`, 'cotisations.xlsx').catch((e) => toast(e.message, true))}>
          ⬇ Export Excel
        </button>
        <button className="btn" onClick={() => setCreating(true)}>+ Nouveau membre</button>
      </div>

      <div className="card card-body stack" style={{ marginBottom: 16 }}>
        <div className="row">
          <div className="search">
            <SearchIcon />
            <input className="input" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher par nom ou téléphone…" aria-label="Rechercher un membre" autoFocus />
          </div>
          <label className="field" style={{ minWidth: 180 }}>
            <span className="visually-hidden">Période</span>
            <input className="input" type="month" value={period} onChange={(e) => setParam('period', e.target.value)} aria-label="Période" />
          </label>
        </div>
        <div className="tabs" role="tablist">
          {[
            ['', `Tous (${data?.data.length ?? 0})`],
            ['a_jour', `À jour (${counts.a_jour})`],
            ['en_retard', `En retard (${counts.en_retard})`],
            ['inactif', `Inactifs (${counts.inactif})`],
          ].map(([k, l]) => (
            <button key={k} className={status === k ? 'on' : ''} onClick={() => setParam('status', k)}>{l}</button>
          ))}
        </div>
        <div className="muted small">Statut calculé pour <strong>{fmtPeriod(period)}</strong>{data?.monthly_fee ? ` · cotisation attendue : ${fmtMoney(data.monthly_fee)}` : ''}</div>
      </div>

      <ErrorBox error={error} />
      {loading && !data && <Spinner />}
      {data && !list.length && <Empty>{search ? 'Aucun membre ne correspond à cette recherche.' : 'Aucun membre dans cette catégorie.'}</Empty>}
      {list.length > 0 && (
        <div className="card table-wrap">
          <table className="table responsive">
            <thead>
              <tr><th>Membre</th><th>Téléphone</th><th>Statut</th><th className="num">Total cotisé</th><th>Dernier paiement</th><th /></tr>
            </thead>
            <tbody>
              {list.map((m) => (
                <tr key={m.id} className="clickable" onClick={() => nav(`/admin/membres/${m.id}`)}>
                  <td data-label="Membre">
                    <div className="row" style={{ gap: 10, flexWrap: 'nowrap' }}>
                      <span className="avatar" aria-hidden="true">{initials(m.full_name)}</span>
                      <strong>{m.full_name}</strong>
                    </div>
                  </td>
                  <td data-label="Téléphone">{m.phone}</td>
                  <td data-label="Statut"><StatusBadge status={m.status} /></td>
                  <td data-label="Total cotisé" className="num">{fmtMoney(m.total_paid)}</td>
                  <td data-label="Dernier paiement">{fmtShort(m.last_payment_at) || '—'}</td>
                  <td onClick={(e) => e.stopPropagation()} style={{ textAlign: 'right' }}>
                    {m.active && <button className="btn btn-sm btn-gold" onClick={() => setPaying(m)}>+ Paiement</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <button className="btn btn-lg fab" onClick={() => setCreating(true)}>+ Membre</button>

      {creating && (
        <MemberFormModal
          onClose={() => setCreating(false)}
          onSaved={(m) => {
            setCreating(false)
            toast(`${m.first_name} ${m.last_name} est inscrit(e).`)
            nav(`/admin/membres/${m.id}`)
          }}
        />
      )}
      {paying && (
        <PaymentModal
          member={paying}
          monthlyFee={data?.monthly_fee}
          onClose={() => setPaying(null)}
          onSaved={(c) => {
            setPaying(null)
            toast(`Paiement ${c.receipt_number} enregistré.`)
            reload()
          }}
        />
      )}
    </>
  )
}
