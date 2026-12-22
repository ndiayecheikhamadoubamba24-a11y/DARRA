import { Link } from 'react-router-dom'
import type { Highlight } from '../lib/types'
import { Icon, type IconName } from './Icon'

/** Photo de l'activité, ou son dessin 3D tant qu'aucune photo n'a été envoyée. */
export function ActivityArt({ item }: { item: Highlight }) {
  if (item.image_url) return <img className="act-photo" src={item.image_url} alt="" loading="lazy" />
  return <img className="act-object" src={`/3d/${item.icon ?? 'coran'}.webp`} alt="" loading="lazy" />
}

export default function ActivityCard({ item }: { item: Highlight }) {
  return (
    <Link to={`/nos-activites#activite-${item.id}`} className="act-card">
      <span className="act-badge"><Icon name={(item.icon ?? 'coran') as IconName} size={26} /></span>
      <span className="act-art"><ActivityArt item={item} /></span>
      <strong>{item.title}</strong>
      {item.eyebrow && <small>{item.eyebrow}</small>}
    </Link>
  )
}
