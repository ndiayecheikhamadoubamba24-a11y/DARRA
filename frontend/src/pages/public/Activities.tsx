import { useSearchParams } from 'react-router-dom'
import PostCard from '../../components/PostCard'
import { Empty, Pager, Spinner } from '../../components/ui'
import type { Paginated, Post } from '../../lib/types'
import { useApi, useDocumentTitle } from '../../lib/useApi'

const FILTERS = [
  { key: 'upcoming', label: 'À venir', q: 'type=activite&when=upcoming' },
  { key: 'past', label: 'Passées', q: 'type=activite&when=past' },
  { key: 'actualite', label: 'Actualités', q: 'type=actualite' },
  { key: 'all', label: 'Tout', q: '' },
]

export default function Activities() {
  useDocumentTitle('Activités')
  const [params, setParams] = useSearchParams()
  const tab = params.get('type') === 'actualite' ? 'actualite' : (params.get('tab') ?? 'upcoming')
  const page = Number(params.get('page') ?? 1)
  const f = FILTERS.find((x) => x.key === tab) ?? FILTERS[0]
  const { data, loading } = useApi<Paginated<Post>>(`/public/posts?${f.q}&page=${page}`)

  return (
    <>
      <div className="page-hero">
        <div className="container">
          <div className="eyebrow" style={{ color: 'var(--gold-500)' }}>Vie du Daara</div>
          <h1>Activités et actualités</h1>
          <p>Ce qui a été fait et ce qui est prévu, avec la date et le lieu.</p>
        </div>
      </div>
      <section className="section">
        <div className="container">
          <div className="tabs" role="tablist" style={{ marginBottom: 24 }}>
            {FILTERS.map((x) => (
              <button key={x.key} role="tab" aria-selected={x.key === tab} className={x.key === tab ? 'on' : ''} onClick={() => setParams({ tab: x.key })}>
                {x.label}
              </button>
            ))}
          </div>
          {loading && <Spinner />}
          {data && !data.data.length && <Empty>Aucune publication pour le moment.</Empty>}
          {data && <div className="cards">{data.data.map((p) => <PostCard key={p.id} post={p} />)}</div>}
          {data && <Pager page={data.current_page} last={data.last_page} onChange={(p) => setParams({ tab, page: String(p) })} />}
        </div>
      </section>
    </>
  )
}
