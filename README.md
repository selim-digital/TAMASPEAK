# Tama Speak — ⵣ apprends les langues amazighes

Application web (PWA) d'apprentissage des langues amazighes, dans l'esprit de
Duolingo : un chemin de leçons, des exercices courts, une mascotte qui
encourage, et un design tiré des **bijoux d'argent émaillé d'Ath Yenni**.

Cinq cours indépendants — on peut en suivre plusieurs en parallèle, chacun
gardant sa propre progression :

| Cours | Autonyme | Région | Contenu |
| --- | --- | --- | --- |
| Kabyle | Taqbaylit | Kabylie · Algérie | 15 unités, 53 leçons |
| Tachelhit | Tacelḥit | Souss & Anti-Atlas · Maroc | 4 unités, 17 leçons |
| Tarifit | Tarifit | Rif · Maroc | 4 unités, 17 leçons |
| Tamazight (Atlas) | Tamaziɣt | Maroc central · Moyen Atlas | 4 unités, 17 leçons |
| Amazighe standard | Tamaziɣt tanawayt | Norme officielle · tifinagh | 4 unités, 19 leçons |

Les deux dernières unités de **chaque** cours sont **« Au travail »** et
**« Au sport »** : ce sont les domaines où l'amazigh moderne emprunte le plus,
et où le contraste entre le mot d'usage et le mot du fonds amazigh
(lxedmet / tawuri, ryaḍa / addal, lkuṛa / takurt) s'enseigne le mieux.

> **Le contenu linguistique est PROVISOIRE** et doit être validé par des
> locuteurs natifs avant diffusion large. Chaque cours cite ses sources en tête
> de son fichier (`src/data/courses/*.js`) et signale explicitement ce qui est
> néologisme militant, emprunt arabe d'usage courant ou forme contestée.

### Les histoires de Titiche et Tomatiche

