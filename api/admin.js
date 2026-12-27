/**
 * Le tableau de bord admin, en UNE fonction routée par `?r=` :
 *
 *   ?r=stats      GET    les chiffres d'usage
 *   ?r=feedbacks  GET    les retours (paginés) · PATCH  changer leur statut
 *   ?r=revenus    GET    l'abonnement — combien, où, et qui s'en va
 *   ?r=films      GET    ce que chaque vidéo amène : visites, premières leçons
 *   ?r=lexique    GET    le contenu à valider / à enregistrer (+ export CSV)
 *                 POST   ajouter une entrée · PATCH corriger · DELETE retirer
 *   ?r=voix       GET    relire un enregistrement · POST déposer · DELETE effacer
 *                 PATCH  valider / retirer une prise (la publier chez les élèves)
 *   ?r=transformer GET   la voix homme : réglage ElevenLabs et prises à transformer
 *                 POST   transformer une prise (une par appel — la page boucle)
 *   ?r=contenu    GET    la synthèse du contenu — par cours : enseignés, dico
 *                        seul, emprunts, étymologies ; et ce qui attend une
 *                        décision. Calculée depuis src/data, sans SQL.
 *
 * Pourquoi réunies : le plan Vercel Hobby plafonne à DOUZE fonctions
 * serverless. `api/admin/stats.js` et `api/admin/feedbacks.js` en occupaient
 * deux ; les fondre ici a libéré la place d'`api/billing.js` sans rien
 * sacrifier. Même motif qu'`api/distance.js`, qui réunit tout le jeu à
 * distance pour la même raison. C'est aussi pourquoi l'atelier du contenu
 * arrive ici plutôt que dans un `api/lexique.js` : il n'y a plus de place,
 * et ce fichier est déjà celui que seuls les admins peuvent ouvrir.
 *
 * Les anciennes adresses (`/api/admin/stats`, `/api/admin/feedbacks`) sont
 * redirigées par vercel.json : un signet ne se casse pas.
 */
import { serverReady, notConfigured, sql, assurerSchema } from './_lib/db.js'
import { sessionOf, isAdmin } from './_lib/auth.js'
import { sansVisages } from './_lib/texte.js'
import {
  VOIX,
  VOIX_SET,
  STATUTS,
  STATUTS_SET,
  CATEGORIES_SET,
  TYPES_AUDIO,
  categorieDe,
  semer,
  slug,
} from './_lib/lexique.js'
import { LANGUAGES } from '../src/data/languages.js'
import { FILMS, lienFilm } from '../src/data/films.js'
import { VOIX_TRANSFORMEES, configEleven, transformer } from './_lib/elevenlabs.js'

/**
 * Le nom lisible d'un cours, résolu ICI et envoyé au tableau de bord.
 *
 * Pourquoi le serveur et pas la page : `public/admin.html` est du HTML nu,
 * sans build ni import — elle tenait donc sa propre table de noms, copiée à
 * la main. Elle a dérivé dès la première langue ajoutée : le parcours d'essai
 * « kab-beta » s'y affichait en code brut, parce que personne n'avait pensé
 * à recopier la ligne. Même règle que les tarifs (voir api/billing.js, qui
 * importe src/data/tarifs.js) : une seule source de vérité, du côté qui peut
 * l'importer.
 */
const nomDuCours = (id) => LANGUAGES.find((l) => l.id === id)?.name || id

/* ------------------------------------------------------------------ */
/* ?r=contenu — l'état du contenu, sans toucher la base                 */
/*                                                                      */
/* Le seul tableau qui ne parle pas des élèves mais de ce qu'on leur    */
/* enseigne : combien de mots, combien viennent des leçons, combien du  */
/* dictionnaire étendu, combien d'étymologies écrites, et surtout ce    */
/* qui ATTEND une décision. C'est le suivi de validation, jusqu'ici     */
/* lisible seulement dans lexique.md, donc seulement sur un ordinateur. */
/*                                                                      */
/* Aucune requête SQL ici : tout se calcule depuis src/data, qui est du */
/* code. La route reste derrière le contrôle admin comme les autres —   */
/* ce n'est pas secret, mais le tableau de bord est un tout.            */
/* ------------------------------------------------------------------ */

async function contenu(res) {
  // Import différé : ces modules tirent tout le contenu des cours. Les
  // charger à froid pour un appel `?r=stats` serait payer sans rien devoir.
  const [{ ENTREES, ORDRE_LANGUES }, { EMPRUNTS, A_TRANCHER }] = await Promise.all([
    import('../src/data/dictionnaire.js'),
    import('../src/data/emprunts.js'),
  ])

  const langues = ORDRE_LANGUES.map((lang) => {
    const l = ENTREES.filter((e) => e.lang === lang)
    const avecEtymo = l.filter((e) => e.etymologie)
    return {
      lang,
      nom: nomDuCours(lang),
      total: l.length,
      enseignes: l.filter((e) => e.enseigne).length,
      etendus: l.filter((e) => !e.enseigne).length,
      expressions: l.filter((e) => e.categorie === 'expression').length,
      emprunts: l.filter((e) => e.emprunt).length,
      etymologies: avecEtymo.length,
      discutees: avecEtymo.filter((e) => e.etymologie.discute).length,
      sansEtymo: l.length - avecEtymo.length,
    }
  })

  const tousEmprunts = Object.values(EMPRUNTS).flat()
  const parOrigine = {}
  for (const e of tousEmprunts) {
    const o = e.origine || 'arabe'
    parOrigine[o] = (parOrigine[o] || 0) + 1
  }

  return res.status(200).json({
    total: ENTREES.length,
    enseignes: ENTREES.filter((e) => e.enseigne).length,
    etendus: ENTREES.filter((e) => !e.enseigne).length,
    langues,
    emprunts: { total: tousEmprunts.length, parOrigine },
    // Ce qui attend Selim : les expressions dont l'origine n'est pas tranchée.
    aTrancher: A_TRANCHER.map((e) => ({ lang: e.lang, nom: nomDuCours(e.lang), mot: e.mot, sens: e.sens, raison: e.raison })),
  })
}

