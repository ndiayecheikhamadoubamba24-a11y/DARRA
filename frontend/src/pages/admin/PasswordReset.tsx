import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import LangSwitch from '../../components/LangSwitch'
import { ErrorBox, Field, fieldError } from '../../components/ui'
import { api } from '../../lib/api'
import { Logo } from '../../lib/settings'
import { useDocumentTitle } from '../../lib/useApi'
import { t } from '../../lib/i18n'

function Shell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="login-page">
      <div className="card card-body login-card stack" style={{ paddingTop: 0, marginTop: 60 }}>
        <LangSwitch className="on-card" />
        <Logo className="logo" alt="Daara Touba Tenerife" width={96} height={96} />
        <h1 className="center" style={{ fontSize: '1.4rem', margin: 0 }}>{title}</h1>
        {children}
      </div>
    </div>
  )
}

/** « Mot de passe oublié » : on demande un lien par e-mail. */
export function ForgotPassword() {
  useDocumentTitle(t('Mot de passe oublié'))
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState<string | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const res = await api.post<{ message: string }>('/auth/forgot-password', { email })
      setSent(res.message)
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Shell title={t('Mot de passe oublié')}>
      {sent ? (
        <>
          <div className="alert alert-success" role="status">{sent}</div>
          <Link to="/connexion" className="btn btn-block">{t('Retour à la connexion')}</Link>
        </>
      ) : (
        <form className="stack" onSubmit={submit}>
          <p className="muted small center" style={{ margin: 0 }}>
            {t("Indiquez l'adresse e-mail de votre compte. Vous recevrez un lien pour choisir un nouveau mot de passe.")}
          </p>
          {!fieldError(error, 'email') && <ErrorBox error={error} />}
          <Field label={t('Adresse e-mail')} error={fieldError(error, 'email')}>
            <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" autoFocus />
          </Field>
          <button className="btn btn-lg btn-block" disabled={busy}>{busy ? t('Envoi…') : t('Recevoir le lien')}</button>
          <Link to="/connexion" className="center small">{t('← Retour à la connexion')}</Link>
        </form>
      )}
    </Shell>
  )
}

/** Page ouverte depuis le lien de l'e-mail : choix du nouveau mot de passe. */
export function ResetPassword() {
  useDocumentTitle(t('Nouveau mot de passe'))
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const email = params.get('email') ?? ''
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [done, setDone] = useState<string | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)

  if (!token || !email) {
    return (
      <Shell title={t('Lien incomplet')}>
        <div className="alert alert-error">{t('Ce lien est incomplet. Ouvrez le lien reçu par e-mail en entier, ou demandez-en un nouveau.')}</div>
        <Link to="/admin/mot-de-passe-oublie" className="btn btn-block">{t('Demander un nouveau lien')}</Link>
      </Shell>
    )
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const res = await api.post<{ message: string }>('/auth/reset-password', { token, email, password, password_confirmation: confirm })
      setDone(res.message)
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  const linkProblem = fieldError(error, 'email')

  return (
    <Shell title={t('Nouveau mot de passe')}>
      {done ? (
        <>
          <div className="alert alert-success" role="status">{done}</div>
          <Link to="/connexion" className="btn btn-lg btn-block">{t('Se connecter')}</Link>
        </>
      ) : (
        <form className="stack" onSubmit={submit}>
          <p className="muted small center" style={{ margin: 0 }}>{t('Compte :')} <strong>{email}</strong></p>
          {linkProblem ? (
            <>
              <div className="alert alert-error" role="alert">{linkProblem}</div>
              <Link to="/admin/mot-de-passe-oublie" className="btn btn-block">{t('Demander un nouveau lien')}</Link>
            </>
          ) : !fieldError(error, 'password') && <ErrorBox error={error} />}
          <Field label={t('Nouveau mot de passe')} hint={t('8 caractères minimum')} error={fieldError(error, 'password')}>
            <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} autoComplete="new-password" autoFocus />
          </Field>
          <Field label={t('Confirmer le mot de passe')}>
            <input className="input" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required minLength={8} autoComplete="new-password" />
          </Field>
          {confirm && password !== confirm && <div className="small" style={{ color: 'var(--danger, #b42318)' }}>{t('Les deux mots de passe ne sont pas identiques.')}</div>}
          <button className="btn btn-lg btn-block" disabled={busy || password !== confirm}>{busy ? t('Enregistrement…') : t('Enregistrer le mot de passe')}</button>
        </form>
      )}
    </Shell>
  )
}
