import { lang, switchLang, t } from '../lib/i18n'

const LANGS = [['fr', 'Français'], ['es', 'Español']] as const

/** Choix de la langue du site : FR | ES. */
export default function LangSwitch({ className = '' }: { className?: string }) {
  return (
    <span className={`lang-switch ${className}`} role="group" aria-label={t('Langue')}>
      {LANGS.map(([code, name]) => (
        <button key={code} type="button" lang={code} title={name} aria-label={name} aria-pressed={lang() === code}
          onClick={() => lang() !== code && switchLang(code)}>{code.toUpperCase()}</button>
      ))}
    </span>
  )
}