Dix histoires **propriétaires**, à lire ou à raconter aux enfants : un frère et
une sœur, un village, et à chaque fois une leçon de vie (l'entraide, la vérité,
le pardon, le partage, l'hospitalité…). Elles vivent dans l'onglet
**« Histoires »** de l'écran Histoire.

- **Le texte est français, les mots sont amazighs.** Chaque histoire est écrite
  une seule fois dans `src/data/histoires.js` ; les mots amazighs y sont des
  jetons (`{soleil}`) remplacés par le mot du cours en cours. Quand le cours n'a
  pas ce mot, le jeton retombe sur le français : une histoire en tarifit porte
  moins de mots qu'en kabyle, mais **aucun mot inventé**.
- **Une histoire se gagne** en terminant une unité ; les histoires verrouillées
  restent visibles avec ce qu'il faut terminer. La fin de leçon annonce ce qu'il
  reste (« Plus que 2 leçons pour débloquer une histoire… »), l'écran d'unité
  terminée ouvre l'histoire débloquée.
- **Le début des deux premières est gratuit**, la suite et les huit autres
  demandent l'abonnement (`suiteHistoiresOuverte` dans `src/lib/abonnement.js`,
  même règle que les unités : un serveur muet n'interdit rien).
- **Rien de surnaturel**, et Dieu y est nommé « Rebbi » (kabyle) ou « Dieu ». La
  formule « si Dieu le veut » vit dans le récit, sous trois formes qui alternent.
- **Les personnages** (`src/components/mascots/TiticheTomatiche.jsx`) suivent la
  règle de la famille : silhouettes sans visage, jamais d'yeux.

```bash
npm run check:histoires   # chaque mot d'une histoire existe dans le cours
```

Le contrôle échoue si une histoire fait lire un mot que les leçons n'enseignent
pas. Les seules exceptions sont listées dans `HORS_LEXIQUE` (`Rebbi`,
`ma yebɣa Rebbi`, `ma yebɣa Yillu`, `Jeddi`) : elles sont **à faire valider par
un locuteur natif**, comme le reste du contenu.

### Le lexique, et les emprunts à l'arabe

```bash
npm run gen:lexique   # → lexique.csv + lexique.md (les 5 cours, 268 entrées)
npm run gen:audio     # → public/audio/manifest.json + content-review.csv (kabyle)
```

`lexique.md` est la **fiche de validation complète** : tout ce que l'app fait
dire, langue par langue, avec le nom du fichier audio attendu. Elle est
dérivée du contenu réel des cours — jamais tenue à la main, sinon elle
divergerait dès la leçon suivante.

Les expressions empruntées sont recensées dans `src/data/emprunts.js` — 58 à
l'arabe, une à l'espagnol (`simana`, la semaine, entrée au Rif par Melilla).
Quand l'élève **valide la bonne réponse** sur l'une d'elles, une modale lui
donne le mot amazigh plus classique quand il en existe un (azul, tanemmirt,
tawuri, addal…) — et dit, toujours, que **les deux sont justes** : l'arabe est
présent depuis des siècles dans les régions et la culture amazighes. Trois
garde-fous tiennent ce fichier honnête :

- pas de « mot classique » inventé pour combler une case (`ssuq` n'a pas de
  remplaçant vivant, et le dire vaut mieux que fabriquer) ;
- les formules qui nomment Dieu (`Lla yɛawn`, `Qqim g lman`…) sont **hors du
  registre** — ce sont des bénédictions, pas des choix de vocabulaire ;
- ce dont l'origine est discutée attend dans `A_TRANCHER`, affiché nulle part.

La modale s'affiche **une fois par mot et par langue** (`src/lib/emprunts.js`) :
sinon, au troisième passage, on ferme sans lire.

## Le dictionnaire

La vue en travers des cinq cours — celle qu'aucune leçon ne peut donner.
Chercher « eau » et voir `aman` identique du Rif au Souss ; chercher « maison »
et voir `axxam`, `tigmmi`, `taddart` se partager le territoire ; chercher
« travail » et voir l'emprunt et le mot du fonds côte à côte.

**Il ne tient aucune liste à lui.** `src/data/dictionnaire.js` dérive ses
entrées du contenu réel des leçons — le même module sert le moteur de
recherche de l'app *et* `npm run gen:lexique`. Une seconde liste tenue à la
main aurait divergé dès la leçon suivante, et un dictionnaire qui ment sur ce
que l'app enseigne ne vaut rien.

| Couche | Fichier | Sûreté |
| --- | --- | --- |
| Entrées (mot, sens, unité, leçons) | dérivées des exercices | ce sont des faits |
| Liens (synonymes, cousins entre langues) | calculés sur le noyau du sens français | mécanique, vérifiable |
| Étymologie (origine, racine, note) | `src/data/etymologies.js`, **écrit à la main** | **à valider** |

Le tifinagh est indexé sous sa forme latine (`src/lib/translit.js`) : taper
« azul » trouve ⴰⵣⵓⵍ, taper « adar » trouve `aḍar`. La conversion inverse
n'existe pas volontairement — le schwa ne s'écrit pas en norme IRCAM, et une
translittération mécanique fabriquerait des mots faux.

Quand les sources se contredisent, l'entrée porte `discute: true` et l'écran
l'affiche. Quand l'étymologie n'est pas encore écrite, la fiche ne se tait
pas non plus : elle affiche « **l'origine de ce mot n'est pas encore écrite,
elle sera ajoutée après validation** » et porte la pastille « origine à
préciser ». Un bloc absent laisserait croire que la question ne se pose pas ;
c'est la case qui est vide, pas le mot.

`npm run gen:lexique` produit la section **« Étymologies — la couche écrite à
la main »** de `lexique.md` : chaque note avec les formes qu'elle couvre, sa
racine, les cours concernés, une colonne « discuté » et une case à cocher.
C'est la liste à valider — et elle groupe par NOTE, pas par mot : « aman » est
le même mot du Rif au Souss, il se valide une fois.

### Ce qui est payant, et ce qui ne l'est pas

**La recherche n'est jamais verrouillée.** Sans abonnement on voit toujours le
mot, sa langue et son sens : cacher jusqu'à l'existence des mots ferait un
dictionnaire inutilisable, donc invendable. C'est la **fiche** — origine,
racine, synonymes, correspondances dans les quatre autres langues — qui
demande l'abonnement.

Et la règle des unités libres s'applique telle quelle (`entreeDicoOuverte`
délègue à `uniteOuverte`) : **les mots de la première unité de chaque cours
ont leur fiche ouverte pour toujours**. Ce qui était gratuit le reste. Comme
partout, on ne verrouille que sur un **refus explicite du serveur** —
hors-ligne, panne ou boutique fermée laissent tout ouvert.

## Démarrer

```bash
npm install
npm run dev
```

## Construire

```bash
npm run build                # PWA installable → dist/
SINGLEFILE=1 npm run build   # un seul fichier HTML autonome (démo hors-ligne)
```

Le mode `SINGLEFILE` inline tout (JS, CSS, police) dans un `dist/index.html`
qu'on peut envoyer par mail et ouvrir d'un double-clic ; il ne contient pas de
service worker.

## Le site public et le blog

`tamaspeak.com/` est le site qui présente l'app ; l'app elle-même est sur `/app`.

| Adresse | Contenu |
| --- | --- |
| `/`, `/en` | le site, en 13 écrans qui défilent (français, anglais) |
| `/blog`, `/en/blog` | le blog |
| `/#installer` | le panneau « Télécharger l'app » ouvert (adresse du QR code) |
| `/app` | l'app |

