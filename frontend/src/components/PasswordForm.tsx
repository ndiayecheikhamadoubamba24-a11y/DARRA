import { useState, type FormEvent } from 'react'
import { api } from '../lib/api'
import { ErrorBox, Field, fieldError, useToast } from './ui'
import { t } from '../lib/i18n'

const EMPTY = { current_password: '', password: '', password_confirmation: '' }

/** Changement de mot de passe, pour les responsables comme pour les membres. */
export default function PasswordForm() {
  const toast = useToast()
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState<unknown>(null)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    try {
      await api.post('/auth/password', form)
      setForm(EMPTY)
      toast(t('Mot de passe modifié.'))
    } catch (err) {
      setError(err)
    }
  }
  return (
    <form onSubmit={submit} className="card card-body stack" style={{ maxWidth: 520 }}>
      <h3 style={{ margin: 0 }}>{t('Changer mon mot de passe')}</h3>
      <ErrorBox error={error} />
      <Field label={t('Mot de passe actuel')} error={fieldError(error, 'current_password')}>
        <input className="input" type="password" value={form.current_password} onChange={(e) => setForm({ ...form, current_password: e.target.value })} required autoComplete="current-password" />
      </Field>
      <Field label={t('Nouveau mot de passe')} hint={t('8 caractères minimum')} error={fieldError(error, 'password')}>
        <input className="input" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required autoComplete="new-password" />
      </Field>
      <Field label={t('Confirmer le nouveau mot de passe')}>
        <input className="input" type="password" value={form.password_confirmation} onChange={(e) => setForm({ ...form, password_confirmation: e.target.value })} required autoComplete="new-password" />
      </Field>
      <button className="btn">{t('Enregistrer')}</button>
    </form>
  )
}
