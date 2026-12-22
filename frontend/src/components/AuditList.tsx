import { fmtDateTime } from '../lib/format'
import type { AuditEntry } from '../lib/types'

const ACTIONS: Record<string, string> = {
  paiement: 'Paiement enregistré',
  correction: 'Paiement corrigé',
  annulation: 'Paiement annulé',
  creation: 'Création',
  modification: 'Modification',
  suppression: 'Suppression',
  connexion: 'Connexion',
  parametres: 'Paramètres modifiés',
  adhesion_acceptee: 'Adhésion acceptée',
  adhesion_refusee: 'Adhésion refusée',
  reinitialisation_mot_de_passe: 'Mot de passe réinitialisé',
  changement_mot_de_passe: 'Mot de passe changé',
}
const SUBJECTS: Record<string, string> = {
  Member: 'membre', Contribution: 'paiement', Post: 'publication', Album: 'album', Video: 'vidéo', User: 'compte', MembershipQuestion: "question d'adhésion", MembershipRequest: "demande d'adhésion", Setting: 'paramètres',
}

const show = (v: unknown) => (v === null || v === undefined || v === '' ? '∅' : typeof v === 'object' ? JSON.stringify(v) : String(v))

function Changes({ c }: { c: Record<string, unknown> | null }) {
  if (!c) return null
  const before = (c['avant'] ?? {}) as Record<string, unknown>
  const after = (c['après'] ?? {}) as Record<string, unknown>
  const keys = Object.keys(after)
  return (
    <div className="audit-change">
      {typeof c['motif'] === 'string' && <div>Motif : <em>{c['motif'] as string}</em></div>}
      {'avant' in c
        ? keys.map((k) => (
            <div key={k}>
              {k} : <code>{show(before[k])}</code> → <code>{show(after[k])}</code>
            </div>
          ))
        : 'après' in c
          ? keys.map((k) => <span key={k}>{k} : <code>{show(after[k])}</code> </span>)
          : Object.entries(c).filter(([k]) => k !== 'motif').map(([k, v]) => <span key={k}>{k} : <code>{show(v)}</code> </span>)}
    </div>
  )
}

export default function AuditList({ entries }: { entries: AuditEntry[] }) {
  if (!entries.length) return <p className="muted">Aucune modification enregistrée.</p>
  return (
    <ul className="list">
      {entries.map((e) => (
        <li key={e.id} style={{ alignItems: 'flex-start' }}>
          <div style={{ minWidth: 0 }}>
            <div>
              <strong>{ACTIONS[e.action] ?? e.action}</strong>
              <span className="muted small"> · {SUBJECTS[e.subject_type] ?? e.subject_type}{e.subject_id ? ` n°${e.subject_id}` : ''}</span>
            </div>
            <div className="muted small">{fmtDateTime(e.created_at)} par {e.user?.name ?? 'système'}</div>
            <Changes c={e.changes} />
          </div>
        </li>
      ))}
    </ul>
  )
}
