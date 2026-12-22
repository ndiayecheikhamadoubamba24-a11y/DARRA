import { useState, type FormEvent } from 'react'
import { ErrorBox, Field, fieldError, Modal, Spinner, useToast } from '../../components/ui'
import { api } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { ROLE_LABEL } from '../../lib/format'
import type { Role, User } from '../../lib/types'
import { useApi, useDocumentTitle } from '../../lib/useApi'

const ROLE_HELP: Record<Role, string> = {
  admin: 'Accès complet : membres, cotisations, publications, comptes et paramètres.',
  tresorier: 'Gestion des membres et des paiements.',
  editeur: 'Publication des activités, photos et vidéos.',
  membre: 'Voit seulement ses propres cotisations. Aucun accès à l\'administration.',
}

function UserModal({ user, onClose, onSaved }: { user?: User; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ name: user?.name ?? '', email: user?.email ?? '', role: user?.role ?? 'tresorier', password: '', active: user?.active ?? true })
  const [error, setError] = useState<unknown>(null)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    try {
      if (user) await api.put(`/admin/users/${user.id}`, { ...form, password: form.password || null })
      else await api.post('/admin/users', form)
      onSaved()
    } catch (err) {
      setError(err)
    }
  }
  return (
    <Modal title={user ? 'Modifier le compte' : 'Nouveau compte responsable'} onClose={onClose}
      footer={<><button className="btn btn-ghost" onClick={onClose}>Annuler</button><button form="user-form" className="btn">Enregistrer</button></>}>
      <form id="user-form" onSubmit={submit} className="stack">
        <ErrorBox error={error} />
        <Field label="Nom" error={fieldError(error, 'name')}><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Field>
        <Field label="E-mail (identifiant)" error={fieldError(error, 'email')}><input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></Field>
        <Field label="Rôle" error={fieldError(error, 'role')}>
          <select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
            {Object.entries(ROLE_LABEL).filter(([k]) => k !== 'membre' || user?.member_id).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </Field>
        <p className="muted small" style={{ margin: 0 }}>{ROLE_HELP[form.role as Role]}</p>
        <Field label={user ? 'Nouveau mot de passe' : 'Mot de passe'} hint={user ? 'laisser vide pour ne pas changer' : '8 caractères minimum'} error={fieldError(error, 'password')}>
          <input className="input" type="text" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required={!user} autoComplete="new-password" />
        </Field>
        {user && <label className="checkbox"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Compte actif</label>}
      </form>
    </Modal>
  )
}

export default function Users() {
  useDocumentTitle('Comptes')
  const toast = useToast()
  const { user: me } = useAuth()
  const { data, loading, reload } = useApi<User[]>('/admin/users')
  const [editing, setEditing] = useState<User | 'new' | null>(null)
  const [deleting, setDeleting] = useState<User | null>(null)
  const [confirmText, setConfirmText] = useState('')
  const [busy, setBusy] = useState(false)

  const remove = async () => {
    if (!deleting) return
    setBusy(true)
    try {
      await api.del(`/admin/users/${deleting.id}`)
      toast(`Le compte de ${deleting.name} a été supprimé.`)
      setDeleting(null)
      reload()
    } catch (e) {
      toast((e as Error).message, true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="page-title">
        <h1>Comptes & rôles</h1>
        <span className="spacer" />
        <button className="btn" onClick={() => setEditing('new')}>+ Nouveau compte</button>
      </div>
      {loading && <Spinner />}
      {data && (
        <div className="card table-wrap">
          <table className="table responsive">
            <thead><tr><th>Nom</th><th>E-mail</th><th>Rôle</th><th>État</th><th /></tr></thead>
            <tbody>
              {data.map((u) => (
                <tr key={u.id}>
                  <td data-label="Nom"><strong>{u.name}</strong>{u.id === me?.id && <span className="muted small"> (vous)</span>}</td>
                  <td data-label="E-mail">{u.email}</td>
                  <td data-label="Rôle">{ROLE_LABEL[u.role]}</td>
                  <td data-label="État">{u.active ? <span className="badge badge-ok">Actif</span> : <span className="badge badge-off">Désactivé</span>}</td>
                  <td style={{ textAlign: 'right' }}>
                    <div className="row" style={{ justifyContent: 'flex-end', gap: 6 }}>
                      <button className="btn btn-ghost btn-sm" onClick={() => setEditing(u)}>Modifier</button>
                      {u.id !== me?.id && <button className="btn btn-danger btn-sm" onClick={() => { setDeleting(u); setConfirmText('') }}>Supprimer</button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {deleting && (
        <Modal title="Supprimer ce compte ?" onClose={() => setDeleting(null)}
          footer={<>
            <button className="btn btn-ghost" onClick={() => setDeleting(null)}>Annuler</button>
            <button className="btn btn-danger" disabled={busy || confirmText.trim().toUpperCase() !== 'SUPPRIMER'} onClick={remove}>Supprimer définitivement</button>
          </>}>
          <div className="stack">
            <p style={{ margin: 0 }}>
              Le compte de <strong>{deleting.name}</strong> ({deleting.email}) sera supprimé <strong>définitivement</strong> :
              la personne ne pourra plus se connecter et l'adresse e-mail pourra servir à créer un nouveau compte.
            </p>
            <p className="muted small" style={{ margin: 0 }}>Les paiements qu'elle a saisis restent dans l'historique, avec son nom. Pour bloquer l'accès sans supprimer, utilisez plutôt « Modifier » puis décochez « Compte actif ».</p>
            <Field label="Pour confirmer, tapez SUPPRIMER">
              <input className="input" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} autoFocus />
            </Field>
          </div>
        </Modal>
      )}
      {editing && (
        <UserModal user={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); toast('Compte enregistré.'); reload() }} />
      )}
    </>
  )
}
