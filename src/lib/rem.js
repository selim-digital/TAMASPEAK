/**
 * A size drawn in px at the reference scale (16px root), expressed in rem.
 *
 * Drawings (mascots, jewels, icons) take their size as a number. Given in rem, they grow with the
 * text: on a tablet, where the root size is larger, the mascot grows with its speech bubble
 * instead of staying phone-sized next to it.
 */
export const rem = (px) => `${px / 16}rem`