/* ------------------------------------------------------------------ */
/* ?r=stats — les chiffres qui disent si l'app apprend réellement       */
/* quelque chose à quelqu'un, pas les chiffres qui flattent.            */
/* ------------------------------------------------------------------ */

async function stats(res) {
  const q = sql()

  const [inscrits] = await q`SELECT COUNT(*)::int AS n FROM "user"`
  const [actifs] = await q`
    SELECT
      COUNT(DISTINCT user_id) FILTER (WHERE at > NOW() - INTERVAL '1 day')::int  AS j1,
      COUNT(DISTINCT user_id) FILTER (WHERE at > NOW() - INTERVAL '7 days')::int AS j7,
      COUNT(DISTINCT user_id) FILTER (WHERE at > NOW() - INTERVAL '30 days')::int AS j30
    FROM events`

  const parLangueBrut = await q`
    SELECT lang, COUNT(*)::int AS lecons
    FROM events WHERE type = 'lesson_completed' AND lang IS NOT NULL
    GROUP BY lang ORDER BY lecons DESC`
  const parLangue = parLangueBrut.map((r) => ({ ...r, nom: nomDuCours(r.lang) }))

  const courbe = await q`
    SELECT DATE(at) AS jour, COUNT(DISTINCT user_id)::int AS actifs, COUNT(*)::int AS evenements
    FROM events WHERE at > NOW() - INTERVAL '30 days'
    GROUP BY DATE(at) ORDER BY jour`

  // Rétention par cohorte : inscrits il y a >= N jours, revenus après J+N.
  const retention = await q`
    WITH cohorte AS (SELECT id, "createdAt" AS inscrit FROM "user")
    SELECT
      COUNT(*) FILTER (WHERE inscrit < NOW() - INTERVAL '1 day')::int AS base_j1,
      COUNT(*) FILTER (WHERE inscrit < NOW() - INTERVAL '1 day' AND EXISTS (
        SELECT 1 FROM events e WHERE e.user_id = cohorte.id AND e.at > inscrit + INTERVAL '1 day'))::int AS revenus_j1,
      COUNT(*) FILTER (WHERE inscrit < NOW() - INTERVAL '7 days')::int AS base_j7,
      COUNT(*) FILTER (WHERE inscrit < NOW() - INTERVAL '7 days' AND EXISTS (
        SELECT 1 FROM events e WHERE e.user_id = cohorte.id AND e.at > inscrit + INTERVAL '7 days'))::int AS revenus_j7,
      COUNT(*) FILTER (WHERE inscrit < NOW() - INTERVAL '30 days')::int AS base_j30,
      COUNT(*) FILTER (WHERE inscrit < NOW() - INTERVAL '30 days' AND EXISTS (
        SELECT 1 FROM events e WHERE e.user_id = cohorte.id AND e.at > inscrit + INTERVAL '30 days'))::int AS revenus_j30
    FROM cohorte`

  const derniers = await q`
    SELECT "name", "email", "createdAt" FROM "user" ORDER BY "createdAt" DESC LIMIT 20`

  return res.status(200).json({
    inscrits: inscrits.n,
    actifs,
    parLangue,
    courbe,
    retention: retention[0],
    derniers,
  })
}

/* ------------------------------------------------------------------ */
/* ?r=revenus — l'abonnement vu d'en haut                              */
/*                                                                      */
/* Volontairement sobre : des COMPTES par statut, plan et zone, pas des */
/* euros. Les montants réels (remises, TVA, impayés, remboursements)    */
/* vivent chez Stripe, qui les calcule mieux que nous ; recopier ici un */
/* chiffre d'affaires approximatif ne servirait qu'à se tromper.        */
/* ------------------------------------------------------------------ */

async function revenus(res) {
  const q = sql()

  const parStatut = await q`
    SELECT statut, plan, zone, COUNT(*)::int AS n
    FROM abonnements
    GROUP BY statut, plan, zone
    ORDER BY n DESC`

  const [actifs] = await q`
    SELECT
      COUNT(*) FILTER (WHERE statut IN ('actif', 'essai'))::int          AS ouverts,
      COUNT(*) FILTER (WHERE statut = 'essai')::int                      AS essais,
      COUNT(*) FILTER (WHERE statut = 'retard')::int                     AS retards,
      COUNT(*) FILTER (WHERE annule_a_la_fin AND statut IN ('actif', 'essai'))::int AS partants
    FROM abonnements`

  // Les places de pack famille réellement occupées : la mesure qui dit si le
  // pack sert à quelque chose ou s'il est acheté puis oublié.
  const [famille] = await q`
    SELECT
      COUNT(DISTINCT proprietaire)::int                       AS packs,
      COUNT(*) FILTER (WHERE joined_at IS NOT NULL)::int      AS places_prises,
      COUNT(*) FILTER (WHERE joined_at IS NULL)::int          AS invitations_dormantes
    FROM famille_membres`

  const nouveaux = await q`
    SELECT DATE(created_at) AS jour, COUNT(*)::int AS n
    FROM abonnements WHERE created_at > NOW() - INTERVAL '30 days'
    GROUP BY DATE(created_at) ORDER BY jour`

  return res.status(200).json({ parStatut, actifs, famille, nouveaux })
}

