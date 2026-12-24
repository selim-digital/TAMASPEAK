import { Icon } from './Icon.jsx'

/**
 * One row of a list of doors: an icon, what it is, a detail if there is one, and a chevron. Rows
 * sit in a bordered container (`overflow-hidden rounded-2xl border border-line bg-cream`); the
 * last one takes `dernier` so that no line closes the list.
 *
 * The title is at the "body" size (16px): these rows are what the learner reads to find their
 * way, they used to be 12 to 13px.
 */
export function Ligne({ icone, titre, detail, onClick, dernier = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-h-14 w-full items-center gap-3 px-3.5 py-2 text-left transition-colors active:bg-sand ${dernier ? '' : 'border-b border-line'}`}
    >
      <span className="grid h-9 w-9 flex-none place-items-center rounded-xl bg-turquoise-deep text-white" aria-hidden="true">
        {typeof icone === 'string' ? <Icon name={icone} size={19} /> : icone}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-body font-bold leading-snug">{titre}</span>
        {detail && <span className="block text-small font-semibold leading-snug tabular-nums text-ink-soft">{detail}</span>}
      </span>
      <Icon name="chevron" size={18} className="text-ink-soft" />
    </button>
  )
}
