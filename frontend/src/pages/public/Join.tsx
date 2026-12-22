import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ErrorBox, Field, fieldError } from '../../components/ui'
import { api } from '../../lib/api'
import { useDocumentTitle } from '../../lib/useApi'

const EMPTY = {
  first_name: '', last_name: '', phone: '', address: '', profession: '', heard_from: '', motivation: '',
  email: '', password: '', password_confirmation: '', website: '',
}

/** Demande d'adhésion : elle part chez l'administrateur, qui l'accepte ou la refuse. */
export default function Join() {
  useDocumentTitle('Faire partie du Daara')
  const [form, setForm] = useState(EMPTY)
  const [consent, setConsent] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value })
  const err = (k: string) => fieldError(error, k)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await api.post('/public/membership', { ...form, consent })
      setForm(EMPTY)
      setSent(true)
      window.scrollTo(0, 0)
    } catch (er) {
      setError(er)
      setTimeout(() => document.querySelector('.error-text, .alert-error')?.scrollIntoView({ block: 'center' }))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="page-hero">
        <div className="container">
          <div className="eyebrow" style={{ color: 'var(--gold-500)' }}>Adhésion</div>
          <h1>Faire partie du Daara</h1>
          <p>Répondez à ces quelques questions. Un responsable examinera votre demande.</p>
        </div>
      </div>
      <section className="section">
        <div className="container" style={{ maxWidth: 760 }}>
          {sent ? (
            <div className="card card-body stack" role="status">
              <h2 style={{ margin: 0 }}>Jërëjëf, votre demande est envoyée !</h2>
              <p style={{ margin: 0 }}>Un responsable du Daara va l'examiner. Dès qu'elle sera acceptée, vous pourrez vous connecter avec votre adresse e-mail et le mot de passe que vous venez de choisir.</p>
              <p className="muted small" style={{ margin: 0 }}>Si vous avez déjà un compte avec cette adresse, connectez-vous directement ou utilisez « Mot de passe oublié ? ».</p>
              <div className="row">
                <Link to="/" className="btn">Retour à l'accueil</Link>
                <Link to="/connexion" className="btn btn-ghost">Se connecter</Link>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} className="card card-body stack join-form">
              <ErrorBox error={error} />
              <h2>Vous</h2>
              <div className="grid-2">
                <Field label="Prénom" error={err('first_name')}><input className="input" value={form.first_name} onChange={set('first_name')} required maxLength={80} autoComplete="given-name" /></Field>
                <Field label="Nom" error={err('last_name')}><input className="input" value={form.last_name} onChange={set('last_name')} required maxLength={80} autoComplete="family-name" /></Field>
                <Field label="Téléphone" hint="WhatsApp si possible" error={err('phone')}><input className="input" type="tel" value={form.phone} onChange={set('phone')} required maxLength={40} autoComplete="tel" placeholder="77 123 45 67" /></Field>
                <Field label="Quartier et ville" error={err('address')}><input className="input" value={form.address} onChange={set('address')} required maxLength={255} placeholder="Médina, Dakar" /></Field>
              </div>
              <Field label="Profession ou études" hint="facultatif" error={err('profession')}><input className="input" value={form.profession} onChange={set('profession')} maxLength={120} /></Field>

              <h2>Vous et le Daara</h2>
              <Field label="Comment avez-vous connu le Daara ?" hint="facultatif" error={err('heard_from')}><input className="input" value={form.heard_from} onChange={set('heard_from')} maxLength={160} placeholder="Un ami, un membre, un événement…" /></Field>
              <Field label="Pourquoi souhaitez-vous rejoindre le Daara ?" error={err('motivation')}><textarea className="input" rows={5} value={form.motivation} onChange={set('motivation')} required maxLength={3000} /></Field>

              <h2>Votre futur compte</h2>
              <p className="muted small">Il s'ouvrira quand votre demande sera acceptée.</p>
              <Field label="Adresse e-mail" error={err('email')}><input className="input" type="email" value={form.email} onChange={set('email')} required maxLength={160} autoComplete="email" /></Field>
              <div className="grid-2">
                <Field label="Mot de passe" hint="8 caractères minimum" error={err('password')}><input className="input" type="password" value={form.password} onChange={set('password')} required minLength={8} autoComplete="new-password" /></Field>
                <Field label="Confirmer le mot de passe"><input className="input" type="password" value={form.password_confirmation} onChange={set('password_confirmation')} required minLength={8} autoComplete="new-password" /></Field>
              </div>

              {/* Champ invisible anti-robots */}
              <input className="visually-hidden" tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} aria-hidden="true" />
              <label className="checkbox"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required /> J'accepte que le Daara garde ces informations pour examiner ma demande et gérer mon adhésion.</label>
              {err('consent') && <span className="error-text">{err('consent')}</span>}
              <button className="btn btn-lg" disabled={busy}>{busy ? 'Envoi…' : 'Envoyer ma demande'}</button>
              <p className="center small" style={{ margin: 0 }}>Déjà membre avec un compte ? <Link to="/connexion">Se connecter</Link></p>
            </form>
          )}
        </div>
      </section>
    </>
  )
}