Tout vit dans `site/` : les textes dans `content.js`, les articles dans `articles.jsx`, la page dans
`Page.jsx`. Les pages sont écrites en HTML complet au moment du build (`site/plugin.mjs`), pour que
les moteurs de recherche les lisent sans script. Les prix et le nombre de leçons viennent des
données de l'app : ils ne se recopient pas.

- **Publier un article** : ajouter un objet en haut de `site/articles.jsx`, en français et en
  anglais (ou de `site/articles-courts.jsx`, à la notation plus simple). Lui donner ses thèmes dans
  `site/tags.js` (le build s'arrête s'il en manque). Le plan du site (`sitemap.xml`) et la recherche
  du blog suivent tout seuls.
- **Vérifier** : `npm run build && npm run check:site` (titres, liens, traductions, données
  structurées).
- **Pages légales** : `site/legal.jsx`. Tant que l'identité de l'éditeur y est incomplète, elles
  n'existent que sur les aperçus Vercel, jamais en production.
- **Prix affiché** : celui de la région du visiteur, donné par `api/billing.js`. Sans clé Stripe, le
  site annonce que tout est ouvert et gratuit.
- **Anciennes adresses** : `/` renvoie vers `/app` les apps déjà installées, les liens d'invitation
  et de défi, les retours de paiement et les élèves qui ont commencé (`site/route.js`). Pour voir le
  site quand on est soi-même élève : `/?site`.
- **Film** : `public/site/grand-mere.mp4` (720 × 1280, allégé) et son image d'attente `grand-mere.jpg`.
- **Captures de l'app** : `public/site/app-*.webp` (540 × 1169), à refaire quand un écran change.
- **Images de partage** : `public/site/og-fr.jpg` et `og-en.jpg`, 1200 × 630, sous 300 Ko
  (au-delà, WhatsApp peut ne pas les afficher). Leur texte est dans `og`, `site/content.js`.
- **Favicon** : `public/favicon.svg`, `favicon.ico` et `icons/favicon-96.png`.

## Déploiement

Le projet se déploie tel quel sur **Vercel** — le preset Vite est détecté
automatiquement (build `npm run build`, sortie `dist`). Ne pas renseigner de
« Root Directory » : la racine du dépôt est le projet.

`vercel.json` fixe les en-têtes de cache (le format n'admet aucun commentaire,
d'où cette explication ici) :

| Chemin | Politique | Pourquoi |
| --- | --- | --- |
| `sw.js`, `registerSW.js`, `manifest.webmanifest` | jamais mis en cache | sinon une nouvelle version n'atteint pas les téléphones déjà installés — le piège classique des PWA |
| `/assets/*` | un an, immuable | les noms portent une empreinte, ils changent à chaque build |
| `/audio/*` | un jour, puis revalidation | les enregistrements bougent rarement |
| `/icons/*` | une semaine | idem |

### Comment une nouvelle version atteint les élèves

L'app est une PWA : personne n'a rien à réinstaller. Le service worker
télécharge la nouvelle version en arrière-plan ; un bandeau « Nouvelle
version prête — Actualiser » le signale alors (`src/lib/miseAJour.js`,
`src/components/BandeauMiseAJour.jsx`).

- L'app cherche une nouvelle version à l'ouverture, puis à chaque retour au
  premier plan (au plus une fois toutes les dix minutes).
- Rien ne se recharge tout seul. Qui ignore le bandeau, ou touche ×, reçoit la
  nouvelle version après avoir complètement fermé l'app, puis rouvert. La mettre
  en arrière-plan ne suffit pas, recharger la page non plus : la nouvelle version
  attend que l'ancienne ne serve plus.
- Sur un très petit téléphone, l'accueil ne le montre pas (il rognerait
  « Commencer ») : il attend l'écran suivant.
- Le bandeau n'apparaît que sur les écrans où actualiser ne fait rien perdre :
  ni leçon, ni jeu, ni duel, ni enregistrement, ni saisie. La liste est dans le
  composant ; un nouvel écran n'y figure pas tant qu'on ne l'y ajoute pas.
- Un déploiement qui ne touche que `api/` ou `admin.html` ne l'affiche pas :
  l'app des élèves n'a pas changé. L'ancienne version pouvant encore tourner,
  l'API doit rester compatible avec elle.

Une fois en ligne, les **liens de défi entre amis** deviennent réellement
utilisables (ils ne fonctionnent pas depuis un fichier local).

## Abonnements

Deux zones tarifaires, deux formules — décision produit inscrite dans
`src/data/tarifs.js` (source de vérité **unique**, lue par l'app *et* par le
serveur) :

