import { Logo } from '../lib/settings'
import { useEffect, useState } from 'react'
import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { ROLE_LABEL } from '../lib/format'
import type { Role } from '../lib/types'
import { useApi } from '../lib/useApi'
import { MenuIcon, Spinner } from './ui'

type Item = { to: string; label: string; icon: string; roles: Role[]; end?: boolean; count?: number }

export default function AdminLayout() {
  const { user, loading, logout, can } = useAuth()
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const staff = !!user && user.role !== 'membre'
  const { data: dash, reload } = useApi<{ unread_messages: number; pending_requests?: number }>(staff ? `/admin/dashboard?nav=${pathname.startsWith('/admin/messages') ? pathname : ''}` : null)

  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    window.addEventListener('daara:counts', reload)
    return () => window.removeEventListener('daara:counts', reload)
  }, [reload])

  if (loading) return <Spinner />
  if (!user) return <Navigate to="/connexion" replace state={{ from: pathname }} />
  if (!staff) return <Navigate to="/mon-espace" replace />

  const groups: { title: string; items: Item[] }[] = [
    { title: '', items: [{ to: '/admin', label: 'Tableau de bord', icon: '◧', roles: ['tresorier', 'editeur'], end: true }] },
    {
      title: 'Cotisations',
      items: [
        { to: '/admin/adhesions', label: "Demandes d'adhésion", icon: '📝', roles: [], count: dash?.pending_requests },
        { to: '/admin/membres', label: 'Membres', icon: '👥', roles: ['tresorier'] },
        { to: '/admin/paiements', label: 'Paiements', icon: '💶', roles: ['tresorier'] },
        { to: '/admin/rappels', label: 'Rappels WhatsApp', icon: '💬', roles: ['tresorier'] },
      ],
    },
    {
      title: 'Publications',
      items: [
        { to: '/admin/accueil', label: "Sections de l'accueil", icon: '🏠', roles: ['editeur'] },
        { to: '/admin/activites', label: 'Nos activités', icon: '📖', roles: ['editeur'] },
        { to: '/admin/evenements', label: 'Événements', icon: '📅', roles: ['editeur'] },
        { to: '/admin/publications', label: 'Actualités', icon: '📰', roles: ['editeur'] },
        { to: '/admin/albums', label: 'Photos', icon: '🖼', roles: ['editeur'] },
        { to: '/admin/videos', label: 'Vidéos', icon: '🎬', roles: ['editeur'] },
        { to: '/admin/bureau', label: 'Le bureau', icon: '🤝', roles: ['editeur'] },
        { to: '/admin/messages', label: 'Messages', icon: '✉', roles: ['editeur'], count: dash?.unread_messages },
      ],
    },
    {
      title: 'Administration',
      items: [
        { to: '/admin/utilisateurs', label: 'Comptes & rôles', icon: '🔑', roles: [] },
        { to: '/admin/parametres', label: 'Paramètres du site', icon: '⚙', roles: [] },
        { to: '/admin/journal', label: "Journal d'audit", icon: '📜', roles: [] },
      ],
    },
  ]

  const nav = (
    <>
      <Link to="/admin" className="brand">
        <Logo alt="" width={44} height={44} />
        <span><strong>Daara Touba</strong><small>Espace des responsables</small></span>
      </Link>
      <nav aria-label="Administration">
        {groups.map((g) => {
          const items = g.items.filter((i) => can(...i.roles))
          if (!items.length) return null
          return (
            <div key={g.title} style={{ display: 'contents' }}>
              {g.title && <div className="group">{g.title}</div>}
              {items.map((i) => (
                <NavLink key={i.to} to={i.to} end={i.end}>
                  <span aria-hidden="true">{i.icon}</span> {i.label}
                  {!!i.count && <span className="count">{i.count}</span>}
                </NavLink>
              ))}
            </div>
          )
        })}
      </nav>
      <div className="me">
        <div style={{ fontWeight: 700, color: '#fff' }}>{user.name}</div>
        <div style={{ color: '#9fbcad', fontSize: '.8rem', marginBottom: 8 }}>{ROLE_LABEL[user.role]}</div>
        <div className="row" style={{ gap: 14 }}>
          <Link to="/admin/compte">Mon compte</Link>
          {user.has_member && <Link to="/mon-espace">Mes cotisations</Link>}
          <a href="/" target="_blank" rel="noreferrer">Voir le site</a>
          <button className="link-btn" onClick={logout}>Déconnexion</button>
        </div>
      </div>
    </>
  )

  return (
    <div className="admin">
      <aside className={`sidebar ${open ? 'open' : ''}`}>{nav}</aside>
      {open && <div className="drawer-backdrop" onClick={() => setOpen(false)} />}
      <div style={{ minWidth: 0 }}>
        <div className="admin-top">
          <Link to="/admin" className="brand">
            <Logo alt="" width={38} height={38} />
            <strong>Daara Touba</strong>
          </Link>
          <button className="menu-btn" onClick={() => setOpen(true)} aria-label="Ouvrir le menu"><MenuIcon /></button>
        </div>
        <main className="admin-main">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

/** Protège une page selon le rôle. */
export function RequireRole({ roles, children }: { roles: Role[]; children: React.ReactNode }) {
  const { can } = useAuth()
  if (!can(...roles)) {
    return <div className="alert alert-error">Votre rôle ne permet pas d'accéder à cette page.</div>
  }
  return <>{children}</>
}
