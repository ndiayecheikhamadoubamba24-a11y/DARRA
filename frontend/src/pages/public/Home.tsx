import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import ActivityCard from '../../components/ActivityCard'
import { useHeroDepth } from '../../components/Depth3D'
import HeroScene from '../../components/HeroScene'
import { Icon, MosqueMark } from '../../components/Icon'
import Lightbox from '../../components/Lightbox'
import Showcase from '../../components/Showcase'
import { ErrorBox, Spinner } from '../../components/ui'
import VideoCard from '../../components/VideoCard'
import { fmtDate, fmtTime } from '../../lib/format'
import { Logo, useSetting } from '../../lib/settings'
import type { Highlight, Photo, Post, Video } from '../../lib/types'
import { useApi, useDocumentTitle } from '../../lib/useApi'
import { t } from '../../lib/i18n'

interface HomeData { news: Post[]; upcoming: Post[]; activities?: Highlight[]; photos: Photo[]; videos: Video[]; highlights?: Highlight[] }

const SLIDES = 5

/** « Daara Touba Tenerife » : premier mot en blanc, le reste en or. */
function TwoToneTitle({ text }: { text: string }) {
  const [first, ...rest] = text.trim().split(/\s+/)
  return <h1>{first} {rest.length > 0 && <span className="gold">{rest.join(' ')}</span>}</h1>
}

function daysLeft(date: string) {
  const start = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const n = Math.round((start(new Date(date)) - start(new Date())) / 86_400_000)
  return n <= 0 ? t("Aujourd'hui") : n === 1 ? t('Demain') : t('Dans {n} jours', { n })
}

function NextEvent({ post }: { post?: Post }) {
  return (
    <aside className="event-card" aria-label={t('Prochain événement')}>
      <h2><Icon name="calendar" size={30} /> {t('Prochain événement')}</h2>
      {post?.event_date ? (
        <Link to={`/activites/${post.slug}`} className="event-body">
          <span className="event-thumb"><img src={post.cover_url ?? '/3d/coran.webp'} alt="" className={post.cover_url ? '' : 'object'} /></span>
          <span>
            <strong>{post.title}</strong>
            <span className="event-line"><Icon name="clock" size={17} /> {fmtDate(post.event_date)} · {fmtTime(post.event_date)}</span>
            {post.location && <span className="event-line"><Icon name="pin" size={17} /> {post.location}</span>}
            <span className="event-count">{daysLeft(post.event_date)}</span>
          </span>
        </Link>
      ) : (
        <p className="muted small">{t('La prochaine date sera annoncée ici.')}</p>
      )}
      <Link to="/activites" className="btn pill btn-dark">{t('Voir tous les événements')} <Icon name="arrow" size={18} /></Link>
    </aside>
  )
}

