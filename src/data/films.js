/**
 * The promo videos, and the short code each one carries in its link
 * (https://tamaspeak.com/?f=CODE).
 *
 * Single source of truth, shared by the app, the counting route (api/sync.js?r=film) and the
 * back office (api/admin.js?r=films). A code that is not listed here is never counted.
 * Never reuse or rename a published code: the link is already out there.
 */
export const FILMS = [
  { code: '1a', nom: '1A · Quiz grand-mère', type: 'film' },
  { code: '1b', nom: '1B · Quiz défi', type: 'film' },
  { code: '1c', nom: '1C · Quiz mascotte', type: 'film' },
  { code: '2', nom: '2 · Akermus veut un câlin', type: 'film' },
  { code: '3', nom: '3 · Au tour de…', type: 'film' },
  { code: '4', nom: '4 · Humour, la grand-mère et les galettes', type: 'film' },
  { code: '5', nom: '5 · Dialogue avec la grand-mère', type: 'film' },
  { code: 'vue', nom: 'Vue d’ensemble', type: 'film' },
  { code: 'tifinagh', nom: 'Tifinagh', type: 'film' },
  { code: 'dico', nom: 'Dictionnaire', type: 'film' },
  { code: 'jeux', nom: 'Jeux', type: 'film' },
  { code: 'contes', nom: 'Histoires pour enfants', type: 'film' },
  { code: 'histoire', nom: 'Histoire des Amazighs', type: 'film' },
  { code: 'logo', nom: 'Logo seul', type: 'film' },
  // Links in a caption are not clickable on Instagram or TikTok: people go through the profile.
  { code: 'insta', nom: 'Lien du profil Instagram', type: 'profil' },
  { code: 'tiktok', nom: 'Lien du profil TikTok', type: 'profil' },
]

export const CODES_FILMS = new Set(FILMS.map((f) => f.code))

export const lienFilm = (code) => `https://tamaspeak.com/?f=${code}`
