/**
 * Duolingo-style pressable button with a solid bottom shadow that
 * "compresses" on press. Variants map to the brand palette.
 *
 * Filled variants (primary, coral) carry a white label at 19px bold on the "Lumineux" action
 * colours: that size is what makes 3.2:1 / 3.3:1 acceptable (large-text threshold, 3:1).
 * Do not shrink these labels without darkening the fill.
 */
const FILLED = 'text-white text-[19px] [text-shadow:0_1px_0_rgba(0,0,0,.16)]'
const VARIANTS = {
  primary: `bg-action shadow-[0_5px_0_var(--color-action-dark)] ${FILLED}`,
  coral: `bg-coral-action shadow-[0_5px_0_var(--color-coral-action-dark)] ${FILLED}`,
  ghost: 'bg-transparent text-turquoise-deep shadow-none text-[15px]',
  neutral: 'bg-sand-2 text-ink shadow-[0_5px_0_var(--color-line)] text-[15px]',
}

/* A disabled button turns grey instead of fading: at 60% opacity the turquoise still read as
   an active button (and its label fell to 1.7:1). */
const DISABLED =
  'disabled:cursor-not-allowed disabled:bg-sand-2 disabled:text-ink-soft disabled:shadow-[0_5px_0_var(--color-line)] disabled:[text-shadow:none]'

export function Button({ variant = 'primary', className = '', children, ...props }) {
  return (
    <button
      className={[
        'w-full rounded-2xl py-[14px] font-extrabold leading-6 tracking-tight',
        'transition-transform duration-75 active:translate-y-[2px]',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-turquoise-deep',
        DISABLED,
        VARIANTS[variant],
        className,
      ].join(' ')}
      {...props}
    >
      {children}
    </button>
  )
}
