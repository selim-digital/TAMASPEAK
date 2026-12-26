/**
 * The frame of the app, on every screen size.
 *
 * - Phone (under 640px): the app fills the viewport, the tab bar sits at the bottom.
 * - Tablet (640px and up): same arrangement, in a centred reading column. The root font size
 *   grows there (see "Large screens" in index.css), and every size in the app follows it.
 * - Wide screen (1024px and up): the tab bar becomes a rail on the left.
 *
 * It replaces the 330px phone mock-up that used to be drawn on anything wider than a phone: a
 * child on a tablet was looking at a small picture of a phone, with 9px labels.
 *
 * `barre` is the navigation (absent during immersive flows such as a lesson), `calque` anything
 * laid over the current screen, `bandeau` a line that takes its own place under it (and so hides
 * nothing: overlays are positioned inside the area above it).
 */
export function AppShell({ children, barre = null, calque = null, bandeau = null }) {
  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-cream sm:bg-sand lg:flex-row">
      {/* `min-h-0` is required: without it a flex child refuses to shrink below its content, the
          scrolling area stretches and the bottom of the screen is cut off. */}
      <main className="relative mx-auto flex min-h-0 w-full flex-1 flex-col overflow-hidden bg-cream sm:max-w-[34rem] sm:border-x sm:border-line lg:order-2">
        <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
          {children}
          {calque}
        </div>
        {bandeau}
      </main>
      {barre}
    </div>
  )
}