| Zone | Une personne | Famille (4 personnes) |
| --- | --- | --- |
| Europe & Amériques | 4,99 €/mois | 14,99 €/mois |
| Afrique & Asie | 1,99 €/mois | 5,99 €/mois |

Le prix plus bas au Sud n'est pas une promotion : une app qui enseigne les
langues amazighes et resterait hors de portée en Afrique du Nord aurait manqué
son sujet.

**La première unité de chaque cours est gratuite pour toujours**, sans compte
ni carte, et les jeux, le tifinagh, l'histoire, le cercle et les défis restent
libres — ce sont eux qui font venir la famille. L'abonnement ouvre la suite des
cours, après **7 jours d'essai gratuit**.

### Ce qui décide du prix

La zone est choisie **par le serveur**, d'après l'en-tête géographique de
Vercel (`x-vercel-ip-country`), jamais d'après le navigateur — sinon chacun
choisirait son tarif depuis la console. Elle est ensuite **gravée** sur
l'abonnement : un abonné en voyage garde son tarif.

La règle, en deux temps, dans `src/data/tarifs.js` :

1. Afrique + Asie → zone sud ; tout le reste (Europe, Amériques, Océanie,
   pays inconnu) → zone nord.
2. **Sauf les pays à revenu élevé** (catégorie « high income » de la Banque
   mondiale), qui repassent au tarif du nord : Japon, Corée du Sud,
   Singapour, Hong Kong, Macao, Taïwan, Brunei, Golfe, Israël, Chypre,
   Seychelles, La Réunion et Mayotte. Le tarif bas est fait pour le pouvoir
   d'achat, pas pour le continent — et il est financé par les abonnés du
   nord. Les pays à revenu intermédiaire (Turquie, Chine, Malaisie,
   Kazakhstan, Maurice…) restent volontairement au tarif du sud.

### Moyens de paiement

Tout passe par **Stripe Checkout**, en page hébergée : carte, **Apple Pay**,
**Google Pay**, Link, et les moyens locaux (SEPA, iDEAL, Bancontact…). Le code
ne fixe volontairement **aucune** liste de moyens de paiement : ils se cochent
dans le tableau de bord Stripe, et le nouveau apparaît sans redéploiement.

Aucune donnée bancaire ne transite ni ne dort dans l'app ou dans Neon — nous
ne voyons jamais un numéro de carte, donc nous ne pouvons pas le perdre. La
résiliation, le changement de carte et les factures passent par le **portail
client Stripe**, en un clic.

> Apple Pay et Google Pay n'apparaissent qu'une fois le domaine **vérifié**
> chez Stripe (Settings → Payments → Payment method domains).

### Mise en service

1. Créer les **quatre Prices** chez Stripe (EUR, mensuel, **taxe incluse** —
   « prix TTC », pour que le montant affiché soit exactement celui débité) et
   renseigner `STRIPE_PRICE_*` (voir `.env.example`).
2. Déclarer le webhook sur `https://tamaspeak.com/api/billing?r=webhook`, avec
   les événements `checkout.session.completed`,
   `customer.subscription.created|updated|deleted`, `invoice.paid`,
   `invoice.payment_failed` — puis copier le secret dans
   `STRIPE_WEBHOOK_SECRET`.
3. Renseigner `STRIPE_SECRET_KEY`. Les tables (`abonnements`,
   `famille_membres`, `stripe_events`) s'appliquent toutes seules au premier
   appel (`assurerSchema()`).

**Sans ces variables, l'app ne verrouille rien** : tous les cours restent
ouverts. Une boutique fermée ne peut pas exiger de ticket — même règle que
`DATABASE_URL`.

### À faire plus tard : séparer le compte Stripe

Les abonnements Tama Speak arrivent aujourd'hui sur le **compte Stripe déjà
utilisé par FIQUP** : mêmes virements, même comptabilité, catalogue de produits
partagé. C'est un choix de commodité pour le lancement, assumé et **temporaire**.

Conséquence visible dès aujourd'hui, et acceptée en connaissance de cause : la
page de paiement affiche **le nom public du compte** (« NAPE INFINITY »), pas
« Tama Speak » — il en va de même du logo et du libellé sur les relevés
bancaires. Le renommer arrangerait Tama Speak et dérangerait FIQUP : c'est le
même réglage pour les deux. Seul un compte séparé résout vraiment la chose.

Le jour où les deux activités doivent être distinguées (deux structures, deux
bilans, ou simplement pour y voir clair), il faudra créer un compte Stripe
dédié à Tama Speak et migrer : nouveaux produits et tarifs, nouvelle clé,
nouveau webhook, et **surtout** les abonnements en cours — Stripe sait migrer
des abonnements entre comptes, mais cela se demande à son support et prend du
temps.

