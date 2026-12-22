import { useState, type FormEvent } from 'react'
import { api } from '../lib/api'
import { today } from '../lib/format'
import type { Member } from '../lib/types'
import { ErrorBox, Field, fieldError, Modal } from './ui'

export default function MemberFormModal({ member, onClose, onSaved }: { member?: Member | null; onClose: () => void; onSaved: (m: Member) => void }) {
  const [form, setForm] = useState({
    first_name: member?.first_name ?? '',
    last_name: member?.last_name ?? '',
    phone: member?.phone ?? '',
    address: member?.address ?? '',
    joined_at: member?.joined_at ?? today(),
    notes: member?.notes ?? '',
    active: member?.active ?? true,
    reminders_enabled: member?.reminders_enabled ?? true,
  })
  const [photo, setPhoto] = useState<File | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const fd = new FormData()
    Object.entries(form).forEach(([k, v]) => fd.append(k, typeof v === 'boolean' ? (v ? '1' : '0') : v))
    if (photo) fd.append('photo', photo)
    try {
      const saved = member ? await api.put<Member>(`/admin/members/${member.id}`, fd) : await api.post<Member>('/admin/members', fd)
      onSaved(saved)
    } catch (err) {
      setError(err)
      setBusy(false)
    }
  }

  return (
    <Modal
      title={member ? 'Modifier le membre' : 'Inscrire un nouveau membre'}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Annuler</button>
          <button form="member-form" className="btn" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}</button>
        </>
      }
    >
      <form id="member-form" onSubmit={submit} className="stack">
        <ErrorBox error={error} />
        <div className="grid-2">
          <Field label="Prénom" error={fieldError(error, 'first_name')}>
            <input className="input" value={form.first_name} onChange={set('first_name')} required autoFocus />
          </Field>
          <Field label="Nom" error={fieldError(error, 'last_name')}>
            <input className="input" value={form.last_name} onChange={set('last_name')} required />
          </Field>
          <Field label="Téléphone" error={fieldError(error, 'phone')}>
            <input className="input" type="tel" value={form.phone} onChange={set('phone')} placeholder="+221 77 …" />
          </Field>
          <Field label="Date d'inscription" error={fieldError(error, 'joined_at')}>
            <input className="input" type="date" value={form.joined_at} onChange={set('joined_at')} required />
          </Field>
        </div>
        <Field label="Adresse" error={fieldError(error, 'address')}>
          <input className="input" value={form.address} onChange={set('address')} />
        </Field>
        <Field label="Photo" hint="facultative, reste privée" error={fieldError(error, 'photo')}>
          <input className="input" type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
        </Field>
        <Field label="Remarques" hint="facultatif" error={fieldError(error, 'notes')}>
          <textarea className="input" rows={3} value={form.notes} onChange={set('notes')} />
        </Field>
        <label className="checkbox">
          <input type="checkbox" checked={form.reminders_enabled} onChange={(e) => setForm({ ...form, reminders_enabled: e.target.checked })} />
          Accepte les rappels de cotisation par WhatsApp
        </label>
        {member && (
          <label className="checkbox">
            <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
            Membre actif <span className="muted small">(décocher pour désactiver sans rien effacer)</span>
          </label>
        )}
      </form>
    </Modal>
  )
}