/* ------------------------------------------------------------------ */
/* ?r=feedbacks — lecture paginée + changement de statut.              */
/* PATCH plutôt que DELETE : on ne supprime pas la parole des           */
/* utilisateurs, on la traite.                                          */
/* ------------------------------------------------------------------ */

const STATUTS_RETOUR = new Set(['nouveau', 'vu', 'traite'])

async function feedbacks(req, res) {
  if (req.method === 'GET') {
    const statut = STATUTS_RETOUR.has(req.query?.status) ? req.query.status : null
    const rows = statut
      ? await sql()`SELECT f.*, u."email" FROM feedbacks f LEFT JOIN "user" u ON u.id = f.user_id
                    WHERE f.status = ${statut} ORDER BY f.created_at DESC LIMIT 100`
      : await sql()`SELECT f.*, u."email" FROM feedbacks f LEFT JOIN "user" u ON u.id = f.user_id
                    ORDER BY f.created_at DESC LIMIT 100`
    // Même raison qu'aux statistiques : le nom du cours se résout ici, où
    // src/data/languages.js est importable.
    return res.status(200).json({ feedbacks: rows.map((f) => ({ ...f, langNom: f.lang ? nomDuCours(f.lang) : null })) })
  }

  if (req.method === 'PATCH') {
    const { id, status } = req.body || {}
    if (!Number.isInteger(id) || !STATUTS_RETOUR.has(status))
      return res.status(400).json({ error: 'id ou statut invalide' })
    await sql()`UPDATE feedbacks SET status = ${status} WHERE id = ${id}`
    return res.status(200).json({ ok: true })
  }

  return res.status(405).json({ error: 'méthode non autorisée' })
}

/* ------------------------------------------------------------------ */
/* ?r=lexique — l'atelier du contenu.                                   */
/*                                                                      */
/* Une seule table sert les trois listes demandées, parce que ce sont    */
/* trois REGARDS sur le même contenu et non trois contenus :             */
/*   • « à enregistrer » = filtre sur les voix manquantes ;              */
/*   • « à valider »     = filtre sur le statut ;                        */
/*   • « dictionnaire »  = pas de filtre, tout est éditable.             */
/* Trois tables auraient divergé dès la première correction.             */
/* ------------------------------------------------------------------ */

/** Un texte libre venu du backoffice : borné, sans visage, vide → NULL. */
const texte = (v, max) => {
  if (v === undefined || v === null) return null
  const t = sansVisages(String(v).trim().slice(0, max))
  return t || null
}

/** Le paramètre d'une liste blanche, ou NULL (= « ne filtre pas »). */
const parmi = (v, set) => (v && set.has(v) ? v : null)