Plus il y a d'abonnés, plus la migration coûte cher. Autrement dit : c'est la
tâche dont le prix augmente chaque jour où on ne la fait pas.

La clé de Tama Speak est nommée `Tama Speak` chez Stripe, distincte de celle de
FIQUP — révoquer l'une ne touche pas l'autre.

### Le verrou, sans se raconter d'histoires

Le contenu des cours est dans le bundle de la PWA : c'est ce qui la rend
utilisable hors-ligne, et c'est aussi ce qui empêche un verrou étanche. La
porte tient devant l'usage normal, pas devant les outils de développement.
La déplacer côté serveur coûterait le hors-ligne, c'est-à-dire l'app
elle-même : le compromis est assumé. Corollaire assumé lui aussi — on ne
verrouille **que sur un refus explicite du serveur** : hors-ligne, panne ou
serveur muet laissent tout ouvert (même règle anti-boucle que la session).

### Le pack famille

Quatre personnes : le titulaire et trois proches. Même mécanique que le cercle
— une invitation est un **code à partager** (WhatsApp), et la place n'est prise
que lorsque quelqu'un de connecté ouvre le lien `…/app?famille=CODE`. Chacun garde
son compte et sa progression ; seul l'accès est partagé. Le titulaire peut
retirer quelqu'un, un membre peut partir de lui-même, et une résiliation libère
les places.

## À qui appartient la progression posée sur un appareil

La synchronisation est une **fusion max/union** : rien ne s'y perd jamais.
C'est sa raison d'être — et c'était aussi ce qui la rendait aveugle. Elle
unissait deux progressions sans se demander si elles étaient de la même
personne. Sur un téléphone où quelqu'un se déconnecte et où quelqu'un d'autre
se connecte, elle versait donc la progression du partant dans le compte de
l'arrivant, **puis la réécrivait sur le serveur** : leçons, gemmes, série et
lexique changeaient de propriétaire, définitivement.

Le store local porte désormais une **étiquette de propriété** — l'identifiant
du compte avec lequel il a été réconcilié pour la dernière fois
(`storeOwner()`, `src/lib/progress.js`). Trois cas, et trois seulement :

| État de l'étiquette | Ce qui se passe à la connexion |
| --- | --- |
| **absente** | personne ne s'est jamais connecté ici — c'est le cas « j'ai joué sans compte puis j'en ai créé un », **on fusionne** |
| **même compte** | un autre appareil, une autre session — **on fusionne** |
| **autre compte** | **on ne fusionne pas** : l'arrivant reçoit sa progression telle que le serveur la connaît, et rien n'est réécrit |

Deux garde-fous, pour que le remède ne soit pas pire que le mal :

- **L'étiquette ne se pose qu'après une réconciliation réussie.** La poser sur
  un échec réseau reviendrait à attribuer à l'arrivant ce qu'il n'a pas encore
  vu, et à effacer la trace du vrai propriétaire. Serveur muet ⇒ rien ne bouge.
- **Se déconnecter ne vide pas l'appareil.** L'écran du compte le promet en
  toutes lettres, et un joueur sans compte doit garder sa progression. C'est
  l'arrivée de *quelqu'un d'autre* qui écarte les données, jamais le départ —
  et elles ne sont pas perdues pour autant, elles restent sur l'instantané
  serveur de leur propriétaire, qui les retrouve en se reconnectant.

Le verdict d'abonnement en cache est oublié en même temps : sur un téléphone
partagé, le suivant n'hérite pas des unités ouvertes du précédent.

> **Un compte déjà pollué ne se répare pas tout seul.** La fusion ayant déjà
> eu lieu, on ne peut plus distinguer dans l'instantané ce qui venait de qui.
> La remise à zéro (écran du compte) écrit un store vierge **sans fusion**
> (`pushStore`) — c'est la sortie, et la seule.

### Supprimer son compte : un code, jamais un lien

Better Auth confirme la suppression par un lien, et son point d'arrivée
**exige une session dans le navigateur qui l'ouvre** — sans elle, il répond
`Failed to get user info`. Or un lien reçu par email n'atterrit presque jamais
dans le bon contexte : les applications de messagerie ouvrent les liens dans
**leur propre navigateur intégré**, et sur iOS une PWA installée a un stockage
séparé de Safari. La confirmation échouait donc précisément pour les gens qui
utilisent l'app comme elle est faite pour l'être.

C'est exactement le piège déjà contourné pour la **connexion**, et la même
règle s'applique : *le code se tape dans l'app, on n'en sort jamais*. L'email
ne transporte plus qu'un **code à six chiffres** ; le jeton de Better Auth,
lui, ne quitte jamais le serveur (table `suppression_codes`, une heure de
validité, un seul code vivant par personne, consommé à la lecture). L'app
poste le code sur `POST /api/auth/suppression` **avec sa propre session**, et
le serveur passe la main à Better Auth (`POST /delete-user` accepte le jeton) :
ses garde-fous, ses crochets Stripe et RGPD, sa purge de cookie jouent tels
quels.

