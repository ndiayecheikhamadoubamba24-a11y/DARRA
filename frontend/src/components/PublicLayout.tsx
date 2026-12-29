import '@fontsource-variable/open-sans/wdth.css'
import '@fontsource-variable/open-sans/wdth-italic.css'
import '../site.css'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { homeOf, useAuth } from '../lib/auth'
import { Logo, useSetting, useSettings } from '../lib/settings'
import type { Highlight } from '../lib/types'
import { useApi } from '../lib/useApi'
import { useDepthEffects } from './Depth3D'
import { BrandIcon, Icon, type BrandName } from './Icon'
import LangSwitch from './LangSwitch'
import { MenuIcon } from './ui'
import { t } from '../lib/i18n'

interface NavItem { to: string; label: string; active: boolean; children?: { to: string; label: string }[] }

function Socials() {
  const { settings } = useSettings()
  const list: [BrandName, string, string | null | undefined][] = [
    ['facebook', 'Facebook', settings.facebook_url],
    ['youtube', 'YouTube', settings.youtube_url],
    ['instagram', 'Instagram', settings.instagram_url],
    ['tiktok', 'TikTok', settings.tiktok_url],
    ['whatsapp', 'WhatsApp', settings.contact_whatsapp && `https://wa.me/${settings.contact_whatsapp.replace(/\D/g, '')}`],
  ]
  const shown = list.filter(([, , url]) => url)
  if (!shown.length) return null
  return (
    <span className="socials">
      {shown.map(([k, label, url]) => <a key={k} href={url!} target="_blank" rel="noreferrer" aria-label={label}><BrandIcon name={k} /></a>)}
    </span>
  )
}

