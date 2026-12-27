/**
 * The legal pages (French law, so in French only).
 *
 * EDITEUR is the publisher and seller. Until Tama Speak has its own company, it is NAPE INFINITY,
 * whose Stripe account takes the payments (Selim, 27 Dec 2026). As long as
 * a required field is null, these pages exist on previews, with the gaps shown, and are LEFT OUT of
 * the production build, links included. Never fill a gap with a guess.
 *
 * What the privacy page says was read in the code (db/schema.sql, api/): change both together.
 * To be reviewed by a lawyer before it goes online.
 */
import { Texte } from './articles-courts.jsx'
import { ESSAI_JOURS } from '../src/data/tarifs.js'

export const EDITEUR = {
  nom: 'NAPE INFINITY',
  // Name, address, SIREN, president: the State's register (recherche-entreprises.api.gouv.fr), read
  // on 27 Dec 2026. Form, capital and VAT number: the company's own site, nape-entourage.com.
  forme: 'SASU au capital de 1 000 €',
  adresse: '231 rue Saint-Honoré, 75001 Paris',
  immatriculation: '850 683 053 (RCS Paris), TVA intracommunautaire FR26850683053',
  directeur: 'Selim Saadi, président', // directeur de la publication: the legal representative
  email: null,
  telephone: null,
  mediateur: null, // consumer mediator: name and address (required to sell to consumers)
}
export const complet = Object.values(EDITEUR).every(Boolean)
export const visible = complet || process.env.VERCEL_ENV !== 'production'

const c = (cle, libelle) => EDITEUR[cle] || `[à compléter : ${libelle}]`
const contact = c('email', 'e-mail de contact')
const page = (slug, title, desc, lignes) => ({ slug, title, desc, Body: () => <Texte lignes={lignes} /> })