Un code faux et un code expiré donnent volontairement la même réponse —
distinguer les deux renseignerait qui essaie au hasard. Et un code est lié à
**son** compte : reçu pour le sien, il ne vaut rien contre un autre.

### Quand le compte disparaît pendant que l'app est ouverte

Nos comptes n'ont pas de mot de passe : la suppression se confirme **par un
clic dans un email**, donc presque toujours dans un autre contexte — un autre
onglet, le navigateur système alors que l'app tourne en PWA (sur iOS les deux
ont des stockages séparés), parfois un autre appareil. La page restée ouverte,
elle, ne rechargeait jamais : elle continuait d'afficher le nom et l'email d'un
compte qui n'existait plus.

L'app revérifie donc sa session **au retour au premier plan**
(`visibilitychange`) — le moment exact où l'on revient de sa boîte mail. La
règle anti-boucle tient : on ne dégrade que sur un « anonyme » **explicite** du
serveur, jamais sur une panne réseau, et la progression locale n'est effacée
que si une suppression était en cours. Une session simplement expirée fait
redevenir anonyme, rien de plus.

L'effacement passe par `lib/tableRase.js`, qui ne connaît **aucun nom de clé** :
il demande à chaque module d'oublier ce qui lui appartient (progression,
session, files d'attente, verdict d'abonnement, modales d'emprunt). Une liste
de littéraux recopiée là divergerait au premier renommage, et l'oubli serait
alors partiel — le pire des états, puisqu'il a l'air complet.

> **Le détail qui a coûté une correction.** Effacer *sur place* ne suffisait
> pas : l'effet de sauvegarde de React réécrivait le store dans la seconde, et
> la progression revenait dans le dos de l'effacement. La suppression recharge
> donc vers `/app?compte-supprime=1`, où la table rase se fait **au chargement du
> module**, avant que React ne remonte. C'est le test qui l'a montré, pas le
> raisonnement.

## Le backoffice — valider le contenu, enregistrer les voix

`/admin.html`, réservé aux adresses listées dans `ADMIN_EMAILS`. Aux trois
onglets de chiffres (usage, abonnements, retours) s'en ajoutent trois qui
travaillent le **contenu** — trois regards sur une même liste, jamais trois
listes :

| Onglet | Ce qu'on y fait |
| --- | --- |
| **Enregistrements** | La liste de ce qu'il reste à dire, avec **quatre voix par entrée** — femme, homme, enfant fille, enfant garçon. On enregistre au micro depuis la page, ou l'on dépose le vocal reçu par messagerie. |
| **À valider** | Les mots et expressions que personne n'a encore relus. Un locuteur natif valide, corrige, pose un doute (« à revoir ») ou rejette — en écoutant les prises, sur la même fiche. |
| **Dictionnaire** | Tout le contenu, **entièrement modifiable** : forme retenue, français, notes, type, statut. On peut aussi ajouter une entrée qui n'est dans aucune leçon, et exporter la sélection en CSV pour l'envoyer à un relecteur. |

### Publier — l'étape qui fait sortir le travail

Valider ne suffisait pas : tant que la correction dormait en base, l'app
continuait d'enseigner l'ancienne forme, et la relecture d'un locuteur natif
n'atteignait personne avant le déploiement suivant. **Publier** est le geste qui
la fait sortir — délibéré, jamais l'effet de bord d'une frappe au clavier.

Le panneau en tête de l'onglet « À valider » montre, ligne à ligne, **ce qui va
partir et ce que les élèves ont sous les yeux aujourd'hui**. Trois gestes
sortent, et trois seulement :

| Geste | Effet dans le dictionnaire en ligne |
| --- | --- |
| **correction** | l'entrée prend la forme et le sens relus |
| **ajout** | un mot qui n'est dans aucune leçon entre au dictionnaire |
| **retrait** | une entrée rejetée disparaît, sans attendre un déploiement |

Ni « à valider » ni « à revoir » ne sortent jamais : un doute n'a rien à faire
chez les élèves. Les colonnes `publie_*` sont un **instantané** de l'entrée au
moment du clic, pas un miroir de la table — sans quoi une frappe malheureuse
d'après-publication partirait sans que personne l'ait décidée. L'écart entre
`terme` et `publie_terme` est exactement « ce qui attend d'être publié », et la
colonne « En ligne » le dit sur chaque entrée : *en ligne · à publier · à
republier · atelier*.

