import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { api } from '../lib/api'
import { currentPeriod, fmtMoney, fmtPeriod, METHOD_LABEL, today } from '../lib/format'
import type { Contribution, Member, Method } from '../lib/types'
import { ErrorBox, Field, fieldError, Modal, SearchIcon, StatusBadge } from './ui'

/** Les 12 derniers mois + les 3 prochains, pour choisir la période. */
function periodOptions() {
  const out: string[] = []
  const d = new Date()
  d.setDate(15)
  d.setMonth(d.getMonth() + 3)
  for (let i = 0; i < 18; i++) {
    out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
    d.setMonth(d.getMonth() - 1)
  }
  return out
}

interface Props {
  member?: Member | null
  /** Paiement à corriger (sinon : nouveau paiement). */
  edit?: Contribution | null
  monthlyFee?: number
  onClose: () => void
  onSaved: (c: Contribution) => void
}

export default function PaymentModal({ member: initialMember, edit, monthlyFee, onClose, onSaved }: Props) {
  const [member, setMember] = useState<Member | null>(initialMember ?? null)
  const [search, setSearch] = useState('')
  const [results, setResults] = useState<Member[]>([])
  const [form, setForm] = useState({
    amount: edit ? String(Number(edit.amount)) : monthlyFee ? String(monthlyFee) : '',
    paid_at: edit?.paid_at ?? today(),
    period: edit?.period ?? currentPeriod(),
    method: (edit?.method ?? 'especes') as Method,
    note: edit?.note ?? '',
    reason: '',
  })
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const periods = useMemo(periodOptions, [])

  useEffect(() => {
    if (member || search.trim().length < 2) {
      setResults([])
      return
    }
    const t = setTimeout(() => {
      api.get<{ data: Member[] }>(`/admin/members?search=${encodeURIComponent(search)}`).then((r) => setResults(r.data.filter((m) => m.active).slice(0, 8)))
    }, 250)
    return () => clearTimeout(t)
  }, [search, member])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!member) return
    setBusy(true)
    setError(null)
    try {
      const body = { member_id: member.id, amount: Number(form.amount.replace(',', '.')), paid_at: form.paid_at, period: form.period, method: form.method, note: form.note || null }
      const saved = edit
        ? await api.put<Contribution>(`/admin/contributions/${edit.id}`, { ...body, reason: form.reason })
        : await api.post<Contribution>('/admin/contributions', body)
      onSaved(saved)
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      title={edit ? `Corriger le paiement ${edit.receipt_number}` : 'Enregistrer un paiement'}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Annuler</button>
          <button form="pay-form" className="btn" disabled={busy || !member}>{busy ? 'Enregistrement…' : edit ? 'Enregistrer la correction' : 'Valider le paiement'}</button>
        </>
      }
    >
      <form id="pay-form" onSubmit={submit} className="stack">
        <ErrorBox error={error} />
        {/* 1. Choisir le membre */}
        {member ? (
          <div className="card card-body row" style={{ padding: 12, boxShadow: 'none' }}>
            <div>
              <div style={{ fontWeight: 700 }}>{member.full_name}</div>
              <div className="muted small">{member.phone}</div>
            </div>
            <span className="spacer" />
            <StatusBadge status={member.status} />
            {!initialMember && !edit && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setMember(null)}>Changer</button>}
          </div>
        ) : (
          <div>
            <Field label="Membre" hint="tapez un nom ou un numéro" error={fieldError(error, 'member_id')}>
              <div className="search">
                <SearchIcon />
                <input className="input" value={search} onChange={(e) => setSearch(e.target.value)} autoFocus placeholder="Ex. : Diop, 612…" />
              </div>
            </Field>
            {results.length > 0 && (
              <ul className="list card" style={{ marginTop: 8, padding: '0 12px' }}>
                {results.map((m) => (
                  <li key={m.id}>
                    <button type="button" className="link-btn" style={{ textDecoration: 'none', fontWeight: 600 }} onClick={() => setMember(m)}>{m.full_name}</button>
                    <span className="muted small">{m.phone}</span>
                    <span className="spacer" />
                    <StatusBadge status={m.status} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="grid-2">
          <Field label="Montant" hint={monthlyFee ? `cotisation : ${fmtMoney(monthlyFee)}` : undefined} error={fieldError(error, 'amount')}>
            <input className="input" inputMode="decimal" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required placeholder="5000" />
          </Field>
          <Field label="Date du paiement" error={fieldError(error, 'paid_at')}>
            <input className="input" type="date" max={today()} value={form.paid_at} onChange={(e) => setForm({ ...form, paid_at: e.target.value })} required />
          </Field>
          <Field label="Période concernée" error={fieldError(error, 'period')}>
            <select className="input" value={form.period} onChange={(e) => setForm({ ...form, period: e.target.value })}>
              {!periods.includes(form.period) && <option value={form.period}>{fmtPeriod(form.period)}</option>}
              {periods.map((p) => <option key={p} value={p}>{fmtPeriod(p)}</option>)}
            </select>
          </Field>
          <Field label="Mode de paiement" error={fieldError(error, 'method')}>
            <select className="input" value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value as Method })}>
              {Object.entries(METHOD_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Note" hint="facultative" error={fieldError(error, 'note')}>
          <input className="input" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} maxLength={500} />
        </Field>
        {edit && (
          <Field label="Motif de la correction" hint="obligatoire, conservé dans l'historique" error={fieldError(error, 'reason')}>
            <input className="input" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} required minLength={3} placeholder="Ex. : erreur de montant" />
          </Field>
        )}
      </form>
    </Modal>
  )
}

export function CancelModal({ contribution, onClose, onDone }: { contribution: Contribution; onClose: () => void; onDone: () => void }) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      await api.post(`/admin/contributions/${contribution.id}/cancel`, { reason })
      onDone()
    } catch (err) {
      setError(err)
      setBusy(false)
    }
  }
  return (
    <Modal
      title="Annuler ce paiement"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Retour</button>
          <button form="cancel-form" className="btn btn-danger" disabled={busy}>Confirmer l'annulation</button>
        </>
      }
    >
      <form id="cancel-form" onSubmit={submit} className="stack">
        <div className="alert alert-info">
          Le paiement <strong>{contribution.receipt_number}</strong> de <strong>{fmtMoney(contribution.amount)}</strong> ({fmtPeriod(contribution.period)}) ne sera pas effacé :
          il restera visible, barré, avec le motif, la date et votre nom.
        </div>
        <ErrorBox error={error} />
        <Field label="Motif de l'annulation" error={fieldError(error, 'reason')}>
          <input className="input" value={reason} onChange={(e) => setReason(e.target.value)} required minLength={3} autoFocus placeholder="Ex. : paiement saisi deux fois" />
        </Field>
      </form>
    </Modal>
  )
}
