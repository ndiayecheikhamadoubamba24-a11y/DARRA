import { useState, type FormEvent } from 'react'
import { ErrorBox, Field, fieldError } from '../../components/ui'
import { api } from '../../lib/api'
import { useSetting } from '../../lib/settings'
import { useDocumentTitle } from '../../lib/useApi'
import { t } from '../../lib/i18n'

export default function Contact() {
  useDocumentTitle(t('Contacter le daara à Tenerife, en Espagne'),
    t('Contactez le Daara Touba Tenerife, aux Îles Canaries, en Espagne : questions, cours de Coran, visites et adhésion.'))
  const phone = useSetting('contact_phone')
  const email = useSetting('contact_email')
  const whatsapp = useSetting('contact_whatsapp')
  const address = useSetting('contact_address', t('Tenerife, Îles Canaries, Espagne'))
  const map = useSetting('map_query', 'Tenerife, Islas Canarias, España')
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '', website: '' })
  const [error, setError] = useState<unknown>(null)
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await api.post('/public/contact', form)
      setSent(true)
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="page-hero">
        <div className="container">
          <div className="eyebrow" style={{ color: 'var(--gold-500)' }}>{t('Nous joindre')}</div>
          <h1>{t('Contact')}</h1>
          <p>{t('Comment joindre le Daara et où le trouver.')}</p>
        </div>
      </div>
      <section className="section">
        <div className="container grid-2" style={{ alignItems: 'start' }}>
          <div className="stack">
            <div className="card card-body stack">
              <h3 style={{ margin: 0 }}>{t('Coordonnées')}</h3>
              <div>📍 {address}</div>
              {phone && <div>☎ <a href={`tel:${phone.replace(/\s/g, '')}`}>{phone}</a></div>}
              {whatsapp && <div>💬 <a href={`https://wa.me/${whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noreferrer">WhatsApp</a></div>}
              {email && <div>✉ <a href={`mailto:${email}`}>{email}</a></div>}
            </div>
            <iframe
              className="map"
              title={t('Carte')}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              src={`https://www.google.com/maps?q=${encodeURIComponent(map)}&output=embed`}
            />
          </div>
          <div className="card card-body">
            {sent ? (
              <div className="alert alert-success">
                <strong>{t('Merci, votre message a bien été envoyé.')}</strong>
                <br />{t('Un responsable vous répondra dès que possible.')}
              </div>
            ) : (
              <form onSubmit={submit} className="stack" noValidate>
                <h3 style={{ margin: 0 }}>{t('Écrivez-nous')}</h3>
                <ErrorBox error={error} />
                <Field label={t('Votre nom')} error={fieldError(error, 'name')}>
                  <input className="input" value={form.name} onChange={set('name')} required autoComplete="name" />
                </Field>
                <div className="grid-2">
                  <Field label={t('E-mail')} error={fieldError(error, 'email')}>
                    <input className="input" type="email" value={form.email} onChange={set('email')} autoComplete="email" />
                  </Field>
                  <Field label={t('Téléphone')} error={fieldError(error, 'phone')}>
                    <input className="input" type="tel" value={form.phone} onChange={set('phone')} autoComplete="tel" />
                  </Field>
                </div>
                <Field label={t('Message')} error={fieldError(error, 'message')}>
                  <textarea className="input" value={form.message} onChange={set('message')} required rows={6} />
                </Field>
                {/* Champ invisible anti-robots */}
                <input className="visually-hidden" tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} aria-hidden="true" />
                <button className="btn btn-lg" disabled={busy}>{busy ? t('Envoi…') : t('Envoyer le message')}</button>
                <p className="muted small" style={{ margin: 0 }}>{t('Indiquez au moins un e-mail ou un téléphone pour que nous puissions vous répondre.')}</p>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  )
}