export default function PublicLayout() {
  useDepthEffects()
  const [open, setOpen] = useState(false)
  const [searching, setSearching] = useState(false)
  const [term, setTerm] = useState('')
  const searchInput = useRef<HTMLInputElement>(null)
  const { pathname, search } = useLocation()
  const nav = useNavigate()
  const { user } = useAuth()
  const name = useSetting('site_name', 'Daara Touba Tenerife')
  const tagline = useSetting('tagline', t('Tenerife, Espagne'))
  const slogan = useSetting('slogan', t('Apprendre • Partager • Bâtir ensemble'))
  const phone = useSetting('contact_phone')
  const email = useSetting('contact_email')
  const { data: activities } = useApi<Highlight[]>('/public/activities')

  const news = new URLSearchParams(search).get('type') === 'actualite'
  const links: NavItem[] = [
    { to: '/', label: t('Accueil'), active: pathname === '/' },
    { to: '/qui-sommes-nous', label: t('À propos'), active: pathname === '/qui-sommes-nous' },
    {
      to: '/nos-activites', label: t('Nos activités'), active: pathname === '/nos-activites',
      children: activities?.map((a) => ({ to: `/nos-activites#activite-${a.id}`, label: a.title })),
    },
    { to: '/activites?type=actualite', label: t('Publications'), active: pathname.startsWith('/activites') && news },
    { to: '/activites', label: t('Événements'), active: pathname.startsWith('/activites') && !news },
    {
      to: '/photos', label: t('Galerie'), active: pathname.startsWith('/photos') || pathname === '/videos',
      children: [{ to: '/photos', label: t('Photos') }, { to: '/videos', label: t('Vidéos') }],
    },
    { to: '/contact', label: t('Contact'), active: pathname === '/contact' },
  ]

  useEffect(() => {
    setOpen(false)
    setSearching(false)
    window.scrollTo(0, 0)
  }, [pathname, search])

  useEffect(() => { if (searching) searchInput.current?.focus() }, [searching])

  const submitSearch = (e: FormEvent) => {
    e.preventDefault()
    if (!term.trim()) return
    nav(`/activites?tab=all&q=${encodeURIComponent(term.trim())}`)
    setTerm('')
  }
  // Après un clic dans un sous-menu, on retire le focus pour qu'il se referme.
  const closeMenus = () => (document.activeElement as HTMLElement | null)?.blur()

  return (
    <div className="site">
      <div className="utility">
        <div className="container wide">
          <span className="u-item"><Icon name="pin" size={18} /> {tagline}</span>
          {email && <a className="u-item u-sep" href={`mailto:${email}`}><Icon name="mail" size={18} /> <span className="u-long">{email}</span></a>}
          {phone && <a className="u-item u-sep" href={`tel:${phone.replace(/\s/g, '')}`}><Icon name="phone" size={18} /> <span className="u-long">{phone}</span></a>}
          <span className="spacer" />
          <Socials />
          <LangSwitch />
          <Link to={user ? homeOf(user) : '/connexion'} className="login-pill"><Icon name="user" size={17} /> {user ? t('Mon espace') : t('Se connecter')}</Link>
        </div>
      </div>

      <header className="masthead">
        <div className="container wide">
          <Link to="/" className="mast-brand" aria-label={t('{name}, accueil', { name })}>
            <Logo alt="" width={84} height={84} />
            <span><strong>{name}</strong><small>{slogan}</small></span>
          </Link>
          <nav className="mast-nav" aria-label={t('Navigation principale')}>
            {links.map((l) => (
              <div key={l.label} className="mast-item">
                <Link to={l.to} className={l.active ? 'on' : ''} aria-current={l.active ? 'page' : undefined}>
                  {l.label}{!!l.children?.length && <Icon name="chevron" size={16} />}
                </Link>
                {!!l.children?.length && (
                  <div className="mast-drop">{l.children.map((c) => <Link key={c.to} to={c.to} onClick={closeMenus}>{c.label}</Link>)}</div>
                )}
              </div>
            ))}
          </nav>
          <button type="button" className="round-btn" onClick={() => setSearching((s) => !s)} aria-expanded={searching} aria-label={t('Rechercher')}><Icon name="search" size={22} /></button>
          <button type="button" className="round-btn burger" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={t('Menu')}><MenuIcon /></button>
        </div>
        <svg className="mast-curve" viewBox="0 0 1440 40" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 0H1440C1080 0 700 2 430 10C300 14 220 40 130 36C70 33 40 12 0 0Z" fill="var(--cream)" />
        </svg>
        {searching && (
          <form className="search-pop" role="search" onSubmit={submitSearch}>
            <input ref={searchInput} type="search" value={term} onChange={(e) => setTerm(e.target.value)} placeholder={t('Rechercher une publication, un événement…')} aria-label={t('Rechercher')} />
            <button className="btn pill btn-dark">{t('Rechercher')}</button>
          </form>
        )}
        {open && (
          <nav className="mast-mobile" aria-label={t('Navigation mobile')}>
            {links.map((l) => <Link key={l.label} to={l.to} className={l.active ? 'on' : ''}>{l.label}</Link>)}
            <Link to="/videos" className={pathname === '/videos' ? 'on' : ''}>{t('Vidéos')}</Link>
            {!user && <Link to="/adhesion" className={pathname === '/adhesion' ? 'on' : ''}>{t('Faire partie du Daara')}</Link>}
          </nav>
        )}
      </header>

      <main><Outlet /></main>

      <footer className="foot">
        <div className="container wide">
          <Link to="/" className="mast-brand">
            <Logo alt="" width={72} height={72} />
            <span><strong>{name}</strong><small>{slogan}</small></span>
          </Link>
          <nav aria-label={t('Pied de page')}>{links.map((l) => <Link key={l.label} to={l.to}>{l.label}</Link>)}</nav>
          <div className="foot-social"><Socials /></div>
          <div className="foot-legal">
            © {new Date().getFullYear()} {name}. {t('Tous droits réservés.')}
            {!user && <Link to="/adhesion">{t('Faire partie du Daara')}</Link>}
            <Link to="/admin">{t('Espace des responsables')}</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
