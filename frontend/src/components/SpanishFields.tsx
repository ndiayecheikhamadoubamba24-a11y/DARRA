import { fieldError, Field } from './ui'

/** Textes espagnols d'une fiche : { title: 'Hola', … }. */
export type Spanish = Record<string, string | null | undefined>

/** Ajoute les textes espagnols à un formulaire envoyé avec des fichiers. */
// eslint-disable-next-line react-refresh/only-export-components
export const appendSpanish = (fd: FormData, es: Spanish) => Object.entries(es).forEach(([k, v]) => fd.append(`es[${k}]`, v ?? ''))

/** Version espagnole, facultative : ce qui reste vide s'affiche en français sur le site en espagnol. */
export default function SpanishFields({ fields, value, onChange, error }: {
  fields: { key: string; label: string; max?: number; rows?: number }[]
  value: Spanish
  onChange: (es: Spanish) => void
  error?: unknown
}) {
  return (
    <details className="es-fields" open={fields.some((f) => fieldError(error, `es.${f.key}`)) || undefined}>
      <summary>Version espagnole <em className="hint">· facultative</em></summary>
      <div className="stack">
        <p className="muted small" style={{ margin: 0 }}>Pour les visiteurs qui choisissent « ES ». Ce qui reste vide s'affiche en français.</p>
        {fields.map(({ key, label, max, rows }) => {
          const props = { className: 'input', lang: 'es', value: value[key] ?? '', maxLength: max, onChange: (e: { target: { value: string } }) => onChange({ ...value, [key]: e.target.value }) }
          return (
            <Field key={key} label={`${label} (espagnol)`} error={fieldError(error, `es.${key}`)}>
              {rows ? <textarea rows={rows} {...props} /> : <input {...props} />}
            </Field>
          )
        })}
      </div>
    </details>
  )
}