async function lexiqueGet(req, res) {
  // Le contenu de référence est réinjecté AVANT lecture : ouvrir le
  // backoffice suffit à voir les mots ajoutés depuis la dernière fois, sans
  // script à lancer ni migration à se rappeler. (Cadencé côté module.)
  const seme = await semer()

  const lang = texte(req.query?.lang, 12)
  const statut = parmi(req.query?.statut, STATUTS_SET)
  const categorie = parmi(req.query?.categorie, CATEGORIES_SET)
  // 'toute' = « il manque au moins une des quatre voix » ;
  // 'ecoute' = « une prise attend d'être écoutée et validée ».
  const manque = ['toute', 'ecoute'].includes(req.query?.manque)
    ? req.query.manque
    : parmi(req.query?.manque, VOIX_SET)
  const q = texte(req.query?.q, 60)
  const motif = q ? `%${q.replace(/[%_\\]/g, (c) => `\\${c}`)}%` : null

  const lignes = await sql()`
    SELECT l.id, l.lang, l.cle, l.terme, l.sens, l.notes, l.categorie, l.source,
           l.unite, l.lecons, l.rang, l.statut, l.valide_par, l.valide_le, l.updated_at,
           l.publie_terme, l.publie_sens, l.publie_statut, l.publie_le,
           -- « Ce qui est en ligne est-il à jour ? » — calculé par la base
           -- plutôt que deviné par la page : c'est la même comparaison que
           -- celle qui décide ce que publie ?r=publier, au même endroit.
           (l.publie_le IS NOT NULL
            AND l.publie_statut IS NOT DISTINCT FROM l.statut
            AND l.publie_terme  IS NOT DISTINCT FROM l.terme
            AND l.publie_sens   IS NOT DISTINCT FROM l.sens
            AND l.publie_notes  IS NOT DISTINCT FROM l.notes) AS a_jour,
           COALESCE(
             json_agg(json_build_object(
               'voix', a.voix, 'locuteur', a.locuteur,
               'type', a.audio_type, 'at', a.created_at,
               'valide', a.valide, 'original', a.source_b64 IS NOT NULL,
               'transforme', a.transforme_le IS NOT NULL,
               'transformeVoix', a.transforme_voix, 'erreur', a.transfo_erreur
             ) ORDER BY a.voix) FILTER (WHERE a.id IS NOT NULL),
             '[]'
           ) AS voix
    FROM lexique l
    LEFT JOIN lexique_audio a ON a.lexique_id = l.id
    WHERE (${lang}::text IS NULL OR l.lang = ${lang})
      AND (${statut}::text IS NULL OR l.statut = ${statut})
      AND (${categorie}::text IS NULL OR l.categorie = ${categorie})
      AND (${motif}::text IS NULL OR l.terme ILIKE ${motif} ESCAPE '\\'
                                  OR l.sens  ILIKE ${motif} ESCAPE '\\')
      AND (${manque}::text IS NULL
           OR (${manque} = 'toute'
               AND (SELECT COUNT(*) FROM lexique_audio m WHERE m.lexique_id = l.id) < 4)
           OR (${manque} = 'ecoute'
               AND EXISTS (SELECT 1 FROM lexique_audio m
                           WHERE m.lexique_id = l.id AND NOT m.valide))
           OR (${manque} NOT IN ('toute', 'ecoute')
               AND NOT EXISTS (SELECT 1 FROM lexique_audio m
                               WHERE m.lexique_id = l.id AND m.voix = ${manque})))
    GROUP BY l.id
    ORDER BY l.lang, l.rang, l.terme
    LIMIT 2000`

  // Le nom de fichier attendu par l'app (`public/audio/<slug>.mp3`) est
  // calculé ICI, avec la règle qui fait foi — la page admin ne peut pas
  // importer src/lib/slug.js, et une deuxième copie de cette règle finirait
  // par baptiser le même mot de deux façons.
  const entrees = lignes.map((e) => ({ ...e, slug: slug(e.terme) }))

  if (req.query?.format === 'csv') return csv(res, entrees)

  // Le résumé suit la LANGUE choisie mais ignore les autres filtres : c'est un
  // état des lieux (« où en est le kabyle ? »), pas le compte de ce qui est
  // affiché — sinon « il manque la voix femme » afficherait 0 voix femme.
  const [compte] = await sql()`
    SELECT COUNT(*)::int                                        AS entrees,
           COUNT(*) FILTER (WHERE statut = 'a-valider')::int     AS a_valider,
           COUNT(*) FILTER (WHERE statut = 'valide')::int        AS valides,
           COUNT(*) FILTER (WHERE statut = 'a-revoir')::int      AS a_revoir,
           COUNT(*) FILTER (WHERE statut = 'rejete')::int        AS rejetes,
           COUNT(*) FILTER (WHERE categorie = 'expression')::int AS expressions,
           COUNT(*) FILTER (WHERE publie_le IS NOT NULL)::int     AS publiees,
           COUNT(*) FILTER (WHERE statut IN ('valide', 'rejete') AND (
             publie_le IS NULL
             OR publie_statut IS DISTINCT FROM statut
             OR publie_terme  IS DISTINCT FROM terme
             OR publie_sens   IS DISTINCT FROM sens
             OR publie_notes  IS DISTINCT FROM notes))::int       AS a_publier
    FROM lexique WHERE (${lang}::text IS NULL OR lang = ${lang})`

  const parVoix = await sql()`
    SELECT a.voix, COUNT(*)::int AS n,
           COUNT(*) FILTER (WHERE a.valide)::int AS en_ligne
    FROM lexique_audio a JOIN lexique l ON l.id = a.lexique_id
    WHERE (${lang}::text IS NULL OR l.lang = ${lang})
    GROUP BY a.voix`

  const [completes] = await sql()`
    SELECT COUNT(*)::int AS n FROM lexique l
    WHERE (${lang}::text IS NULL OR l.lang = ${lang})
      AND (SELECT COUNT(*) FROM lexique_audio a WHERE a.lexique_id = l.id) = 4`

  return res.status(200).json({
    entrees,
    resume: {
      ...compte,
      completes: completes.n,
      parVoix: Object.fromEntries(parVoix.map((r) => [r.voix, r.n])),
      enLigneParVoix: Object.fromEntries(parVoix.map((r) => [r.voix, r.en_ligne])),
      aEcouter: parVoix.reduce((t, r) => t + r.n - r.en_ligne, 0),
    },
    // D'où vient ce qu'on relit : `dictionnaire` quand src/data/dictionnaire.js
    // est là, `cours` sinon. Affiché en clair — relire sans savoir quelle
    // extraction on relit n'aurait pas de sens.
    semeDepuis: seme.source,
    voix: VOIX,
    statuts: STATUTS,
  })
}

/**
 * L'export CSV — la fiche qu'on envoie à un locuteur qui ne veut pas d'un
 * écran. Séparateur `;` et BOM : même convention que `content-review.csv`,
 * pour qu'Excel en français l'ouvre sans poser de question.
 */
function csv(res, entrees) {
  const ech = (s) => `"${String(s ?? '').replace(/"/g, '""')}"`
  const lignes = [
    ['Langue', 'Terme retenu', 'Terme du cours', 'Français', 'Type', 'Unité', 'Leçons',
     'Fichier audio', 'Statut', 'Notes', ...VOIX]
      .map(ech)
      .join(';'),
    ...entrees.map((e) => {
      const faites = new Set((e.voix || []).map((v) => v.voix))
      return [
        e.lang,
        e.terme,
        e.cle || '(ajout)',
        e.sens || '',
        e.categorie,
        e.unite || '',
        e.lecons || '',
        `${e.slug}.mp3`,
        e.statut,
        e.notes || '',
        ...VOIX.map((v) => (faites.has(v) ? 'oui' : '')),
      ]
        .map(ech)
        .join(';')
    }),
  ].join('\r\n')
  res.setHeader('Content-Type', 'text/csv; charset=utf-8')
  res.setHeader('Content-Disposition', 'attachment; filename="tama-speak-lexique.csv"')
  return res.status(200).send('﻿' + lignes)
}

