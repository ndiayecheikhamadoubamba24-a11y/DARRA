import { lang, t } from './i18n'

/** Format de date dans la langue du site. */
const both = (options: Intl.DateTimeFormatOptions) => {
  const formats = { fr: new Intl.DateTimeFormat('fr-FR', options), es: new Intl.DateTimeFormat('es-ES', options) }
  return { format: (d: Date) => formats[lang()].format(d) }
}
const dateFmt = both({ day: '2-digit', month: 'long', year: 'numeric' })
const shortFmt = both({ day: '2-digit', month: '2-digit', year: 'numeric' })
const timeFmt = both({ hour: '2-digit', minute: '2-digit' })
const monthFmt = both({ month: 'long', year: 'numeric' })
const monthShort = both({ month: 'short' })

const parse = (d: string) => (/^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(d + 'T12:00:00') : new Date(d))

export const fmtDate = (d?: string | null) => (d ? dateFmt.format(parse(d)) : '')
export const fmtShort = (d?: string | null) => (d ? shortFmt.format(parse(d)) : '')
export const fmtDateTime = (d?: string | null) => (d ? t('{date} à {time}', { date: shortFmt.format(parse(d)), time: timeFmt.format(parse(d)) }) : '')
export const fmtTime = (d?: string | null) => (d ? timeFmt.format(parse(d)) : '')

export const fmtPeriod = (p?: string | null) => {
  if (!p) return ''
  const s = monthFmt.format(new Date(p + '-15T12:00:00'))
  return s.charAt(0).toUpperCase() + s.slice(1)
}
export const fmtMonthShort = (p: string | Date) => monthShort.format(typeof p === 'string' ? new Date(p + '-15T12:00:00') : p).replace('.', '')

/** Devise du site (paramètre « currency »), mise à jour au chargement des paramètres. */
let siteCurrency = '€'
export const setCurrency = (c?: string | null) => {
  siteCurrency = c?.trim() || '€'
}
export const getCurrency = () => siteCurrency

/** Deux décimales si besoin (10 €, 12,50 €). Le franc CFA n'a pas de centimes. */
export const fmtMoney = (n: number | string | null | undefined, currency = siteCurrency) => {
  const v = Number(n ?? 0)
  const noCents = /^(fcfa|xof|cfa)$/i.test(currency)
  const digits = noCents ? 0 : v % 1 ? 2 : 0
  return `${v.toLocaleString(lang() === 'es' ? 'es-ES' : 'fr-FR', { minimumFractionDigits: digits, maximumFractionDigits: digits })} ${currency}`
}

export const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export const currentPeriod = () => today().slice(0, 7)

/** Date ISO -> valeur d'un champ <input type="datetime-local">. */
export const toLocalInput = (d?: string | null) => {
  if (!d) return ''
  const x = new Date(d)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}T${pad(x.getHours())}:${pad(x.getMinutes())}`
}
/** Valeur locale -> ISO avec fuseau, pour que le serveur enregistre la bonne heure. */
export const fromLocalInput = (v: string) => (v ? new Date(v).toISOString() : '')

export const STATUS_LABEL = { a_jour: 'À jour', en_retard: 'En retard', inactif: 'Inactif' } as const
export const ROLE_LABEL = { admin: 'Administrateur principal', tresorier: 'Trésorier', editeur: 'Éditeur', membre: 'Membre' } as const
export const METHOD_LABEL = { especes: 'Espèces', virement: 'Virement', mobile_money: 'Mobile money' } as const
