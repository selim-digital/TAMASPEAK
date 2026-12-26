/**
 * The two halves of a "one thing to see, one thing to do" screen: welcome, presentation, rewards,
 * duels. On a phone held upright they are nothing at all (`contents`): what they hold is stacked,
 * as if they were not there. On a phone held sideways, where stacking would push the button below
 * the screen, they stand side by side.
 *
 * The parent is the flex column that holds them; it takes the `VOLETS` classes.
 */
export const VOLETS = 'couche:flex-row couche:items-stretch couche:gap-8 couche:py-3'

export function Volet({ children, className = '' }) {
  return (
    <div className={`contents couche:my-auto couche:flex couche:min-w-0 couche:flex-1 couche:flex-col couche:items-center ${className}`}>
      {children}
    </div>
  )
}