/** Ajouter une entrée à la main — le dictionnaire n'est pas borné aux leçons. */
async function lexiquePost(req, res, session) {
  const lang = texte(req.body?.lang, 12)
  const terme = texte(req.body?.terme, 120)
  if (!lang || !terme) return res.status(400).json({ error: 'langue ou terme manquant' })

  // Un terme déjà présent dans cette langue est une CORRECTION à faire sur la
  // ligne existante, pas une deuxième ligne : un doublon casserait le compte
  // des voix enregistrées et ferait enregistrer deux fois le même mot.
  const [deja] = await sql()`
    SELECT id FROM lexique WHERE lang = ${lang} AND (cle = ${terme} OR terme = ${terme}) LIMIT 1`
  if (deja) return res.status(409).json({ error: 'terme déjà au dictionnaire', id: deja.id })

  const [ligne] = await sql()`
    INSERT INTO lexique (lang, cle, terme, sens, notes, categorie, source, unite, rang, statut)
    VALUES (${lang}, NULL, ${terme}, ${texte(req.body?.sens, 200)}, ${texte(req.body?.notes, 1000)},
            ${parmi(req.body?.categorie, CATEGORIES_SET) || categorieDe(terme)},
            'ajout', ${texte(req.body?.unite, 120)}, 9999, 'a-valider')
    RETURNING id`
  return res.status(200).json({ ok: true, id: ligne.id })
}

/**
 * Corriger une entrée. Tout est modifiable, y compris pour une entrée venue
 * d'un cours : c'est `cle` — jamais touchée — qui garde le lien avec le
 * fichier du cours, et l'écart entre `cle` et `terme` qui dit ce qu'il reste
 * à reporter dans `src/data/`.
 *
 * Un champ absent du corps n'est pas modifié ; une chaîne vide EFFACE (sens,
 * notes). Sans cette distinction, on ne pourrait jamais retirer une note.
 */
async function lexiquePatch(req, res, session) {
  const id = Number(req.body?.id)
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'id invalide' })

  const statut = parmi(req.body?.statut, STATUTS_SET)
  if (req.body?.statut !== undefined && !statut)
    return res.status(400).json({ error: 'statut invalide' })

  const terme = texte(req.body?.terme, 120)
  const categorie = parmi(req.body?.categorie, CATEGORIES_SET)
  // `undefined` (champ absent) → on garde ; `''` → on efface.
  const sens = req.body?.sens === undefined ? null : texte(req.body.sens, 200)
  const sensFourni = req.body?.sens !== undefined
  const notes = req.body?.notes === undefined ? null : texte(req.body.notes, 1000)
  const notesFourni = req.body?.notes !== undefined

  const [ligne] = await sql()`
    UPDATE lexique SET
      terme      = COALESCE(${terme}::text, terme),
      categorie  = COALESCE(${categorie}::text, categorie),
      sens       = CASE WHEN ${sensFourni}::bool  THEN ${sens}::text  ELSE sens  END,
      notes      = CASE WHEN ${notesFourni}::bool THEN ${notes}::text ELSE notes END,
      statut     = COALESCE(${statut}::text, statut),
      -- Qui a tranché, et quand. On l'inscrit dès qu'un statut est posé,
      -- fût-il « à revoir » : un doute aussi a un auteur.
      valide_par = CASE WHEN ${statut}::text IS NULL THEN valide_par ELSE ${session.user.email} END,
      valide_le  = CASE WHEN ${statut}::text IS NULL THEN valide_le  ELSE NOW() END,
      updated_at = NOW()
    WHERE id = ${id}
    RETURNING id, terme, sens, notes, categorie, statut, valide_par, valide_le`
  if (!ligne) return res.status(404).json({ error: 'entrée introuvable' })
  return res.status(200).json({ ok: true, entree: ligne })
}

/**
 * Supprimer — réservé aux ajouts manuels. Une entrée venue du contenu
 * reviendrait au prochain ensemencement (le mot est toujours dans la leçon) :
 * la supprimer donnerait l'illusion d'avoir agi. Le geste juste est
 * « rejeté », qui reste visible et dit quoi retirer de `src/data/`.
 */
async function lexiqueDelete(req, res) {
  const id = Number(req.query?.id)
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'id invalide' })
  const [ligne] = await sql()`SELECT id, source FROM lexique WHERE id = ${id}`
  if (!ligne) return res.status(404).json({ error: 'entrée introuvable' })
  if (ligne.source !== 'ajout')
    return res.status(409).json({
      error: 'entrée venue du contenu',
      detail:
        'Elle reviendrait au prochain chargement, puisque le mot est encore dans la leçon. ' +
        'Marque-la « rejetée », puis retire-la de src/data/ — le déploiement la fera disparaître.',
    })
  await sql()`DELETE FROM lexique WHERE id = ${id}`
  return res.status(200).json({ ok: true })
}

/* ------------------------------------------------------------------ */
/* ?r=publier — l'étape qui fait sortir le travail.                     */
/*                                                                      */
/* Valider ne suffit pas : tant que la correction dort en base, l'app    */
/* enseigne toujours l'ancienne forme. Publier est un ACTE DÉLIBÉRÉ —    */
/* on relit, on valide, PUIS on publie, et on voit d'abord ce qui part.  */
/*                                                                      */
/* Ce qui est publiable : une entrée VALIDÉE dont la forme diffère de    */
/* celle déjà en ligne, ou REJETÉE (elle disparaîtra du dictionnaire).   */
/* Ni « à valider » ni « à revoir » ne sortent jamais : un doute n'a     */
/* rien à faire chez les élèves.                                        */
/* ------------------------------------------------------------------ */

