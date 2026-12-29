import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import Showcase from '../../components/Showcase'
import { Empty, Spinner } from '../../components/ui'
import type { Highlight } from '../../lib/types'
import { useApi, useDocumentTitle } from '../../lib/useApi'
import { t } from '../../lib/i18n'

/** Présentation des activités permanentes du Daara. */
export default function OurActivities() {
  useDocumentTitle(t('Cours de Coran, causeries et entraide à Tenerife, en Espagne'),
    t('Les activités du Daara Touba Tenerife, en Espagne : cours de Coran, causeries, actions sociales et activités pour la jeunesse.'))
  const { data, loading } = useApi<Highlight[]>('/public/activities')
  const { hash, key } = useLocation()

  useEffect(() => {
    if (data && hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' })
  }, [data, hash, key])

  return (
    <>
      <div className="page-hero">
        <div className="container">
          <div className="eyebrow" style={{ color: 'var(--gold-400)' }}>{t('Vie du Daara')}</div>
          <h1>{t('Nos activités')}</h1>
          <p>{t("Une diversité d'activités pour le bien de tous.")}</p>
        </div>
      </div>
      {loading && !data && <Spinner />}
      {data && !data.length && <div className="container section"><Empty>{t('Les activités seront bientôt présentées ici.')}</Empty></div>}
      {data && <Showcase items={data} />}
    </>
  )
}
