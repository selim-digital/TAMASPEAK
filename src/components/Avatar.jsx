import { FAMILY } from './mascots/Family.jsx'
import { Akermus } from './mascots/Akermus.jsx'
import { rem } from '../lib/rem.js'

/**
 * Avatars disponibles : la mascotte Akermus et les six membres de la famille.
 * (Aucune photo — l'app ne demande jamais d'image personnelle.)
 */
export const AVATARS = [
  // Akermus has his own framing (`cadre`): his drawing keeps empty headroom above him (room for
  // the celebration jump) and he is shorter than the family figures, so the framing used for them
  // left the round almost empty. `zoom` and `top` are in avatar sizes: he is drawn twice the
  // round's height and lifted so the window runs from his fruit down to his cheeks.
  { id: 'akermus', name: 'Akermus', cadre: { zoom: 2, top: -0.55 }, Comp: ({ height }) => <Akermus height={height} /> },
  ...FAMILY.map(({ id, name, Comp }) => ({ id, name, Comp })),
]

export const findAvatar = (id) => AVATARS.find((a) => a.id === id) || AVATARS[0]

/** Avatar dans une pastille ronde, taille libre. */
export function Avatar({ id, size = 56, className = '' }) {
  const { Comp, cadre } = findAvatar(id)
  return (
    <span
      className={`relative grid flex-none place-items-center overflow-hidden rounded-full border border-line bg-cream ${className}`}
      // `--dessin: 1`: the drawing is cropped by the round, it cannot shrink without it.
      style={{ width: rem(size), height: rem(size), '--dessin': 1 }}
      aria-hidden="true"
    >
      {cadre ? (
        <span className="absolute left-1/2 block -translate-x-1/2" style={{ top: rem(Math.round(size * cadre.top)) }}>
          <Comp height={Math.round(size * cadre.zoom)} />
        </span>
      ) : (
        /* Le personnage est cadré sur sa moitié haute pour tenir dans le rond. */
        <span style={{ marginTop: rem(size * 0.28) }}>
          <Comp height={Math.round(size * 1.15)} />
        </span>
      )}
    </span>
  )
}
