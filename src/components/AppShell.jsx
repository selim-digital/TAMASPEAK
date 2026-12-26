/**
 * The frame of the app, on every screen size.
 *
 * - Phone (under 640px): the app fills the viewport, the tab bar sits at the bottom.
 * - Phone held sideways: the app takes the whole width, the tab bar becomes a slim rail on the left
 *   (at the bottom it would eat a seventh of the height).
 * - Tablet (640px and up): the phone arrangement, in a centred reading column. The root font size
 *   grows there (see "Large screens" in index.css), and every size in the app follows it.
 * - Wide screen (1024px and up): the tab bar becomes a full rail on the left, and the room given to
 *   the screen depends on what it is (`cadre`):
 *     'colonne'      a reading column, full height — stories, dictionary, path;
 *     'large'        a wide area, full height — dashboards and games, laid out in columns;
 *     'carte'        a centred card — welcome, rewards, account: little to show, and stretched over
 *                    a tall screen it left a void between the text and its button;
 *     'carte-large'  a wide centred card — lessons: question on one side, answers on the other.
 *
 * `barre` is the navigation (absent during immersive flows such as a lesson), `calque` anything
 * laid over the current screen.
 */
const CARTE = 'lg:my-auto lg:h-[calc(100%-2rem)] lg:flex-none lg:rounded-3xl lg:border lg:shadow-[0_18px_50px_-30px_rgba(30,37,48,.45)]'
const CADRES = {
  colonne: 'sm:max-w-[34rem]',
  large: 'sm:max-w-[34rem] ample:max-w-[68rem]',
  carte: `sm:max-w-[34rem] lg:max-h-[46rem] ${CARTE}`,
  'carte-large': `sm:max-w-[34rem] lg:max-h-[46rem] ample:max-h-[38rem] ample:max-w-[62rem] ${CARTE}`,
}

export function AppShell({ children, barre = null, calque = null, cadre = 'colonne' }) {
  return (
    // The side insets keep a phone held sideways clear of its notch.
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-cream pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] sm:bg-sand couche:flex-row couche:bg-cream lg:flex-row">
      {/* `min-h-0` is required: without it a flex child refuses to shrink below its content, the
          scrolling area stretches and the bottom of the screen is cut off.
          Without a tab bar, nothing else keeps the button clear of the iPhone home indicator. The
          screens already leave about 12px below their button, hence the subtraction. */}
      <main
        className={`relative mx-auto flex min-h-0 w-full flex-1 flex-col overflow-hidden bg-cream sm:border-x sm:border-line couche:order-2 couche:min-w-0 couche:max-w-none couche:border-0 lg:order-2 ${CADRES[cadre]} ${
          barre ? '' : 'pb-[max(0px,calc(env(safe-area-inset-bottom)-12px))]'
        }`}
      >
        {children}
        {calque}
      </main>
      {barre}
    </div>
  )
}
