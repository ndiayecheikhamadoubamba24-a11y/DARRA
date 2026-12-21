/* Données fictives de la version de démonstration. Aucune personne réelle. */

const pad = (n: number) => String(n).padStart(2, '0')
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const ym = (d: Date) => ymd(d).slice(0, 7)
const addDays = (n: number, h = 12, m = 0) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  d.setHours(h, m, 0, 0)
  return d
}
const monthsAgo = (n: number, day = 1) => {
  const d = new Date()
  d.setDate(1)
  d.setMonth(d.getMonth() - n)
  d.setDate(day)
  d.setHours(12, 0, 0, 0)
  return d
}

/** Illustration SVG (dégradé vert/or + motif), pour remplacer les vraies photos. */
export function illustration(label: string, variant = 0): string {
  const palettes = [
    ['#0e5c3c', '#13734c', '#c9a227'],
    ['#083b27', '#1b8a5b', '#e0bf4f'],
    ['#13734c', '#0b4d33', '#c9a227'],
    ['#6b5210', '#c9a227', '#0e5c3c'],
    ['#0b4d33', '#2a9d6a', '#fbf6e6'],
    ['#1d2a24', '#0e5c3c', '#c9a227'],
  ]
  const [a, b, c] = palettes[variant % palettes.length]
  const cx = 300 + ((variant * 137) % 380)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
<rect width="800" height="500" fill="url(#g)"/>
<circle cx="${cx}" cy="120" r="70" fill="${c}" opacity=".85"/><circle cx="${cx + 28}" cy="104" r="62" fill="${a}"/>
<g fill="#000" opacity=".22"><rect x="80" y="300" width="640" height="200"/><rect x="330" y="200" width="140" height="120"/><rect x="380" y="130" width="40" height="80"/>
<path d="M330 200 Q400 120 470 200Z"/></g>
<text x="400" y="440" font-family="system-ui,sans-serif" font-size="34" font-weight="700" fill="#fff" text-anchor="middle" opacity=".92">${label.replace(/[<&]/g, '')}</text>
</svg>`
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
}

export function buildDemoDb() {
  const now = new Date()
  const users = [
    { id: 1, name: 'Responsable (démo)', email: 'admin@demo.daara', role: 'admin', active: true, created_at: monthsAgo(14).toISOString() },
    { id: 2, name: 'Trésorier (démo)', email: 'tresorier@demo.daara', role: 'tresorier', active: true, created_at: monthsAgo(14).toISOString() },
    { id: 3, name: 'Éditeur (démo)', email: 'editeur@demo.daara', role: 'editeur', active: true, created_at: monthsAgo(10).toISOString() },
  ]

  const names = [
    ['Moussa', 'Diop'], ['Fatou', 'Ndiaye'], ['Ibrahima', 'Fall'], ['Aminata', 'Sow'], ['Cheikh', 'Mbacké'], ['Awa', 'Gueye'],
    ['Mamadou', 'Sarr'], ['Khady', 'Faye'], ['Ousmane', 'Ba'], ['Mariama', 'Diallo'], ['Serigne', 'Thiam'], ['Ndeye', 'Seck'],
    ['Abdou', 'Kane'], ['Coumba', 'Mbaye'],
  ]
  const methods = ['especes', 'virement', 'mobile_money']
  const members: any[] = []
  const contributions: any[] = []
  let cid = 0
  names.forEach(([first, last], i) => {
    const joined = monthsAgo(14 - (i % 6))
    members.push({
      id: i + 1, first_name: first, last_name: last, full_name: `${first} ${last}`,
      phone: `+34 600 ${pad(10 + i)} ${pad(20 + i * 3)} ${pad(30 + i)}`, address: i % 2 ? 'La Laguna, Tenerife' : 'Santa Cruz de Tenerife',
      joined_at: ymd(joined), active: i !== 11, reminders_enabled: i !== 9, notes: null, has_photo: false,
    })
    const late = i % 4 === 3 ? 2 : i === 12 ? 1 : 0
    for (let m = 11; m >= late; m--) {
      const d = monthsAgo(m, 2 + (i % 6))
      if (d < joined || d > now) continue
      cid++
      contributions.push({
        id: cid, receipt_number: `DTT-${d.getFullYear()}-${String(cid).padStart(5, '0')}`, member_id: i + 1,
        amount: i === 4 ? '15.00' : '10.00', paid_at: ymd(d), period: ym(d), method: methods[(i + m) % 3], note: null,
        recorded_by: 2, cancelled_at: null, cancelled_by: null, cancel_reason: null, created_at: d.toISOString(),
      })
    }
  })
  // Un exemple de paiement annulé et un exemple de correction, pour montrer la traçabilité.
  const dup = { ...contributions[3], id: ++cid, receipt_number: `DTT-${now.getFullYear()}-${String(cid).padStart(5, '0')}` }
  dup.cancelled_at = addDays(-30).toISOString(); dup.cancelled_by = 1; dup.cancel_reason = 'Paiement saisi deux fois'
  contributions.push(dup)

  const posts = [
    { id: 1, type: 'actualite', title: 'Notre Daara a désormais sa maison numérique', slug: 'lancement-du-site', excerpt: 'Actualités, activités, photos et vidéos : tout le Daara Touba Tenerife au même endroit.', body: "Le Daara Touba Tenerife lance aujourd'hui sa plateforme en ligne.\n\nVous y trouverez nos actualités, l'agenda de nos activités, les albums photos de nos événements et nos vidéos.\n\nLes responsables disposent aussi d'un espace privé pour suivre les cotisations de chaque membre en toute transparence.", event_date: null, location: null, cover_url: illustration('Bienvenue', 0), published_at: addDays(-2).toISOString() },
    { id: 2, type: 'activite', title: 'Récital du Coran et des Khassaïdes', slug: 'recital-khassaides', excerpt: 'Notre rencontre mensuelle de lecture et de chants religieux.', body: "Tous les membres et sympathisants sont les bienvenus.\n\nUn repas sera partagé à la fin de la rencontre.", event_date: addDays(10, 17).toISOString(), location: 'Santa Cruz de Tenerife', cover_url: illustration('Récital', 1), published_at: addDays(-1).toISOString() },
    { id: 3, type: 'activite', title: 'Journée de célébration de Kazu Rajab', slug: 'kazu-rajab', excerpt: 'Une journée de prières, de conférences et de partage.', body: "Programme : lecture du Coran le matin, conférence l'après-midi, repas en commun le soir.\n\nMerci de confirmer votre présence auprès des responsables.", event_date: addDays(26, 10).toISOString(), location: 'La Laguna, Tenerife', cover_url: illustration('Kazu Rajab', 3), published_at: addDays(-3).toISOString() },
    { id: 4, type: 'activite', title: 'Journée de solidarité', slug: 'journee-solidarite', excerpt: 'Collecte et distribution de repas aux personnes dans le besoin.', body: 'Merci aux nombreux bénévoles qui ont rendu cette journée possible. Plus de 150 repas ont été distribués.', event_date: addDays(-20, 10).toISOString(), location: 'Santa Cruz de Tenerife', cover_url: illustration('Solidarité', 2), published_at: addDays(-25).toISOString() },
    { id: 5, type: 'activite', title: 'Grand Magal de Touba à Tenerife', slug: 'magal-tenerife', excerpt: 'La communauté réunie pour commémorer le départ en exil de Cheikh Ahmadou Bamba.', body: 'Une journée de recueillement et de fraternité, qui a rassemblé des fidèles venus de toutes les îles Canaries.', event_date: addDays(-62, 9).toISOString(), location: 'Santa Cruz de Tenerife', cover_url: illustration('Magal', 5), published_at: addDays(-70).toISOString() },
    { id: 6, type: 'actualite', title: 'Bilan de la collecte pour la rénovation', slug: 'bilan-collecte', excerpt: 'Grâce à vous, l\'objectif est presque atteint.', body: 'Les dons et cotisations ont permis de financer la plus grande partie des travaux de notre lieu de rencontre. Jërëjëf à toutes et à tous.', event_date: null, location: null, cover_url: illustration('Merci', 4), published_at: addDays(-15).toISOString() },
    { id: 7, type: 'actualite', title: 'Brouillon : programme du prochain trimestre', slug: 'brouillon-programme', excerpt: 'Exemple de brouillon (invisible sur le site public).', body: '', event_date: null, location: null, cover_url: null, published_at: null },
  ].map((p) => ({ ...p, author: { id: 3, name: 'Éditeur (démo)' } }))

  let pid = 0
  const album = (id: number, title: string, slug: string, date: Date, desc: string, count: number, v: number) => ({
    id, title, slug, description: desc, event_date: ymd(date), published_at: date.toISOString(),
    photos: Array.from({ length: count }, (_, k) => ({ id: ++pid, album_id: id, url: illustration(`${title} · ${k + 1}`, v + k), caption: k === 0 ? title : null, position: k + 1 })),
  })
  const albums = [
    album(1, 'Grand Magal 2026', 'grand-magal-2026', addDays(-62), 'Célébration du Magal de Touba à Tenerife.', 8, 0),
    album(2, 'Journée de solidarité', 'journee-solidarite', addDays(-20), 'Distribution de repas.', 6, 2),
    album(3, 'Récital mensuel', 'recital-mensuel', addDays(-35), 'Lecture du Coran et des Khassaïdes.', 4, 4),
  ]

  const videos = [
    { id: 1, title: 'Exemple de vidéo (à remplacer par une vidéo du Daara)', description: 'Les vidéos YouTube du Daara s\'affichent ici.', youtube_id: 'aqz-KE-bpKQ', file_url: null, published_at: addDays(-5).toISOString() },
  ]

  const messages = [
    { id: 1, name: 'Lamine (visiteur fictif)', email: 'lamine@example.org', phone: null, message: "Assalamou alaykoum, je viens d'arriver à Tenerife. Comment puis-je rejoindre le Daara ?", read_at: null, created_at: addDays(-1, 18).toISOString() },
    { id: 2, name: 'Association culturelle (fictive)', email: 'contact@example.org', phone: null, message: 'Bonjour, nous aimerions vous inviter à notre journée interculturelle du mois prochain.', read_at: addDays(-4).toISOString(), created_at: addDays(-6, 10).toISOString() },
  ]

  const settings: Record<string, string> = {
    site_name: 'Daara Touba Tenerife',
    tagline: 'Îles Canaries, Espagne',
    welcome_title: 'Bienvenue au Daara Touba Tenerife',
    welcome_text: "Une communauté unie autour de la foi, du savoir et de l'entraide, au cœur de Tenerife.",
    about_history: "Le Daara Touba Tenerife rassemble les fidèles de la communauté mouride installés à Tenerife, aux Îles Canaries.\n\n(Texte de démonstration : il se modifie depuis l'espace des responsables, rubrique Paramètres.)",
    about_values: 'Foi et spiritualité\nTravail et dignité\nSolidarité et entraide\nTransmission du savoir',
    about_mission: 'Réunir la communauté, transmettre les enseignements, organiser les activités religieuses et culturelles, et soutenir chacun de ses membres.',
    about_organization: 'Le Daara est animé par un bureau : un responsable principal, un trésorier chargé des cotisations et une équipe chargée de la communication.',
    contact_phone: '', contact_email: 'contact@example.org', contact_whatsapp: '', contact_address: 'Tenerife, Îles Canaries, Espagne',
    map_query: 'Santa Cruz de Tenerife, España', facebook_url: '', youtube_url: '', instagram_url: '', tiktok_url: '',
    monthly_fee: '10', currency: '€',
    reminder_template: "Assalamou alaykoum {prenom},\n\nPetit rappel du {daara} : votre cotisation de {periode} ({montant}) n'a pas encore été enregistrée.\n\nSi vous avez déjà payé, merci de ne pas tenir compte de ce message. Jërëjëf !",
    reminder_auto: '1', reminder_day: '10', phone_country_code: '34',
  }

  const audit = [
    { id: 2, user: { id: 1, name: 'Responsable (démo)' }, action: 'annulation', subject_type: 'Contribution', subject_id: dup.id, changes: { motif: 'Paiement saisi deux fois' }, created_at: addDays(-30).toISOString() },
    { id: 1, user: { id: 2, name: 'Trésorier (démo)' }, action: 'paiement', subject_type: 'Contribution', subject_id: dup.id, changes: { après: { amount: dup.amount, period: dup.period } }, created_at: addDays(-31).toISOString() },
  ]

  const out: DemoDb = { users, members, contributions, posts, albums, videos, messages, settings, audit, reminders: [], version: 1 }
  return out
}

export interface DemoDb {
  users: any[]; members: any[]; contributions: any[]; posts: any[]; albums: any[]; videos: any[]
  messages: any[]; settings: Record<string, string>; audit: any[]; reminders: any[]; version: number
}
