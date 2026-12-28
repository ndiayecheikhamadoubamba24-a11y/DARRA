import { useState } from 'react'
import { Empty, Pager, Spinner } from '../../components/ui'
import VideoCard from '../../components/VideoCard'
import type { Paginated, Video } from '../../lib/types'
import { useApi, useDocumentTitle } from '../../lib/useApi'

export default function Videos() {
  useDocumentTitle('Vidéos du daara : khassaïdes et rencontres',
    'Les vidéos du Daara Touba Tenerife, en Espagne : khassaïdes, causeries et moments de la communauté mouride.')
  const [page, setPage] = useState(1)
  const { data, loading } = useApi<Paginated<Video>>(`/public/videos?page=${page}`)
  return (
    <>
      <div className="page-hero">
        <div className="container">
          <div className="eyebrow" style={{ color: 'var(--gold-500)' }}>Médiathèque</div>
          <h1>Vidéos</h1>
          <p>Les moments importants à revoir et à partager.</p>
        </div>
      </div>
      <section className="section">
        <div className="container">
          {loading && <Spinner />}
          {data && !data.data.length && <Empty>Les vidéos apparaîtront ici.</Empty>}
          <div className="grid-2">{data?.data.map((v) => <VideoCard key={v.id} video={v} />)}</div>
          {data && <Pager page={data.current_page} last={data.last_page} onChange={setPage} />}
        </div>
      </section>
    </>
  )
}
