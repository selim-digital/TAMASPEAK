/**
 * The blog's topics. An article is named here by its French slug; the build stops if one has none,
 * so that no article is ever out of reach of the filters. `?tag=<id>` is a public address: do not
 * rename an id.
 */
export const TAGS = {
  debuter: { fr: 'Débuter', en: 'Beginners' },
  vocabulaire: { fr: 'Vocabulaire', en: 'Vocabulary' },
  kabyle: { fr: 'Kabyle', en: 'Kabyle' },
  tachelhit: { fr: 'Tachelhit', en: 'Tashelhit' },
  tarifit: { fr: 'Tarifit', en: 'Tarifit' },
  tamazight: { fr: 'Tamazight', en: 'Tamazight' },
  tifinagh: { fr: 'Tifinagh', en: 'Tifinagh' },
  langue: { fr: 'Langue et grammaire', en: 'Language and grammar' },
  famille: { fr: 'Famille et enfants', en: 'Family and children' },
  histoire: { fr: 'Histoire', en: 'History' },
  culture: { fr: 'Culture', en: 'Culture' },
}

const PAR_ARTICLE = {
  'phrases-utiles-en-kabyle': 'debuter vocabulaire kabyle',
  'corps-humain-en-kabyle': 'vocabulaire kabyle',
  'a-table-en-kabyle': 'vocabulaire kabyle culture',
  'animaux-en-kabyle': 'vocabulaire kabyle famille',
  'nature-et-meteo-en-kabyle': 'vocabulaire kabyle',
  'dire-le-temps-en-kabyle': 'vocabulaire kabyle debuter',
  'grammaire-kabyle-debutant': 'langue kabyle debuter',
  'ou-parle-t-on-berbere': 'langue culture',
  'tiwizi-entraide-village-kabyle': 'culture kabyle famille',
  'tariq-ibn-ziyad-gibraltar': 'histoire culture',
  'mots-berberes-en-francais-et-anglais': 'langue culture',
  'origine-des-berberes': 'histoire culture',
  'origine-de-la-langue-berbere': 'langue histoire tifinagh',
  'yennayer-nouvel-an-amazigh': 'culture histoire',
  'dire-bonjour-merci-langues-berberes': 'debuter vocabulaire kabyle tachelhit tarifit tamazight',
  'compter-en-kabyle': 'vocabulaire kabyle tachelhit tamazight tarifit',
  'famille-en-kabyle': 'vocabulaire kabyle famille',
  'couleurs-en-kabyle': 'vocabulaire kabyle',
  'apprendre-le-tachelhit': 'debuter tachelhit vocabulaire',
  'apprendre-le-tarifit': 'debuter tarifit vocabulaire',
  'apprendre-le-tamazight-moyen-atlas': 'debuter tamazight vocabulaire',
  'mots-arabes-langues-berberes': 'langue vocabulaire culture',
  'transmettre-le-berbere-aux-enfants': 'famille debuter',
  'apprendre-le-kabyle-debutant': 'debuter kabyle vocabulaire',
  'langues-berberes-differences': 'langue kabyle tachelhit tarifit tamazight',
  'alphabet-tifinagh': 'tifinagh langue debuter',
}

export function tagsDe(article) {
  const t = PAR_ARTICLE[article.fr.slug]?.split(' ')
  if (!t || t.some((id) => !TAGS[id])) throw new Error(`site/tags.js : thèmes manquants ou inconnus pour « ${article.fr.slug} »`)
  return t
}
