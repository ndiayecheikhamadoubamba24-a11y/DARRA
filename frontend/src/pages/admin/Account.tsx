import { useState, type FormEvent } from 'react'
import { ErrorBox, Field, fieldError, useToast } from '../../components/ui'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { ROLE_LABEL } from '../../lib/format'
import { useDocumentTitle } from '../../lib/useApi'

export default function Account() {
  useDocumentTitle('Mon compte')
  const { user } = useAuth()
  const toast = useToast()
  const [form, setForm] = useState({ current_password: '', password: '', password_confirmation: '' })
  const [error, setError] = useState<unknown>(null)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    try {
      await api.post('/auth/password', form)
      setForm({ current_password: '', password: '', password_confirmation: '' })
      toast('Mot de passe modifié.')
    } catch (err) {
      setError(err)
    }
  }
  return (
    <>
      <div className="page-title"><h1>Mon compte</h1></div>
      <div className="card card-body" style={{ maxWidth: 520, marginBottom: 16 }}>
        <div><strong>{user?.name}</strong></div>
        <div className="muted">{user?.email} · {user && ROLE_LABEL[user.role]}</div>
      </div>
      <form onSubmit={submit} className="card card-body stack" style={{ maxWidth: 520 }}>
        <h3 style={{ margin: 0 }}>Changer mon mot de passe</h3>
        <ErrorBox error={error} />
        <Field label="Mot de passe actuel" error={fieldError(error, 'current_password')}>
          <input className="input" type="password" value={form.current_password} onChange={(e) => setForm({ ...form, current_password: e.target.value })} required autoComplete="current-password" />
        </Field>
        <Field label="Nouveau mot de passe" hint="8 caractères minimum" error={fieldError(error, 'password')}>
          <input className="input" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required autoComplete="new-password" />
        </Field>
        <Field label="Confirmer le nouveau mot de passe">
          <input className="input" type="password" value={form.password_confirmation} onChange={(e) => setForm({ ...form, password_confirmation: e.target.value })} required autoComplete="new-password" />
        </Field>
        <button className="btn">Enregistrer</button>
      </form>
    </>
  )
}