export const LEGAL = [
  page('mentions-legales', 'Mentions légales', 'Éditeur, hébergeur et contact du site et de l’application Tama Speak.', [
    '## Éditeur',
    `Le site et l’application Tama Speak sont édités par ${c('nom', 'nom')}, ${c('forme', 'forme juridique et capital')}, ${c('adresse', 'adresse du siège')}, immatriculée sous le numéro ${c('immatriculation', 'RCS / SIREN et TVA')}.`,
    `Directeur de la publication : ${c('directeur', 'nom')}.`,
    `Contact : ${contact}, ${c('telephone', 'téléphone')}.`,
    '## Hébergement',
    'Le site et l’application sont hébergés par Vercel Inc., États-Unis (vercel.com). La base de données est hébergée par Neon, dans un centre situé à Francfort, en Allemagne.',
    '## Contenus',
    'Les textes, dessins, personnages, enregistrements et cours de Tama Speak sont protégés. Tu peux citer un article en indiquant sa source et en mettant un lien. Pour tout autre usage, écris-nous.',
    'Les contenus linguistiques sont en cours de relecture par des locuteurs natifs. Si tu vois une erreur, signale-la : elle sera corrigée.',
  ]),
  page('confidentialite', 'Politique de confidentialité', 'Quelles données Tama Speak enregistre, pourquoi, pendant combien de temps, et comment les effacer.', [
    '## En bref',
    '- Pas de publicité, pas de revente de données, pas de cookie de suivi.',
    '- Tu peux commencer sans compte : tout reste alors sur ton appareil.',
    '- Tu peux supprimer ton compte et tes données depuis l’app, à tout moment.',
    '## Responsable du traitement',
    `${c('nom', 'nom de l’éditeur')}, ${c('adresse', 'adresse')}. Pour toute question ou demande : ${contact}.`,
    '## Ce que nous enregistrons, et pourquoi',
    '| Données | Pourquoi | Base légale',
    '| Compte : nom, e-mail, photo du compte Google si tu l’utilises | Te connecter et retrouver ta progression | Exécution du service',
    '| Connexion : adresse IP, type de navigateur, date | Garder ta session ouverte et la protéger | Intérêt légitime (sécurité)',
    '| Apprentissage : langue, niveau, leçons, points, objectif, raison d’apprendre, mots que tu ajoutes | Faire fonctionner les leçons et les synchroniser | Exécution du service',
    '| Activité : ouverture de l’app, leçons et jeux terminés, avec la date | Classement du cercle et amélioration de l’app | Intérêt légitime',
    '| Cercle : tes proches reliés, défis, enregistrements de voix que vous vous envoyez | Jouer et apprendre ensemble | Exécution du service',
    '| Avis : ton humeur et ton message | Améliorer l’app | Intérêt légitime',
    '| Abonnement : formule, statut, dates | Ouvrir l’accès et tenir la comptabilité | Contrat et obligation légale',
    '## Les paiements',
    'Le paiement se fait sur une page sécurisée de Stripe. Nous ne voyons jamais ton numéro de carte et nous ne le conservons pas.',
    '## Les voix',
    'Un enregistrement fait pour un proche n’est partagé qu’entre vous deux. Une voix que tu enregistres pour ton propre cours reste sur ton appareil. Les voix des leçons sont celles de locuteurs qui ont enregistré pour Tama Speak ; certaines sont transformées par IA avec ElevenLabs, et l’app le signale.',
    '## Les e-mails',
    'Les rappels et le résumé de la semaine ne partent que si tu les as demandés. Le classement du cercle est envoyé à ses membres. Chaque e-mail de ce type contient un lien pour l’arrêter.',
    '## Cookies et stockage sur l’appareil',
    'Nous utilisons un cookie de connexion, indispensable au compte, et le stockage de ton navigateur pour garder ta progression, les sons et les leçons hors connexion. Aucun ne sert à te suivre ailleurs.',
    '## Qui d’autre traite ces données',
    '- Vercel (États-Unis) : hébergement.',
    '- Neon (Allemagne) : base de données.',
    '- Resend (États-Unis) : envoi des e-mails.',
    '- Stripe : paiements et factures.',
    '- Google : seulement si tu choisis de te connecter avec Google.',
    'Les transferts hors de l’Union européenne s’appuient sur les garanties prévues par le RGPD, comme les clauses contractuelles types.',
    '## Combien de temps',
    'Ta session dure 60 jours et se prolonge quand tu utilises l’app. Les autres données sont gardées tant que ton compte existe. À sa suppression, elles sont effacées ; un avis déjà envoyé est conservé sans lien avec toi, et les factures sont gardées pendant la durée imposée par la loi.',
    '## Les enfants',
    'En France, un enfant de moins de 15 ans ne peut pas créer de compte seul : un parent doit le faire avec lui ou donner son accord.',
    '## Tes droits',
    `Tu peux demander à consulter, corriger, effacer ou récupérer tes données, limiter leur usage ou t’y opposer. Écris à ${contact}. Tu peux aussi saisir la CNIL, sur cnil.fr.`,
  ]),
  page('conditions', 'Conditions d’utilisation et de vente', 'Règles d’utilisation de Tama Speak, abonnement, essai gratuit, résiliation et droit de rétractation.', [
    '## 1. Objet',
    `Ces conditions règlent l’utilisation de Tama Speak et la vente de l’abonnement, proposés par ${c('nom', 'nom de l’éditeur')} (voir les mentions légales).`,
    '## 2. Le service',
    'Tama Speak est une application web pour apprendre des langues amazighes. Elle s’ouvre dans un navigateur et peut être installée sur l’appareil. Son interface est en français.',
    'Les contenus sont relus et corrigés progressivement. Tama Speak aide à apprendre, sans garantir un niveau de langue.',
    '## 3. Le compte',
    'La première leçon se fait sans compte. Ensuite, un compte gratuit est demandé. Donne une adresse e-mail à toi et garde ton accès pour toi. Le compte d’un enfant de moins de 15 ans est créé avec l’accord d’un parent.',
    '## 4. Ce qui est gratuit et ce qui est payant',
    'La première unité de chaque cours reste gratuite, ainsi que les fonctions présentées comme gratuites sur le site. L’abonnement ouvre la suite.',
    '## 5. Prix',
    'Les prix sont en euros, toutes taxes comprises. Ils dépendent du pays depuis lequel tu te connectes au moment de t’abonner. Le prix exact est affiché avant le paiement et reste le même tant que ton abonnement continue, sauf changement annoncé à l’avance.',
    '## 6. Essai, durée et renouvellement',
    `L’abonnement commence par un essai gratuit de ${ESSAI_JOURS} jours. Sans annulation avant la fin de l’essai, le premier mois est débité. L’abonnement se renouvelle ensuite chaque mois.`,
    '## 7. Résiliation',
    'Tu peux résilier à tout moment depuis l’app, dans « Moi » puis l’écran d’abonnement. L’accès reste ouvert jusqu’à la fin de la période déjà payée. Supprimer ton compte arrête aussi l’abonnement.',
    '## 8. Droit de rétractation',
    `Tu as 14 jours après la souscription pour changer d’avis, sans donner de raison. Écris à ${contact} avec ton nom, l’e-mail de ton compte et la date de souscription. Tu es remboursé dans les 14 jours, par le même moyen de paiement.`,
    '## 9. Règles entre membres',
    'Respecte les personnes de ton cercle. N’envoie aucun contenu insultant, illégal ou qui porte atteinte à autrui. Un compte qui enfreint ces règles peut être suspendu.',
    '## 10. Responsabilité',
    'Nous faisons de notre mieux pour que le service fonctionne sans interruption, sans pouvoir le garantir. Rien ici ne limite les droits que la loi donne aux consommateurs, dont la garantie légale de conformité des services numériques.',
    '## 11. Litiges',
    `En cas de problème, écris-nous d’abord : ${contact}. Si nous ne trouvons pas de solution, tu peux saisir gratuitement le médiateur de la consommation : ${c('mediateur', 'nom et adresse du médiateur')}. Le droit français s’applique, sans te priver des protections de ton pays de résidence.`,
  ]),
]