const AUX_ELEVES = ['valide', 'rejete']

/** Les entrées qui attendent de sortir — la liste qu'on relit avant le clic. */
const enAttenteDePublication = () => sql()`
  SELECT id, lang, cle, terme, sens, notes, categorie, statut, source, unite,
         publie_terme, publie_sens, publie_statut, publie_le
  FROM lexique
  WHERE statut IN ('valide', 'rejete')
    AND (publie_le IS NULL
         OR publie_statut IS DISTINCT FROM statut
         OR publie_terme  IS DISTINCT FROM terme
         OR publie_sens   IS DISTINCT FROM sens
         OR publie_notes  IS DISTINCT FROM notes)
  ORDER BY lang, rang, terme
  LIMIT 2000`

async function publier(req, res, session) {
  if (req.method === 'GET') {
    const attente = await enAttenteDePublication()
    const [enLigne] = await sql()`
      SELECT COUNT(*)::int AS total,
             COUNT(*) FILTER (WHERE publie_statut = 'rejete')::int AS retires,
             MAX(publie_le) AS derniere
      FROM lexique WHERE publie_le IS NOT NULL`
    return res.status(200).json({ attente, enLigne })
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'méthode non autorisée' })

  // Une publication ciblée (`ids`) ou tout ce qui attend. Le tout-ou-partie
  // compte : on publie parfois une correction urgente sans embarquer le
  // reste d'une séance de relecture encore en cours.
  const ids = Array.isArray(req.body?.ids)
    ? req.body.ids.map(Number).filter((n) => Number.isInteger(n) && n > 0)
    : null
  if (ids && !ids.length) return res.status(400).json({ error: 'aucune entrée à publier' })

  const lignes = await sql()`
    UPDATE lexique SET
      publie_terme  = terme,
      publie_sens   = sens,
      publie_notes  = notes,
      publie_statut = statut,
      publie_le     = NOW(),
      publie_par    = ${session.user.email}
    WHERE statut IN ('valide', 'rejete')
      AND (${ids}::bigint[] IS NULL OR id = ANY(${ids}::bigint[]))
      AND (publie_le IS NULL
           OR publie_statut IS DISTINCT FROM statut
           OR publie_terme  IS DISTINCT FROM terme
           OR publie_sens   IS DISTINCT FROM sens
           OR publie_notes  IS DISTINCT FROM notes)
    RETURNING id, lang, terme, statut`

  return res.status(200).json({ ok: true, publiees: lignes.length, entrees: lignes })
}

async function lexique(req, res, session) {
  if (req.method === 'GET') return lexiqueGet(req, res)
  if (req.method === 'POST') return lexiquePost(req, res, session)
  if (req.method === 'PATCH') return lexiquePatch(req, res, session)
  if (req.method === 'DELETE') return lexiqueDelete(req, res)
  return res.status(405).json({ error: 'méthode non autorisée' })
}

/* ------------------------------------------------------------------ */
/* ?r=voix — les quatre enregistrements d'une entrée.                   */
/*                                                                      */
/* Aucune synthèse, aucune notation : on garde le fichier tel quel,      */
/* attribué à qui a prêté sa voix, et effaçable d'un clic. UNE exception, */
/* décidée par Selim : la voix HOMME passe par le Voice Changer           */
/* d'ElevenLabs (api/_lib/elevenlabs.js) — l'original humain est gardé à  */
/* côté, et l'app le dit à l'élève. Rien n'atteint les élèves sans avoir  */
/* été écouté et validé ici.                                             */
/* ------------------------------------------------------------------ */

/** Relire une prise — renvoyée en binaire pour que <audio src> suffise. */
async function voixGet(req, res) {
  const id = Number(req.query?.id)
  const voix = parmi(req.query?.voix, VOIX_SET)
  if (!Number.isInteger(id) || !voix) return res.status(400).json({ error: 'id ou voix invalide' })
  // ?original=1 : l'enregistrement humain d'une voix transformée.
  const original = req.query?.original === '1'
  const [a] = await sql()`
    SELECT audio_b64, audio_type, source_b64, source_type FROM lexique_audio
    WHERE lexique_id = ${id} AND voix = ${voix}`
  const b64 = original ? a?.source_b64 || a?.audio_b64 : a?.audio_b64
  const type = original && a?.source_b64 ? a.source_type : a?.audio_type
  if (!b64) return res.status(404).json({ error: 'enregistrement introuvable' })
  // Le type a été validé À L'ÉCRITURE contre une liste blanche ; on ne renvoie
  // donc jamais ici un en-tête choisi par un client.
  res.setHeader('Content-Type', TYPES_AUDIO.has(type) ? type : 'audio/webm')
  res.setHeader('Content-Disposition', 'inline')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Cache-Control', 'private, no-store')
  return res.status(200).send(Buffer.from(b64, 'base64'))
}

