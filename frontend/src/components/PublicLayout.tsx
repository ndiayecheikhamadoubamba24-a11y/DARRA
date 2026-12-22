import { useDepthEffects } from './Depth3D'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Logo, useSetting, useSettings } from '../lib/settings'
import { MenuIcon } from './ui'

const LINKS = [
  { to: '/', label: 'Accueil', end: true },
  { to: '/qui-sommes-nous', label: 'Qui sommes-nous' },
  { to: '/activites', label: 'Activités' },
  { to: '/photos', label: 'Photos' },
  { to: '/videos', label: 'Vidéos' },
  { to: '/contact', label: 'Contact' },
]

export default function PublicLayout() {
  useDepthEffects()
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const name = useSetting('site_name', 'Daara Touba Tenerife')
  const tagline = useSetting('tagline', 'Dakar, Sénégal')
  const phone = useSetting('contact_phone')
  const email = useSetting('contact_email')
  const address = useSetting('contact_address')
  const socials = [
    ['facebook_url', 'Facebook'],
    ['youtube_url', 'YouTube'],
    ['instagram_url', 'Instagram'],
    ['tiktok_url', 'TikTok'],
  ] as const
  const { settings } = useSettings()
  const socialValues = socials.map(([k, l]) => [settings[k] ?? '', l] as const).filter(([u]) => u)

  useEffect(() => {
    setOpen(false)
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <>
      {(phone || email) && (
        <div className="topbar">
          <div className="container">
            {phone && <a href={`tel:${phone.replace(/\s/g, '')}`}>☎ {phone}</a>}
            {email && <a href={`mailto:${email}`}>✉ {email}</a>}
          </div>
        </div>
      )}
      <header className="site-header">
        <div className="sn-strip" aria-hidden="true" />
        <div className="container">
          <Link to="/" className="brand" aria-label="Accueil">
            <Logo alt="" width={52} height={52} />
            <span>
              <strong>{name}</strong>
              <small>{tagline}</small>
            </span>
          </Link>
          <nav className="nav" aria-label="Navigation principale">
            {LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end}>{l.label}</NavLink>
            ))}
          </nav>
          <button className="menu-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Menu">
            <MenuIcon />
          </button>
        </div>
        {open && (
          <nav className="mobile-nav" aria-label="Navigation mobile">
            {LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end}>{l.label}</NavLink>
            ))}
          </nav>
        )}
      </header>

      <main>
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="sn-strip" aria-hidden="true" style={{ marginTop: -44, marginBottom: 40 }} />
        <div className="container">
          <div className="cols">
            <div>
              <div className="brand" style={{ color: '#fff', marginBottom: 12 }}>
                <Logo alt="" width={52} height={52} />
                <span><strong>{name}</strong><small style={{ color: '#9fbcad' }}>{tagline}</small></span>
              </div>
              <p className="small" dir="rtl" lang="ar" style={{ color: 'var(--gold-500)', fontSize: '1.2rem', margin: 0 }}>دار طوبا طنريف</p>
            </div>
            <div>
              <h4>Navigation</h4>
              <ul>{LINKS.map((l) => <li key={l.to}><Link to={l.to}>{l.label}</Link></li>)}</ul>
            </div>
            <div>
              <h4>Nous joindre</h4>
              <ul>
                {address && <li>{address}</li>}
                {phone && <li><a href={`tel:${phone.replace(/\s/g, '')}`}>{phone}</a></li>}
                {email && <li><a href={`mailto:${email}`}>{email}</a></li>}
                {socialValues.map(([u, l]) => <li key={l}><a href={u} target="_blank" rel="noreferrer">{l}</a></li>)}
              </ul>
            </div>
          </div>
          <div className="bottom">
            <span>© {new Date().getFullYear()} {name} · Jërëjëf ci seen ndimbal</span>
            <Link to="/admin">Espace des responsables</Link>
          </div>
        </div>
      </footer>
    </>
  )
}