Côté app, `GET /api/sync?r=dictionnaire` renvoie **la seule couche de
corrections** — publique, anonyme, mise en cache cinq minutes au bord de
Vercel. `src/lib/dictionnaireLive.js` va la chercher et la garde dans
`localStorage` (au deuxième lancement, les corrections sont là même sans
réseau) ; `appliquerCouche()` dans `src/data/dictionnaire.js` la **pose**.

La pose est là, et pas dans le module de transport, pour une raison : corriger
un mot périme tout ce qu'on en dérive — clé de recherche, tifinagh, nom du
fichier audio, noyaux de sens qui font les cousins. Ces règles vivent dans
`dictionnaire.js` ; les rejouer ailleurs, ce serait les écrire deux fois et
laisser des entrées corrigées **introuvables à la recherche**. Une entrée
publiée est donc cherchable sous sa nouvelle forme, comptée dans `STATS`, et
reliée à ses cousins par son nouveau sens.

L'écran le dit : « *N relus par des locuteurs* » en tête du dictionnaire, et la
fiche d'un mot corrigé porte « *relu par un locuteur* » (« *ajouté par un
locuteur* » pour une entrée qui n'est dans aucune leçon). Une correction est le
travail de quelqu'un, pas une mise à jour silencieuse.

Hors-ligne, serveur muet ou réponse illisible : on garde le contenu embarqué et
on se tait — un dictionnaire qui refuserait de s'ouvrir faute de réseau serait
pire que celui qui montre un mot d'avant-hier.

> **Les leçons ne bougent pas.** Une correction change ce que le dictionnaire
> *montre*, pas ce que les exercices *demandent* — un exercice dont la bonne
> réponse changerait sous les pieds de l'élève casserait sa série. Pour
> corriger le cours lui-même, le report dans `src/data/` reste le geste.

### La règle qui gouverne tout cela

**`src/data/` reste la source de vérité.** L'app embarque son contenu — c'est
ce qui la rend hors-ligne — et une base de données ne peut pas le lui reprendre
sans lui reprendre le hors-ligne. Le backoffice est donc un **atelier**, pas un
second contenu : il ensemence sa table depuis `src/data/dictionnaire.js` (ou,
tant qu'il n'est pas là, depuis le vocabulaire des cours), on y relit et on y
enregistre, puis **on reporte les corrections dans les fichiers du cours**. La
colonne « du cours » affiche en rouge, entrée par entrée, l'écart qui reste à
reporter : la liste de ce travail ne se perd pas.

L'ensemencement est rejoué à chaque ouverture, en une seule requête. Il est
idempotent et **n'écrase jamais une main humaine** : il ajoute ce qui manque,
complète un sens vide, et se tait sur le reste. Un mot ajouté à une leçon
apparaît donc dans « à valider » sans qu'on ait rien à lancer.

Les quatre voix vivent dans `lexique_audio`, en base64, une prise par voix
(ré-enregistrer remplace). Même règle morale que partout ailleurs ici —
**aucune IA, aucune reconstitution, aucune notation** : la voix est gardée
telle quelle, attribuée à qui l'a prêtée, et effaçable d'un clic. Pour la faire
entendre dans l'app, on télécharge le fichier (le nom proposé est déjà le bon,
`<slug>-<voix>`) et on le range dans `public/audio/`.

## Architecture

```
src/
  data/
    languages.js     registre des cours (codes ISO 639-3)
    courses.js       fabrique liant chaque langue à son contenu
    exercises.js     fabriques d'exercices partagées
    courses/*.js     contenu par langue (+ sources en commentaire)
    units.js         unités du cours de kabyle
    lessons.js       exercices du cours de kabyle
    emprunts.js      les mots venus de l'arabe + le mot amazigh classique
    dictionnaire.js  les 5 cours réunis : entrées, cousins, recherche
    etymologies.js   origines & racines, écrites à la main — à valider
    journey.js       les 11 paysages ; le voyage part de « chez » la langue
    badges.js        badges dérivés de la progression
  lib/
    progress.js      store multi-langues + migration, localStorage
    audio.js         voix d'un locuteur → enregistrement natif → silence ; un mot à la fois
    translit.js      tifinagh → latin, et la clé de recherche du dictionnaire
    challenge.js     défi entre amis par graine (sans serveur)
    share.js         cartes de partage, Web Share + presse-papiers
    sfx.js           sons de jeu synthétisés (WebAudio, aucun fichier)
    vibrations.js    vibrations aux bonnes réponses et aux gains (Android seulement)
    production.js    exercices fabriqués depuis la leçon : ordre, compléter, écrire
    miseAJour.js     détecte qu'une nouvelle version est prête, sans jamais recharger seule
    rem.js           tailles des dessins en rem, pour suivre la taille du texte
  components/        design system, mascottes, bijoux
    AppShell.jsx     le cadre : téléphone, tablette (colonne), grand écran (rail)
    Icon.jsx         la famille d'icônes au trait
    Ligne.jsx        une ligne de liste (Aujourd'hui, Moi)
    AideOnglet.jsx   l'onboarding dans l'app : une phrase à la première visite d'un onglet
    BandeauMiseAJour.jsx  « Nouvelle version prête — Actualiser »
  screens/           un fichier par écran
scripts/
  gen-icons.mjs      icônes PWA générées (rasterizer maison, sans dépendance)
  gen-audio-manifest.mjs
  gen-lexique.mjs    lexique.csv + lexique.md — les 5 cours, fiche de validation
```