/** Déposer une prise (micro du navigateur ou fichier reçu) — remplace. */
async function voixPost(req, res, session) {
  const id = Number(req.body?.id)
  const voix = parmi(req.body?.voix, VOIX_SET)
  const audio = String(req.body?.audio || '')
  const type = String(req.body?.type || 'audio/webm').trim()

  if (!Number.isInteger(id) || !voix) return res.status(400).json({ error: 'id ou voix invalide' })
  if (!audio) return res.status(400).json({ error: 'audio manquant' })
  if (audio.length > 800000) return res.status(413).json({ error: 'audio trop long (5 s suffisent)' })
  if (!TYPES_AUDIO.has(type)) return res.status(415).json({ error: `format non accepté : ${type}` })

  const [existe] = await sql()`SELECT id FROM lexique WHERE id = ${id}`
  if (!existe) return res.status(404).json({ error: 'entrée introuvable' })

  // Une nouvelle prise repart TOUJOURS non validée : personne ne l'a encore
  // écoutée, elle ne part donc chez personne.
  await sql()`
    INSERT INTO lexique_audio (lexique_id, voix, audio_b64, audio_type, locuteur, depose_par,
                               source_b64, source_type, valide, maj_le)
    VALUES (${id}, ${voix}, ${audio}, ${type}, ${texte(req.body?.locuteur, 80)}, ${session.user.email},
            ${VOIX_TRANSFORMEES.has(voix) ? audio : null},
            ${VOIX_TRANSFORMEES.has(voix) ? type : null}, FALSE, NOW())
    ON CONFLICT (lexique_id, voix) DO UPDATE SET
      audio_b64       = EXCLUDED.audio_b64,
      audio_type      = EXCLUDED.audio_type,
      locuteur        = EXCLUDED.locuteur,
      depose_par      = EXCLUDED.depose_par,
      source_b64      = EXCLUDED.source_b64,
      source_type     = EXCLUDED.source_type,
      transforme_le   = NULL,
      transforme_voix = NULL,
      transfo_erreur  = NULL,
      valide          = FALSE,
      valide_le       = NULL,
      valide_par      = NULL,
      maj_le          = NOW(),
      created_at      = NOW()`

  // La voix homme part aussitôt chez ElevenLabs. Un échec ne perd rien :
  // l'original est en base, la prise est marquée « à transformer » et le
  // backoffice propose de relancer.
  if (VOIX_TRANSFORMEES.has(voix) && configEleven().pret) {
    const t = await transformerPrise(id, voix)
    return res.status(200).json({ ok: true, ...t })
  }
  return res.status(200).json({ ok: true })
}

/**
 * Transforme UNE prise depuis son original, et range le résultat. Une
 * prise déposée avant l'arrivée d'ElevenLabs n'a pas encore d'original :
 * son son actuel le devient (on ne perd jamais la voix humaine).
 */
async function transformerPrise(id, voix) {
  const [a] = await sql()`
    SELECT audio_b64, audio_type, source_b64, source_type FROM lexique_audio
    WHERE lexique_id = ${id} AND voix = ${voix}`
  if (!a) return { transforme: false, erreur: 'prise introuvable' }
  const srcB64 = a.source_b64 || a.audio_b64
  const srcType = a.source_b64 ? a.source_type : a.audio_type
  const { voix: cible } = configEleven()
  try {
    const out = await transformer(srcB64, srcType)
    if (out.b64.length > 800000) throw new Error('le son transformé dépasse la taille permise')
    await sql()`
      UPDATE lexique_audio SET
        source_b64 = ${srcB64}, source_type = ${srcType},
        audio_b64 = ${out.b64}, audio_type = ${out.type},
        transforme_le = NOW(), transforme_voix = ${cible}, transfo_erreur = NULL,
        valide = FALSE, valide_le = NULL, valide_par = NULL, maj_le = NOW()
      WHERE lexique_id = ${id} AND voix = ${voix}`
    return { transforme: true, erreur: null }
  } catch (e) {
    const erreur = String(e?.message || e).slice(0, 400)
    await sql()`
      UPDATE lexique_audio SET
        source_b64 = ${srcB64}, source_type = ${srcType}, transfo_erreur = ${erreur}
      WHERE lexique_id = ${id} AND voix = ${voix}`
    return { transforme: false, erreur }
  }
}

/**
 * Valider (ou retirer) une prise. Valider, c'est PUBLIER : l'app la joue
 * dans la minute. Une voix homme non transformée ne se valide pas tant
 * qu'ElevenLabs est configuré — sinon l'élève entendrait l'original par
 * accident, alors que la décision est de lui faire entendre la voix cible.
 */
async function voixPatch(req, res, session) {
  const id = Number(req.body?.id)
  const voix = parmi(req.body?.voix, VOIX_SET)
  const valide = req.body?.valide === true
  if (!Number.isInteger(id) || !voix) return res.status(400).json({ error: 'id ou voix invalide' })
  const [a] = await sql()`
    SELECT transforme_le, transforme_voix FROM lexique_audio
    WHERE lexique_id = ${id} AND voix = ${voix}`
  if (!a) return res.status(404).json({ error: 'prise introuvable' })
  const cfg = configEleven()
  if (valide && VOIX_TRANSFORMEES.has(voix) && cfg.pret &&
      (!a.transforme_le || a.transforme_voix !== cfg.voix))
    return res.status(409).json({ error: 'prise pas encore transformée avec la voix actuelle — transforme-la d’abord' })
  await sql()`
    UPDATE lexique_audio SET
      valide = ${valide},
      valide_le = ${valide ? new Date().toISOString() : null},
      valide_par = ${valide ? session.user.email : null},
      maj_le = NOW()
    WHERE lexique_id = ${id} AND voix = ${voix}`
  return res.status(200).json({ ok: true, valide })
}

