import { initials, Spinner } from '../../components/ui'
import { useSetting } from '../../lib/settings'
import type { TeamMember } from '../../lib/types'
import { useApi, useDocumentTitle } from '../../lib/useApi'
import { t } from '../../lib/i18n'

export default function About() {
  useDocumentTitle(t('Qui sommes-nous : un daara mouride à Tenerife, en Espagne'),
    t("Histoire, valeurs et bureau du Daara Touba Tenerife, daara mouride installé en Espagne, réuni autour de l'enseignement de Cheikh Ahmadou Bamba."))
  const history = useSetting('about_history')
  const values = useSetting('about_values')
  const mission = useSetting('about_mission')
  const orga = useSetting('about_organization')
  const image = useSetting('about_image_url')
  const { data: team, loading } = useApi<TeamMember[]>('/public/team')

  return (
    <>
      <div className="page-hero">
        <div className="container">
          <div className="eyebrow" style={{ color: 'var(--gold-500)' }}>Ñun ñooy kan · {t('Qui sommes-nous')}</div>
          <h1>{t('Le Daara Touba Tenerife')}</h1>
          <p>{t('Notre histoire, nos valeurs et les femmes et hommes qui font vivre la communauté.')}</p>
        </div>
      </div>

      <section className="section">
        <div className={`container ${image ? 'about-grid' : ''}`}>
          {history && (
            <div className="prose">
              <h2>{t('Notre histoire')}</h2>
              <p className="pre">{history}</p>
            </div>
          )}
          {image && <img className="about-image" src={image} alt={t('Le Daara Touba Tenerife')} loading="lazy" />}
        </div>
      </section>

      {values && (
        <section className="section section-alt">
          <div className="container">
            <h2>{t('Nos valeurs')}</h2>
            <div className="values">
              {values.split('\n').filter((v) => v.trim()).map((v) => <div key={v} className="value-item">{v}</div>)}
            </div>
          </div>
        </section>
      )}

      {(mission || orga) && (
        <section className="section">
          <div className="container grid-2">
            {mission && (
              <div className="card card-body">
                <h3>{t('Notre mission')}</h3>
                <p className="pre" style={{ margin: 0 }}>{mission}</p>
              </div>
            )}
            {orga && (
              <div className="card card-body">
                <h3>{t('Notre organisation')}</h3>
                <p className="pre" style={{ margin: 0 }}>{orga}</p>
              </div>
            )}
          </div>
        </section>
      )}

      <section className="section section-alt">
        <div className="container">
          <div className="eyebrow">{t('Le bureau')}</div>
          <h2>{t('Ceux qui font vivre le Daara')}</h2>
          {loading && <Spinner />}
          {team && !team.length && <p className="muted">{t('La présentation du bureau sera bientôt disponible.')}</p>}
          <div className="team">
            {team?.map((t) => (
              <article key={t.id} className="team-card">
                <div className="team-photo">{t.photo_url ? <img src={t.photo_url} alt={t.name} loading="lazy" /> : <span>{initials(t.name)}</span>}</div>
                <h3>{t.name}</h3>
                <div className="team-role">{t.role_title}</div>
                {t.bio && <p className="muted small pre">{t.bio}</p>}
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
