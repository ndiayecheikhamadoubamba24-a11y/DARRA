import { Hero3D, Medallion3D } from '../../components/Depth3D'
import { Link } from 'react-router-dom'
import PostCard from '../../components/PostCard'
import { Spinner } from '../../components/ui'
import VideoCard from '../../components/VideoCard'
import { fmtDate } from '../../lib/format'
import { Logo, useSetting } from '../../lib/settings'
import type { Album, Post, Video } from '../../lib/types'
import { useApi, useDocumentTitle } from '../../lib/useApi'

interface HomeData { news: Post[]; upcoming: Post[]; albums: Album[]; videos: Video[] }

export default function Home() {
  useDocumentTitle('')
  const { data, loading } = useApi<HomeData>('/public/home')
  const title = useSetting('welcome_title', 'Bienvenue au Daara Touba Tenerife')
  const text = useSetting('welcome_text', "Une communauté unie autour de la foi, du savoir et de l'entraide.")
  const tagline = useSetting('tagline', 'Dakar, Sénégal')
  const heroImage = useSetting('hero_image_url')

  return (
    <>
      <Hero3D className={`hero ${heroImage ? 'hero-photo' : ''}`} style={heroImage ? { backgroundImage: `linear-gradient(100deg, rgb(8 59 39 / 92%) 0%, rgb(8 59 39 / 70%) 55%, rgb(8 59 39 / 35%) 100%), url("${heroImage}")` } : undefined}>
        <div className="container">
          <div>
            <div className="arabic" lang="ar" dir="rtl">دار طوبا طنريف</div>
            <div className="wolof">Dalal ak jàmm · Bienvenue</div>
            <div className="eyebrow" style={{ color: 'var(--gold-500)' }}>{tagline}</div>
            <h1>{title}</h1>
            <p className="pre">{text}</p>
            <div className="row" style={{ marginTop: 24 }}>
              <Link to="/activites" className="btn btn-gold btn-lg">Nos activités</Link>
              <Link to="/qui-sommes-nous" className="btn btn-lg" style={{ background: 'rgb(255 255 255 / 12%)' }}>Découvrir le Daara</Link>
            </div>
          </div>
          <Medallion3D alt="Logo du Daara Touba Tenerife" />
        </div>
      </Hero3D>

      {loading && <Spinner />}

      {data && data.upcoming.length > 0 && (
        <section className="section section-alt">
          <div className="container">
            <div className="section-head">
              <div><div className="eyebrow">Agenda</div><h2>Prochaines activités</h2></div>
              <Link to="/activites" className="btn btn-ghost btn-sm">Tout l'agenda →</Link>
            </div>
            <div className="cards">{data.upcoming.map((p) => <PostCard key={p.id} post={p} />)}</div>
          </div>
        </section>
      )}

      {data && (
        <section className="section">
          <div className="container">
            <div className="section-head">
              <div><div className="eyebrow">Nouvelles</div><h2>Dernières actualités</h2></div>
              <Link to="/activites?type=actualite" className="btn btn-ghost btn-sm">Toutes les actualités →</Link>
            </div>
            {data.news.length ? (
              <div className="cards">{data.news.map((p) => <PostCard key={p.id} post={p} />)}</div>
            ) : (
              <p className="muted">Les actualités du Daara apparaîtront ici.</p>
            )}
          </div>
        </section>
      )}

      {data && data.albums.length > 0 && (
        <section className="section section-alt">
          <div className="container">
            <div className="section-head">
              <div><div className="eyebrow">Galerie</div><h2>En images</h2></div>
              <Link to="/photos" className="btn btn-ghost btn-sm">Tous les albums →</Link>
            </div>
            <div className="cards">
              {data.albums.map((a) => (
                <Link key={a.id} to={`/photos/${a.slug}`} className="card post-card">
                  <div className="thumb">
                    {a.cover ? <img src={a.cover.url} alt="" loading="lazy" /> : <div className="ph"><Logo alt="" /></div>}
                  </div>
                  <div className="card-body">
                    <h3>{a.title}</h3>
                    <div className="muted small">{fmtDate(a.event_date)} · {a.photos_count} photo{a.photos_count === 1 ? '' : 's'}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {data && data.videos.length > 0 && (
        <section className="section">
          <div className="container">
            <div className="section-head">
              <div><div className="eyebrow">Vidéos</div><h2>À revoir</h2></div>
              <Link to="/videos" className="btn btn-ghost btn-sm">Toutes les vidéos →</Link>
            </div>
            <div className="grid-2">{data.videos.map((v) => <VideoCard key={v.id} video={v} />)}</div>
          </div>
        </section>
      )}

      <section className="section section-alt">
        <div className="container center">
          <h2>Rejoindre ou soutenir le Daara</h2>
          <p className="lead" style={{ margin: '0 auto 20px' }}>Une question, une envie de participer ? Écrivez-nous, nous vous répondrons rapidement.</p>
          <Link to="/contact" className="btn btn-lg">Nous contacter</Link>
        </div>
      </section>
    </>
  )
}