async function voixDelete(req, res) {
  const id = Number(req.query?.id)
  const voix = parmi(req.query?.voix, VOIX_SET)
  if (!Number.isInteger(id) || !voix) return res.status(400).json({ error: 'id ou voix invalide' })
  await sql()`DELETE FROM lexique_audio WHERE lexique_id = ${id} AND voix = ${voix}`
  return res.status(200).json({ ok: true })
}

async function voixRoute(req, res, session) {
  if (req.method === 'GET') return voixGet(req, res)
  if (req.method === 'POST') return voixPost(req, res, session)
  if (req.method === 'DELETE') return voixDelete(req, res)
  if (req.method === 'PATCH') return voixPatch(req, res, session)
  return res.status(405).json({ error: 'méthode non autorisée' })
}

/**
 * ?r=transformer — la voix homme.
 *   GET   l'état : ElevenLabs est-il réglé, avec quelle voix, et quelles
 *         prises attendent (jamais transformées, ou transformées avec une
 *         AUTRE voix que l'actuelle : changer de voix régénère tout).
 *   POST  { id } — transformer UNE prise. Une par appel, à dessein : une
 *         transformation prend quelques secondes, et cent dans un seul
 *         appel dépasseraient le délai d'une fonction. La page boucle.
 */
async function transformerRoute(req, res) {
  const cfg = configEleven()
  if (req.method === 'GET') {
    const lang = texte(req.query?.lang, 12)
    const aFaire = await sql()`
      SELECT a.lexique_id AS id, a.voix, l.terme, l.lang
      FROM lexique_audio a JOIN lexique l ON l.id = a.lexique_id
      WHERE a.voix = ANY(${[...VOIX_TRANSFORMEES]}::text[])
        AND (${lang}::text IS NULL OR l.lang = ${lang})
        AND (a.transforme_le IS NULL OR a.transforme_voix IS DISTINCT FROM ${cfg.voix || null})
      ORDER BY l.lang, l.rang, l.terme
      LIMIT 2000`
    return res.status(200).json({
      pret: cfg.pret,
      // L'identifiant de voix n'est pas un secret (il figure dans la
      // bibliothèque publique d'ElevenLabs) ; la clé, si — elle ne sort pas.
      voix: cfg.voix || null,
      modele: cfg.modele,
      aFaire,
    })
  }
  if (req.method === 'POST') {
    if (!cfg.pret) return res.status(503).json({ error: 'ElevenLabs n’est pas configuré (ELEVENLABS_API_KEY, ELEVENLABS_VOICE_HOMME).' })
    const id = Number(req.body?.id)
    const voix = parmi(req.body?.voix || 'homme', VOIX_SET)
    if (!Number.isInteger(id) || !voix || !VOIX_TRANSFORMEES.has(voix))
      return res.status(400).json({ error: 'id ou voix invalide' })
    return res.status(200).json(await transformerPrise(id, voix))
  }
  return res.status(405).json({ error: 'méthode non autorisée' })
}

/* ------------------------------------------------------------------ */

/* ?r=films: every known video is listed, even at zero, with its link. */
async function films(res) {
  const lignes = await sql()`
    SELECT film,
      SUM(visites)::int AS visites,
      SUM(lecons)::int AS lecons,
      COALESCE(SUM(visites) FILTER (WHERE jour > CURRENT_DATE - 7), 0)::int AS visites_j7,
      COALESCE(SUM(lecons) FILTER (WHERE jour > CURRENT_DATE - 7), 0)::int AS lecons_j7
    FROM films_compteurs GROUP BY film`
  const vide = { visites: 0, lecons: 0, visites_j7: 0, lecons_j7: 0 }
  return res.status(200).json({
    films: FILMS.map((f) => ({ ...f, lien: lienFilm(f.code), ...vide, ...lignes.find((l) => l.film === f.code) })),
  })
}

export default async function handler(req, res) {
  if (!serverReady()) return notConfigured(res)
  const session = await sessionOf(req)
  if (!isAdmin(session)) return res.status(403).json({ error: 'accès refusé' })

  const r = req.query?.r || 'stats'

  if (r === 'stats') {
    if (req.method !== 'GET') return res.status(405).json({ error: 'méthode non autorisée' })
    return stats(res)
  }
  if (r === 'revenus') {
    if (req.method !== 'GET') return res.status(405).json({ error: 'méthode non autorisée' })
    // Les tables d'abonnement sont les dernières arrivées : sur une base
    // installée avant la monétisation, elles n'existent pas encore.
    await assurerSchema()
    return revenus(res)
  }
  if (r === 'films') {
    if (req.method !== 'GET') return res.status(405).json({ error: 'méthode non autorisée' })
    await assurerSchema()
    return films(res)
  }
  if (r === 'feedbacks') return feedbacks(req, res)
  if (r === 'contenu') {
    if (req.method !== 'GET') return res.status(405).json({ error: 'méthode non autorisée' })
    return contenu(res)
  }
  if (r === 'lexique' || r === 'voix' || r === 'publier' || r === 'transformer') {
    // Les tables de l'atelier sont les dernières arrivées du schéma : sur une
    // base installée avant le backoffice de contenu, elles n'existent pas
    // encore. Même filet que pour les abonnements.
    await assurerSchema()
    if (r === 'lexique') return lexique(req, res, session)
    if (r === 'voix') return voixRoute(req, res, session)
    if (r === 'transformer') return transformerRoute(req, res)
    return publier(req, res, session)
  }

  return res.status(404).json({ error: 'route inconnue' })
}