```
api/
  billing.js         abonnements — caisse, portail, pack famille, webhook Stripe
  admin.js           tableau de bord (?r=stats|feedbacks|revenus|lexique|voix)
  distance.js        cercle, défis, demandes de voix (?r=…)
  _lib/stripe.js     client REST Stripe + vérification de signature, sans SDK
  _lib/lexique.js    l'atelier du contenu — ensemencement depuis src/data/
  sync.js            progression (privée) + ?r=dictionnaire (corrections publiées)
src/
  data/tarifs.js     zones, prix, pays — source de vérité partagée app/serveur
  lib/abonnement.js  client de la caisse + le verrou (`uniteOuverte`)
  lib/dictionnaireLive.js  la couche de corrections, posée sur le bundle
  screens/AbonnementScreen.jsx
public/admin.html    le backoffice, en HTML nu, hors du bundle des élèves
```

> **Le plafond de douze fonctions.** Le plan Vercel Hobby n'accepte que douze
> fonctions serverless. C'est la raison pour laquelle `api/distance.js` réunit
> tout le jeu à distance, pourquoi `api/billing.js` réunit tout le paiement, et
> pourquoi `api/admin/stats.js` + `api/admin/feedbacks.js` ont fusionné dans
> `api/admin.js` (`?r=stats|feedbacks|revenus`) — les anciennes adresses sont
> redirigées par `vercel.json`, aucun signet ne casse. Ajouter une treizième
> fonction cassera le déploiement : router par `?r=` dans un fichier existant.

### Partis pris

- **Aucun backend.** Toute la progression vit dans `localStorage`. Le défi entre
  amis transporte une *graine* dans le lien : les deux joueurs tirent les mêmes
  questions du même cours, sans serveur ni compte.
- **L'ordre des réponses est mélangé à l'affichage**, jamais dans les données
  (`ordreDesChoix`, `lib/challenge.js`) : la bonne réponse y est presque toujours
  écrite en premier. Dans un duel, l'ordre vient de la graine partagée : les deux
  téléphones montrent la même chose.
- **Pas de photo, pas de compte, pas de pistage.** Les avatars sont les
  personnages de l'app ; le partage passe par la feuille de partage du système.
- **Règle d'illustration** : les mascottes n'ont jamais d'yeux — l'émotion passe
  par la posture et les joues. Les ornements sont uniquement géométriques,
  jamais talismaniques.
- **Audio** : un mot est dit par une voix humaine (la contribution d'un
  locuteur, sinon l'enregistrement natif) ou n'est pas dit du tout — l'écran
  l'annonce alors (« pas encore d'enregistrement »). Plus de voix de synthèse,
  même provisoire : décision du 24/12/2026. Les cours autres que le
  kabyle n'ont volontairement aucun audio tant qu'il n'existe pas
  d'enregistrement natif — un enregistrement kabyle ne peut pas y être recyclé
  (le kabyle spirantise t/d/k, le tachelhit non).
- **Accessibilité** : toutes les animations sont coupées si le système demande
  « réduire les animations ».

## Reste à faire

- Validation du vocabulaire et des enregistrements par des locuteurs natifs —
  l'outil existe (voir « Le backoffice » ci-dessus), le travail reste à faire
- Faire entendre les quatre voix dans l'app : aujourd'hui la couche audio
  (`src/lib/audio.js`) ne connaît qu'un enregistrement par mot, et le
  backoffice n'exporte donc qu'un fichier à ranger à la main
- Comptes et synchronisation (Supabase) — la couche `lib/progress.js` est isolée
  pour être remplaçable
- Étoffer les cours autres que le kabyle

## Licences

Code du projet : privé. La police **Noto Sans Tifinagh** est embarquée sous
licence **SIL Open Font License 1.1** (voir `src/fonts/`) : elle est nécessaire
parce qu'iOS et macOS ne fournissent aucune police tifinagh, et que le cours
d'amazighe standard enseigne précisément à lire cette écriture.