function Hero({ photos, next }: { photos: Photo[]; next?: Post }) {
  const ref = useRef<HTMLElement>(null)
  useHeroDepth(ref)
  const title = useSetting('welcome_title', 'Daara Touba Tenerife')
  const text = useSetting('welcome_text', t("Un lieu d'apprentissage, de partage et d'engagement communautaire"))
  const quote = useSetting('hero_quote')
  const [slide, setSlide] = useState(0)
  const [paused, setPaused] = useState(false)
  // Pas de mosquée en haut de l'accueil : celle de Touba reste dans la galerie, avec sa légende.
  const pics = photos.filter((p) => !/mosqu/i.test(p.caption ?? '')).slice(0, SLIDES - 1)
  const count = pics.length + 1

  useEffect(() => {
    if (count < 2 || paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setTimeout(() => setSlide((s) => (s + 1) % count), slide === 0 ? 12_000 : 5_500)
    return () => clearTimeout(t)
  }, [slide, count, paused])

  return (
    <section ref={ref} className="banner">
      <div className="banner-view">
        <HeroScene active={slide === 0} />
        {pics.map((p, i) => (
          <div key={p.id} className={`banner-photo ${slide === i + 1 ? 'on' : ''}`} aria-hidden="true">
            <img src={p.url} alt="" className="blur" loading="lazy" />
            <img src={p.url} alt="" className="sharp" loading="lazy" />
          </div>
        ))}
      </div>
      <div className="banner-shade" aria-hidden="true" />
      <svg className="banner-curve" viewBox="0 0 200 400" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 0H112C150 26 172 58 196 88C204 104 190 120 172 132C140 150 150 178 148 206C146 236 112 236 92 262C66 292 78 318 44 338C16 354 6 376 0 400Z" fill="#0a3a26" />
        <path d="M112 0C150 26 172 58 196 88C204 104 190 120 172 132C140 150 150 178 148 206C146 236 112 236 92 262C66 292 78 318 44 338C16 354 6 376 0 400" fill="none" stroke="#e0ab3f" strokeWidth="5" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="lanterns" aria-hidden="true">
        <span className="lantern l1"><img src="/3d/lanterne.webp" alt="" /></span>
        <span className="lantern l2"><img src="/3d/lanterne.webp" alt="" /></span>
      </div>
      <div className="container banner-grid">
        <div className="banner-text">
          <TwoToneTitle text={title} />
          <p className="banner-lead pre">{text}</p>
          {quote && <p className="banner-quote">« {quote} »</p>}
          <Link to="/qui-sommes-nous" className="btn pill btn-amber btn-lg">{t('Découvrir le Daara')} <Icon name="arrow" /></Link>
        </div>
        <NextEvent post={next} />
      </div>
      {count > 1 && (
        <div className="banner-dots" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
          {Array.from({ length: count }, (_, i) => (
            <button key={i} type="button" className={i === slide ? 'on' : ''} onClick={() => setSlide(i)} aria-label={t('Image {i} sur {n}', { i: i + 1, n: count })} aria-current={i === slide} />
          ))}
        </div>
      )}
    </section>
  )
}

export default function Home() {
  useDocumentTitle('')
  const { data, loading, error } = useApi<HomeData>('/public/home')
  const quote = useSetting('home_quote')
  const [open, setOpen] = useState<number | null>(null)
  const photos = data?.photos ?? []
  const activities = data?.activities ?? []

  return (
    <div className="home">
      <Hero photos={photos} next={data?.upcoming[0]} />

      {loading && !data && <Spinner />}
      {!data && !!error && <div className="container section"><ErrorBox error={error} /></div>}

      {activities.length > 0 && (
        <section className="acts" id="activites">
          <div className="container wide">
            <div className="orna-head">
              <h2><MosqueMark className="orna-mark" /> {t('Nos activités')}</h2>
              <p>{t("Une diversité d'activités pour le bien de tous")}</p>
            </div>
            <div className="act-grid">{activities.map((a) => <ActivityCard key={a.id} item={a} />)}</div>
          </div>
        </section>
      )}

      {data && (
        <section className="trio-section">
          <div className="container wide trio">
            <div className="trio-col">
              <div className="trio-head">
                <h2><span className="trio-ico"><Icon name="news" size={26} /></span> {t('Actualités et publications')}</h2>
                <Link to="/activites?type=actualite" className="btn pill btn-dark btn-sm">{t('Voir plus')} <Icon name="arrow" size={16} /></Link>
              </div>
              <div className="news-list">
                {data.news.length ? data.news.map((p) => (
                  <Link key={p.id} to={`/activites/${p.slug}?type=actualite`} className="news-row">
                    <span className="news-thumb">{p.cover_url ? <img src={p.cover_url} alt="" loading="lazy" /> : <Logo alt="" className="ph" />}</span>
                    <span>
                      <strong>{p.title}</strong>
                      <span className="event-line"><Icon name="clock" size={16} /> {fmtDate(p.published_at)}</span>
                    </span>
                  </Link>
                )) : <p className="muted" style={{ padding: 18, margin: 0 }}>{t('Les actualités du Daara apparaîtront ici.')}</p>}
              </div>
            </div>

            {photos.length > 0 && (
              <div className="trio-col">
                <div className="trio-head">
                  <h2><span className="trio-ico"><Icon name="image" size={26} /></span> {t('Galerie')}</h2>
                  <Link to="/photos" className="btn pill btn-dark btn-sm">{t('Voir plus')} <Icon name="arrow" size={16} /></Link>
                </div>
                <div className="fan">
                  {photos.slice(0, 3).map((p, i) => (
                    <button key={p.id} type="button" onClick={() => setOpen(i)} aria-label={p.caption ? t('Agrandir : {x}', { x: p.caption }) : t("Agrandir l'image")}>
                      <img src={p.url} alt={p.caption ?? ''} loading="lazy" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {quote && (
              <figure className="quote-card">
                <span className="quote-mark" aria-hidden="true">“</span>
                <blockquote>{quote}</blockquote>
                <span className="quote-rule" aria-hidden="true" />
                <MosqueMark className="quote-mosque back" />
                <MosqueMark className="quote-mosque" />
              </figure>
            )}
          </div>
        </section>
      )}

      {data && <Showcase items={data.highlights ?? []} />}

      {data && data.videos.length > 0 && (
        <section className="section">
          <div className="container">
            <div className="section-head">
              <div><div className="eyebrow">{t('Vidéos')}</div><h2>{t('À revoir')}</h2></div>
              <Link to="/videos" className="btn pill btn-dark btn-sm">{t('Toutes les vidéos')} <Icon name="arrow" size={16} /></Link>
            </div>
            <div className="grid-2">{data.videos.map((v) => <VideoCard key={v.id} video={v} />)}</div>
          </div>
        </section>
      )}

      {open !== null && <Lightbox photos={photos} index={open} onChange={setOpen} onClose={() => setOpen(null)} />}
    </div>
  )
}
