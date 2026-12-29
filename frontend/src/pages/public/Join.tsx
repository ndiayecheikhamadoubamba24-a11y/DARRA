import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ErrorBox, Field, fieldError } from '../../components/ui'
import { api } from '../../lib/api'
import type { MembershipQuestion } from '../../lib/types'
import { useApi, useDocumentTitle } from '../../lib/useApi'
import { t } from '../../lib/i18n'

const EMPTY = {
  first_name: '', last_name: '', phone: '', address: '', motivation: '',
  email: '', password: '', password_confirmation: '', website: '',
}

type Question = Pick<MembershipQuestion, 'id' | 'question' | 'options' | 'multiple' | 'required'>

/** Une question du QCM : on touche une réponse, ou plusieurs si la question le permet. */
function Choices({ q, value, error, onChange }: { q: Question; value: string[]; error?: string; onChange: (v: string[]) => void }) {
  const hint = [q.multiple && t('plusieurs réponses possibles'), !q.required && t('facultatif')].filter(Boolean).join(', ')
  return (
    <fieldset className="qcm">
      <legend>{q.question} {hint && <em className="hint">· {hint}</em>}</legend>
      <div className="qcm-options">
        {q.options.map((o) => (
          <label key={o}>
            <input type={q.multiple ? 'checkbox' : 'radio'} name={`q${q.id}`} checked={value.includes(o)} required={q.required && !value.length}
              onChange={(e) => onChange(!q.multiple ? [o] : e.target.checked ? [...value, o] : value.filter((x) => x !== o))} />
            <span>{o}</span>
          </label>
        ))}
      </div>
      {error && <span className="error-text">{error}</span>}
    </fieldset>
  )
}

/** Demande d'adhésion : elle part chez l'administrateur, qui l'accepte ou la refuse. */
export default function Join() {
  useDocumentTitle(t('Adhérer à un daara à Tenerife, en Espagne'),
    t('Rejoignez le Daara Touba Tenerife, daara mouride en Espagne : répondez à quelques questions et envoyez votre demande en ligne.'))
  const [form, setForm] = useState(EMPTY)
  const [answers, setAnswers] = useState<Record<number, string[]>>({})
  const { data: questions, error: questionsError, reload } = useApi<Question[]>('/public/membership/questions')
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
    // On n'envoie que des réponses encore proposées.
    const current = Object.fromEntries((questions ?? []).map((q) => [q.id, (answers[q.id] ?? []).filter((o) => q.options.includes(o))]))
    try {
      await api.post('/public/membership', { ...form, answers: current, consent })
      setForm(EMPTY)
      setSent(true)
      window.scrollTo(0, 0)
    } catch (er) {
      setError(er)
      reload() // les questions ont pu changer entre-temps
      setTimeout(() => document.querySelector('.error-text, .alert-error')?.scrollIntoView({ block: 'center' }))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="page-hero">
        <div className="container">
          <div className="eyebrow" style={{ color: 'var(--gold-500)' }}>{t('Adhésion')}</div>
          <h1>{t('Faire partie du Daara')}</h1>
          <p>{t('Répondez à ces quelques questions. Un responsable examinera votre demande.')}</p>
        </div>
      </div>
      <section className="section">
        <div className="container" style={{ maxWidth: 760 }}>
          {sent ? (
            <div className="card card-body stack" role="status">
              <h2 style={{ margin: 0 }}>{t('Jërëjëf, votre demande est envoyée !')}</h2>
              <p style={{ margin: 0 }}>{t("Un responsable du Daara va l'examiner. Dès qu'elle sera acceptée, vous pourrez vous connecter avec votre adresse e-mail et le mot de passe que vous venez de choisir.")}</p>
              <p className="muted small" style={{ margin: 0 }}>{t('Si vous avez déjà un compte avec cette adresse, connectez-vous directement ou utilisez « Mot de passe oublié ? ».')}</p>
              <div className="row">
                <Link to="/" className="btn">{t("Retour à l'accueil")}</Link>
                <Link to="/connexion" className="btn btn-ghost">{t('Se connecter')}</Link>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} className="card card-body stack join-form">
              <ErrorBox error={error ?? questionsError} />
              <h2>{t('Vous')}</h2>
              <div className="grid-2">
                <Field label={t('Prénom')} error={err('first_name')}><input className="input" value={form.first_name} onChange={set('first_name')} required maxLength={80} autoComplete="given-name" /></Field>
                <Field label={t('Nom')} error={err('last_name')}><input className="input" value={form.last_name} onChange={set('last_name')} required maxLength={80} autoComplete="family-name" /></Field>
                <Field label={t('Téléphone')} hint={t('WhatsApp si possible')} error={err('phone')}><input className="input" type="tel" value={form.phone} onChange={set('phone')} required maxLength={40} autoComplete="tel" placeholder="612 34 56 78" /></Field>
                <Field label={t('Quartier et ville')} error={err('address')}><input className="input" value={form.address} onChange={set('address')} required maxLength={255} placeholder="Santa Cruz de Tenerife" /></Field>
              </div>

              <h2>{t('Vous et le Daara')}</h2>
              {questions?.map((q) => <Choices key={q.id} q={q} value={answers[q.id] ?? []} error={err(`answers.${q.id}`)} onChange={(v) => setAnswers({ ...answers, [q.id]: v })} />)}
              <Field label={t('Voulez-vous ajouter quelque chose ?')} hint={t('facultatif')} error={err('motivation')}><textarea className="input" rows={3} value={form.motivation} onChange={set('motivation')} maxLength={3000} /></Field>

              <h2>{t('Votre futur compte')}</h2>
              <p className="muted small">{t("Il s'ouvrira quand votre demande sera acceptée.")}</p>
              <Field label={t('Adresse e-mail')} error={err('email')}><input className="input" type="email" value={form.email} onChange={set('email')} required maxLength={160} autoComplete="email" /></Field>
              <div className="grid-2">
                <Field label={t('Mot de passe')} hint={t('8 caractères minimum')} error={err('password')}><input className="input" type="password" value={form.password} onChange={set('password')} required minLength={8} autoComplete="new-password" /></Field>
                <Field label={t('Confirmer le mot de passe')}><input className="input" type="password" value={form.password_confirmation} onChange={set('password_confirmation')} required minLength={8} autoComplete="new-password" /></Field>
              </div>

              {/* Champ invisible anti-robots */}
              <input className="visually-hidden" tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} aria-hidden="true" />
              <label className="checkbox"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required /> {t("J'accepte que le Daara garde ces informations pour examiner ma demande et gérer mon adhésion.")}</label>
              {err('consent') && <span className="error-text">{err('consent')}</span>}
              <button className="btn btn-lg" disabled={busy || !questions}>{busy ? t('Envoi…') : t('Envoyer ma demande')}</button>
              <p className="center small" style={{ margin: 0 }}>{t('Déjà membre avec un compte ?')} <Link to="/connexion">{t('Se connecter')}</Link></p>
            </form>
          )}
        </div>
      </section>
    </>
  )
}
