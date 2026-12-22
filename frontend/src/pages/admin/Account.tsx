import PasswordForm from '../../components/PasswordForm'
import { useAuth } from '../../lib/auth'
import { ROLE_LABEL } from '../../lib/format'
import { useDocumentTitle } from '../../lib/useApi'

export default function Account() {
  useDocumentTitle('Mon compte')
  const { user } = useAuth()
  return (
    <>
      <div className="page-title"><h1>Mon compte</h1></div>
      <div className="card card-body" style={{ maxWidth: 520, marginBottom: 16 }}>
        <div><strong>{user?.name}</strong></div>
        <div className="muted">{user?.email} · {user && ROLE_LABEL[user.role]}</div>
      </div>
      <PasswordForm />
    </>
  )
}
