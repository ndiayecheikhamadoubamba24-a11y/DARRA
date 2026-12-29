import { useSearchParams } from 'react-router-dom'
import PostCard from '../../components/PostCard'
import { Empty, Pager, Spinner } from '../../components/ui'
import type { Paginated, Post } from '../../lib/types'
import { useApi, useDocumentTitle } from '../../lib/useApi'
import { t } from '../../lib/i18n'

const filters = () => [
  { key: 'upcoming', label: t('À venir'), q: 'type=activite&when=upcoming' },
  { key: 'past', label: t('Passés'), q: 'type=activite&when=past' },
  { key: 'actualite', label: t('Actualités'), q: 'type=actualite' },
  { key: 'all', label: t('Tout'), q: '' },
]

export default function Activities() {
  const FILTERS = filters()
  const [params, setParams] = useSearchParams()
  const tab = params.get('type') === 'actualite' ? 'actualite' : (params.get('tab') ?? 'upcoming')
  const page = Number(params.get('page') ?? 1)
  const f = FILTERS.find((x) => x.key === tab) ?? FILTERS[0]
  const q = params.get('q')?.trim() ?? ''
  const title = q ? t('Résultats pour « {q} »', { q }) : tab === 'actualite' ? t('Actualités et publications') : t('Événements')
  const news = tab === 'actualite'
  useDocumentTitle(q ? title : news ? t('Actualités et khassaïdes') : t('Événements : Magal de Touba, khassaïdes, causeries'),
    news ? t("Actualités et publications du Daara Touba Tenerife, en Espagne, autour des khassaïdes et de l'enseignement de Cheikh Ahmadou Bamba.")
      : t("L'agenda du Daara Touba Tenerife, en Espagne : Magal de Touba, récitals de khassaïdes, causeries et rencontres."),
    !!q)
  const { data, loading } = useApi<Paginated<Post>>(`/public/posts?${q ? `q=${encodeURIComponent(q)}` : f.q}&page=${page}`)

  return (
    <>
      <div className="page-hero">
        <div className="container">
          <div className="eyebrow" style={{ color: 'var(--gold-500)' }}>{t('Vie du Daara')}</div>
          <h1>{title}</h1>
          <p>{tab === 'actualite' && !q ? t('Des images, des lectures et des nouvelles du Daara.') : t('Ce qui a été fait et ce qui est prévu, avec la date et le lieu.')}</p>
        </div>
      </div>
      <section className="section">
        <div className="container">
          <div className="tabs" role="tablist" style={{ marginBottom: 24 }}>
            {FILTERS.map((x) => (
              <button key={x.key} role="tab" aria-selected={!q && x.key === tab} className={!q && x.key === tab ? 'on' : ''} onClick={() => setParams(x.key === 'actualite' ? { type: 'actualite' } : { tab: x.key })}>
                {x.label}
              </button>
            ))}
          </div>
          {loading && <Spinner />}
          {data && !data.data.length && <Empty>{q ? t('Aucun résultat. Essayez un autre mot.') : tab === 'upcoming' ? t('Aucun événement prévu pour le moment.') : tab === 'past' ? t('Aucun événement passé.') : t('Aucune publication pour le moment.')}</Empty>}
          {data && <div className={tab === 'actualite' && !q ? 'cards cards-tall' : 'cards'}>{data.data.map((p) => <PostCard key={p.id} post={p} />)}</div>}
          {data && <Pager page={data.current_page} last={data.last_page} onChange={(p) => setParams({ ...(q ? { q } : {}), ...(tab === 'actualite' ? { type: tab } : { tab }), page: String(p) })} />}
        </div>
      </section>
    </>
  )
}
