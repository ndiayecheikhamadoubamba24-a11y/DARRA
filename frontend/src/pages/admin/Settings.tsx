import { useEffect, useState, type FormEvent } from 'react'
import { ErrorBox, Field, fieldError, Spinner, useToast } from '../../components/ui'
import SiteImages from './SiteImages'
import { api } from '../../lib/api'
import { useSettings } from '../../lib/settings'
import type { Settings as S } from '../../lib/types'
import { useApi, useDocumentTitle } from '../../lib/useApi'

const GROUPS: { title: string; fields: [string, string, ('text' | 'area' | 'number' | 'toggle')?, string?][] }[] = [
  { title: 'Cotisations', fields: [['monthly_fee', 'Cotisation mensuelle attendue', 'number', "0 = n'importe quel versement rend le membre « à jour »"], ['currency', 'Devise', 'text', '€ par défaut']] },
  {
    title: 'Rappels WhatsApp',
    fields: [
      ['reminder_template', 'Message de rappel', 'area', 'variables : {prenom} {nom} {periode} {montant} {daara}'],
      ['reminder_day', 'Jour du mois pour l\'envoi automatique', 'number', 'de 1 à 28'],
      ['phone_country_code', 'Indicatif par défaut', 'text', '34 = Espagne, utilisé si le numéro n\'a pas d\'indicatif'],
      ['reminder_auto', 'Envoi automatique', 'toggle', 'nécessite l\'API WhatsApp Cloud configurée sur le serveur'],
    ],
  },
  { title: 'Identité', fields: [['site_name', 'Nom du Daara'], ['tagline', 'Ville', 'text', 'tout en haut du site'], ['slogan', 'Slogan', 'text', 'sous le nom, en haut du site'], ['welcome_title', "Titre d'accueil", 'text', 'le premier mot est en blanc, la suite en doré'], ['welcome_text', 'Message de bienvenue', 'area'], ['hero_quote', "Phrase sous le message d'accueil", 'area'], ['home_quote', "Citation de l'accueil", 'area', 'laisser vide pour la cacher']] },
  { title: 'À propos', fields: [['about_history', 'Histoire', 'area'], ['about_values', 'Valeurs', 'area', 'une valeur par ligne'], ['about_mission', 'Mission', 'area'], ['about_organization', 'Organisation', 'area']] },
  { title: 'Coordonnées', fields: [['contact_phone', 'Téléphone'], ['contact_whatsapp', 'WhatsApp', 'text', 'numéro avec indicatif, ex. +34…'], ['contact_email', 'E-mail'], ['contact_address', 'Adresse'], ['map_query', 'Adresse pour la carte', 'text', 'ce qui sera cherché sur Google Maps']] },
  { title: 'Réseaux sociaux', fields: [['facebook_url', 'Facebook'], ['youtube_url', 'YouTube'], ['instagram_url', 'Instagram'], ['tiktok_url', 'TikTok']] },
]

/** Textes qui ont aussi une version espagnole (enregistrée sous « clé_es »). */
const SPANISH = ['tagline', 'slogan', 'welcome_title', 'welcome_text', 'hero_quote', 'home_quote', 'about_history', 'about_values', 'about_mission', 'about_organization', 'contact_address']

export default function Settings() {
  useDocumentTitle('Paramètres')
  const toast = useToast()
  const { reload: reloadPublic } = useSettings()
  const { data, loading } = useApi<S>('/admin/settings')
  const [form, setForm] = useState<S>({})
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (data) setForm(data) }, [data])
  if (loading && !data) return <Spinner />

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      setForm(await api.put<S>('/admin/settings', form))
      reloadPublic()
      toast('Paramètres enregistrés.')
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit}>
      <div className="page-title">
        <h1>Paramètres du site</h1>
        <span className="spacer" />
        <button className="btn" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}</button>
      </div>
      <ErrorBox error={error} />
      <div className="stack">
        <SiteImages values={form} onChange={(s) => { setForm((f) => ({ ...f, ...s })); reloadPublic() }} />
        {GROUPS.map((g) => (
          <section key={g.title} className="card card-body stack">
            <h3 style={{ margin: 0 }}>{g.title}</h3>
            <div className="grid-2">
              {g.fields.map(([k, label, type, hint]) => (
                <div key={k} style={type === 'area' ? { gridColumn: '1 / -1' } : undefined}>
                  <Field label={label} hint={hint} error={fieldError(error, k)}>
                    {type === 'toggle' ? (
                      <span className="checkbox">
                        <input type="checkbox" checked={form[k] === '1'} onChange={(e) => setForm({ ...form, [k]: e.target.checked ? '1' : '0' })} />
                        Activé
                      </span>
                    ) : type === 'area' ? (
                      <textarea className="input" rows={4} value={form[k] ?? ''} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
                    ) : (
                      <input className="input" type={type === 'number' ? 'number' : 'text'} step="0.01" min="0" value={form[k] ?? ''} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
                    )}
                  </Field>
                  {SPANISH.includes(k) && (
                    <div className="es-inline">
                      <Field label={`${label} en espagnol`} hint={form[`${k}_es`] ? undefined : 'vide : le français est affiché'} error={fieldError(error, `${k}_es`)}>
                        {type === 'area'
                          ? <textarea className="input" lang="es" rows={3} value={form[`${k}_es`] ?? ''} onChange={(e) => setForm({ ...form, [`${k}_es`]: e.target.value })} />
                          : <input className="input" lang="es" value={form[`${k}_es`] ?? ''} onChange={(e) => setForm({ ...form, [`${k}_es`]: e.target.value })} />}
                      </Field>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
      <div className="row" style={{ marginTop: 16 }}><button className="btn btn-lg" disabled={busy}>Enregistrer</button></div>
    </form>
  )
}
