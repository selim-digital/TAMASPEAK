/**
 * A size drawn in px at the reference scale (16px root), expressed in rem.
 *
 * Drawings (mascots, jewels, icons) take their size as a number. Given in rem, they grow with the
 * text: on a tablet, where the root size is larger, the mascot grows with its speech bubble
 * instead of staying phone-sized next to it.
 */
export const rem = (px) => `${px / 16}rem`

/**
 * The size of a drawing that illustrates (mascot, medallion, dish), as opposed to an icon. Like
 * `rem`, and on top of it the drawing shrinks on a short screen through `--dessin` (see "Short
 * screens" in index.css): it gives its room to the text and the buttons. Where a drawing must keep
 * its size, because something frames it, set `--dessin` to 1 on the frame (see Avatar.jsx).
 */
export const dessin = (px) => `calc(${px / 16}rem * var(--dessin, 1))`
