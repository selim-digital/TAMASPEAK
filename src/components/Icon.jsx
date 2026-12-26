import { rem } from '../lib/rem.js'
/**
 * Line icons of the interface — one drawing hand for every pictogram.
 *
 * They replace the system emoji that used to sit in labels and badges: an emoji is drawn by the
 * phone, not by the app, so the same screen looked different on every device and clashed with
 * the app's own icons. These follow the tab bar's style: 24px grid, 2px round stroke, no face.
 * Colour comes from `currentColor`, so an icon takes the colour of the text around it.
 *
 * Rewards keep their own language — the jewels (StatIcons, Tabzimt). An icon here says what a
 * thing IS; a jewel says it was EARNED.
 */
const PATHS = {
  back: <path d="M19 12H5.5M11 6l-6 6 6 6" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  arrow: <path d="M4.5 12h14M13 6l6 6-6 6" />,
  bell: <path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2.2h-15zM10 20.5a2 2 0 0 0 4 0" />,
  book: <path d="M5 5.5A2.5 2.5 0 0 1 7.5 3H19v15H7.5A2.5 2.5 0 0 0 5 20.5zM5 20.5A2.5 2.5 0 0 0 7.5 21H19" />,
  bulb: <path d="M9 17.5h6M10 20.5h4M8.2 14.2A6 6 0 1 1 15.8 14.2c-.6.6-.8 1.3-.8 2.3H9c0-1-.2-1.7-.8-2.3z" />,
  chat: <path d="M4.5 5.5h15v10.5h-8.2l-4.3 3.5V16H4.5z" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  chevron: <path d="M9 5.5l6.5 6.5L9 18.5" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8.6" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  cloudBolt: <path d="M7 15.5a4 4 0 0 1 .5-8 5.5 5.5 0 0 1 10.6 1.5A3.3 3.3 0 0 1 17.5 15.5M12.5 12.5l-2.5 4h3.5l-2 4" />,
  cloudRain: <path d="M7 14.5a4 4 0 0 1 .5-8 5.5 5.5 0 0 1 10.6 1.5A3.3 3.3 0 0 1 17.5 14.5H7zM8.5 17.5l-1 2.5M12.5 17.5l-1 2.5M16.5 17.5l-1 2.5" />,
  cloudSun: (
    <>
      <path d="M8 19.5a3.5 3.5 0 0 1 .4-7 4.8 4.8 0 0 1 9.2 1.3 2.9 2.9 0 0 1-.6 5.7z" />
      <path d="M12.5 4v1.5M6.3 6.3l1.1 1.1M4 12.5h1.5M18.7 6.3l-1.1 1.1M9.2 9.6a3.6 3.6 0 0 1 6.5-1.3" />
    </>
  ),
  compass: (
    <>
      <circle cx="12" cy="12" r="8.8" />
      <path d="M15.5 8.5l-2 5-5 2 2-5z" />
    </>
  ),
  dots: <path d="M12 5.5v.01M12 12v.01M12 18.5v.01" strokeWidth="3.4" />,
  download: <path d="M12 3.5v12M7 10.5l5 5 5-5M4.5 20h15" />,
  flame: <path d="M12 3.5c3.1 3.7 5.6 6.1 5.6 9.8A5.6 5.6 0 0 1 12 19.2a5.6 5.6 0 0 1-5.6-5.9c0-2.4 1.1-4.1 2.6-5.9.5 1.1 1.2 1.8 2 2.3-.3-2.1.1-4.1 1-6.2z" />,
  globe: (
    <>
      <circle cx="12" cy="12" r="8.6" />
      <path d="M3.4 12h17.2M12 3.4c2.6 2.4 3.8 5.2 3.8 8.6s-1.2 6.2-3.8 8.6c-2.6-2.4-3.8-5.2-3.8-8.6s1.2-6.2 3.8-8.6z" />
    </>
  ),
  gift: (
    <>
      <rect x="4" y="9.5" width="16" height="10.5" rx="1.8" />
      <path d="M3 6.5h18v3H3zM12 6.5V20M12 6.5C10.5 3 7 3.5 7.5 5.5 8 7 10.5 6.5 12 6.5zM12 6.5c1.5-3.5 5-3 4.5-1-.5 1.5-3 1-4.5 1z" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="11" width="14" height="9.5" rx="2.2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
  mail: (
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2.2" />
      <path d="M4.2 7.2l7.8 6 7.8-6" />
    </>
  ),
  mic: (
    <>
      <rect x="9.2" y="3.5" width="5.6" height="10.5" rx="2.8" />
      <path d="M6.2 11.2a5.8 5.8 0 0 0 11.6 0M12 17v3.5" />
    </>
  ),
  pencil: <path d="M5 19l1-4.2L16.4 4.4l3.2 3.2L9.2 18zM14.4 6.4l3.2 3.2" />,
  plusSquare: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="3.6" />
      <path d="M12 8.5v7M8.5 12h7" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.2" />
      <path d="M15.2 15.2l4.6 4.6" />
    </>
  ),
  share: (
    <>
      <circle cx="6.5" cy="12" r="2.4" />
      <circle cx="17" cy="6" r="2.4" />
      <circle cx="17" cy="18" r="2.4" />
      <path d="M8.6 10.8l6.3-3.6M8.6 13.2l6.3 3.6" />
    </>
  ),
  // Apple's own "share" sign: iPhone owners look for this drawing, not for the three dots above.
  shareUp: <path d="M12 14.5v-11M8 7l4-4 4 4M8.5 10H6.5A1.5 1.5 0 0 0 5 11.5v7A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-7a1.5 1.5 0 0 0-1.5-1.5h-2" />,
  sound: <path d="M4 9.5v5h3.5l4.5 4v-13l-4.5 4zM15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a7.8 7.8 0 0 1 0 11" />,
  soundOff: <path d="M4 9.5v5h3.5l4.5 4v-13l-4.5 4zM16 9.5l5 5M21 9.5l-5 5" />,
  refresh: <path d="M4.5 11a7.6 7.6 0 0 1 13.2-4.3L20 9M20 4.5V9h-4.5M19.5 13a7.6 7.6 0 0 1-13.2 4.3L4 15M4 19.5V15h4.5" />,
  sprout: <path d="M12 20.5v-8M12 12.5c0-3.6-2.6-6-6.8-6 0 3.6 2.6 6 6.8 6zM12 15c0-3 2.3-5 5.8-5 0 3-2.3 5-5.8 5z" />,
  star: <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.2 5.2l2.1 2.1M16.7 16.7l2.1 2.1M18.8 5.2l-2.1 2.1M7.3 16.7l-2.1 2.1" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r=".8" />
    </>
  ),
  trophy: <path d="M8 4.5h8v4.2a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 3.6M16 6h3a3 3 0 0 1-3 3.6M12 12.7V17M8.5 20h7M10 17h4v3h-4z" />,
  user: (
    <>
      <circle cx="12" cy="8.5" r="3.6" />
      <path d="M5 19.5c.9-3.3 3.6-5.3 7-5.3s6.1 2 7 5.3" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="9" r="3.2" />
      <path d="M3.2 19c.8-3 3-4.8 5.8-4.8s5 1.8 5.8 4.8M15.5 6.2a3.2 3.2 0 0 1 0 5.8M17.5 14.6c1.7.7 2.9 2.2 3.4 4.4" />
    </>
  ),
  vibration: (
    <>
      <rect x="8" y="4" width="8" height="16" rx="2.2" />
      <path d="M4.5 9v6M2 10.5v3M19.5 9v6M22 10.5v3" />
    </>
  ),
  wrench: <path d="M14.5 6.5a4 4 0 0 0-5.3 5.3L4 17l3 3 5.2-5.2a4 4 0 0 0 5.3-5.3L15 12l-3-3z" />,
}

export function Icon({ name, size = 20, stroke = 2, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      style={{ width: rem(size), height: rem(size) }}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`inline-block flex-none ${className}`}
    >
      {PATHS[name]}
    </svg>
  )
}
