import { Component } from 'react'
import { Button } from './Button.jsx'

/**
 * The safety net under the screens.
 *
 * React unmounts the WHOLE tree when a component throws while rendering and nothing catches it:
 * the learner is left with a blank page and no way out (seen on 24 Dec 2026 — an unexpected
 * answer from the server on the Cercle tab emptied the app). A boundary catches the exception
 * where it is placed and draws `secours` there instead; everything outside it keeps working.
 *
 * It has to be a class: React 18 offers no hook to catch a render error.
 *
 * Two of them are in place:
 *   - around the screens (App.jsx), so that the tab bar stays usable next to a broken screen;
 *   - around the whole app (main.jsx), as a last resort when the frame itself fails.
 *
 * `cle` names what is being shown (the current screen). When it changes, the error is forgotten:
 * leaving a broken screen by the tab bar or the "back" button must show the next screen, not the
 * fallback again. A `key` on the boundary would do the same, at the price of remounting every
 * screen on every navigation.
 *
 * `secours` is a function `({ reessayer }) => node`; without it nothing is drawn (an overlay that
 * fails simply does not show).
 */
export class ErrorBoundary extends Component {
  state = { erreur: null, cle: this.props.cle }

  static getDerivedStateFromError(erreur) {
    return { erreur }
  }

  static getDerivedStateFromProps(props, state) {
    return props.cle === state.cle ? null : { erreur: null, cle: props.cle }
  }

  // No componentDidCatch: React already writes the error and its component stack to the console.

  /** Draw the children again — for a fallback button that leads to the very screen that failed. */
  reessayer = () => this.setState({ erreur: null })

  render() {
    if (!this.state.erreur) return this.props.children
    return this.props.secours ? this.props.secours({ reessayer: this.reessayer }) : null
  }
}

/**
 * What the learner sees in place of a screen that failed.
 *
 * Plain on purpose — no mascot, no icon, no sound: if the failure came from a shared component,
 * a fallback that used it would fail in turn, and we would be back to the blank page.
 *
 * `onRetour` (with its label `retour`) leads back to a screen known to be safe; it is absent
 * when the whole app is down, where reloading is the only way out.
 */
export function EcranDeSecours({ retour, onRetour }) {
  return (
    <div role="alert" className="flex min-h-0 flex-1 flex-col items-center justify-center bg-cream px-6 text-center text-ink">
      <h2 className="text-title font-extrabold">Quelque chose s’est mal passé</h2>
      <p className="mt-2 text-body text-ink-soft">Cet écran n’a pas pu s’afficher. Rien n’est perdu.</p>
      <div className="mt-6 flex w-full max-w-[20rem] flex-col gap-2">
        {onRetour && (
          <Button variant="primary" onClick={onRetour}>
            {retour}
          </Button>
        )}
        <Button variant={onRetour ? 'ghost' : 'primary'} onClick={() => window.location.reload()}>
          Recharger l’app
        </Button>
      </div>
    </div>
  )
}
