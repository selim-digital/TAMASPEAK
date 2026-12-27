/**
 * The blog. One object = one article, in both languages (each pair is linked by hreflang).
 * To publish: add an object at the TOP of the list, then build. The sitemap follows by itself.
 *
 * Every Amazigh word below is taken from the courses (lexique.md); do not add one that is not
 * there. Dates and history come from src/data/history.js and src/data/tifinagh.js.
 */
import { LETTRES } from '../src/data/tifinagh.js'
import { COURTS } from './articles-courts.jsx'

const W = ({ children }) => <b className="mot">{children}</b>

const Alphabet = ({ a, b }) => (
  <table className="alpha">
    <thead><tr><th>{a}</th><th>{b}</th></tr></thead>
    <tbody>{LETTRES.map((l) => <tr key={l.c}><td lang="zgh">{l.c}</td><td>{l.lat}</td></tr>)}</tbody>
  </table>
)

const Compare = ({ head, rows }) => (
  <div className="scroll"><table>
    <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
    <tbody>{rows.map((r) => <tr key={r[0]}>{r.map((c, i) => (i ? <td key={i}><b>{c}</b></td> : <th key={i} scope="row">{c}</th>))}</tr>)}</tbody>
  </table></div>
)

export const ARTICLES = [
  {
    date: '2026-12-27',
    fr: {
      slug: 'apprendre-le-kabyle-debutant',
      title: 'Apprendre le kabyle : par où commencer quand on débute',
      desc: 'Les premiers mots de kabyle, la différence entre fell-ak et fell-am, et un rythme simple pour ne pas abandonner.',
      min: 3,
      Body: () => (<>
        <p>Le kabyle, <W>taqbaylit</W>, est la langue amazighe de Kabylie, au nord de l’Algérie. Beaucoup de personnes qui veulent l’apprendre l’ont déjà entendu en famille. Voici un point de départ, que tu partes de zéro ou que tu comprennes déjà un peu.</p>
        <h2>Commence par saluer</h2>
        <p>Le premier mot est <W>azul</W>, bonjour. Le deuxième est <W>tanemmirt</W>, merci. Avec <W>ih</W>, oui, tu peux déjà répondre à quelqu’un.</p>
        <h2>On ne salue pas un homme et une femme de la même façon</h2>
        <p>C’est la première vraie règle à retenir, et le français ne l’a pas :</p>
        <ul><li><W>Azul fell-ak</W> : bonjour à toi, dit à un homme ;</li><li><W>Azul fell-am</W> : bonjour à toi, dit à une femme.</li></ul>
        <p>Pour demander des nouvelles : <W>Azul, amek telliḍ ?</W>, bonjour, comment vas-tu ?</p>
        <h2>Continue par la maison</h2>
        <p>Apprends ce que tu vois tous les jours : <W>axxam</W>, la maison, <W>aman</W>, l’eau, <W>aɣrum</W>, le pain. Ce sont des mots que tu peux dire à table dès ce soir.</p>
        <h2>Lire les lettres particulières</h2>
        <p>Le kabyle s’écrit couramment en alphabet latin, avec quelques lettres en plus, comme <W>ɣ</W>, <W>ɛ</W> ou <W>ḍ</W>. Ne cherche pas à toutes les apprendre d’avance : écoute le mot, puis regarde comment il s’écrit.</p>
        <h2>Un rythme qui tient</h2>
        <p>Cinq minutes par jour valent mieux qu’une longue séance de temps en temps. Dis les mots à voix haute, et demande à un proche de te corriger. Sa façon de parler peut différer de celle d’un cours : les deux ont leur place.</p>
      </>),
    },
    en: {
      slug: 'learn-kabyle-for-beginners',
      title: 'How to learn Kabyle: where beginners should start',
      desc: 'Your first Kabyle words, the difference between fell-ak and fell-am, and a simple routine you can keep.',
      min: 3,
      Body: () => (<>
        <p>Kabyle, <W>taqbaylit</W>, is the Amazigh language of Kabylia, in northern Algeria. Many people who want to learn it have already heard it in their family. Here is a starting point, whether you begin from zero or already understand a little.</p>
        <h2>Start with greetings</h2>
        <p>The first word is <W>azul</W>, hello. The second is <W>tanemmirt</W>, thank you. Add <W>ih</W>, yes, and you can already answer someone.</p>
        <h2>You greet a man and a woman differently</h2>
        <p>This is the first real rule to remember, and English has nothing like it:</p>
        <ul><li><W>Azul fell-ak</W>: hello to you, said to a man;</li><li><W>Azul fell-am</W>: hello to you, said to a woman.</li></ul>
        <p>To ask how someone is: <W>Azul, amek telliḍ?</W>, hello, how are you?</p>
        <h2>Carry on with the home</h2>
        <p>Learn what you see every day: <W>axxam</W>, house, <W>aman</W>, water, <W>aɣrum</W>, bread. You can use these words at dinner tonight.</p>
        <h2>Reading the special letters</h2>
        <p>Kabyle is commonly written in the Latin alphabet with a few extra letters, such as <W>ɣ</W>, <W>ɛ</W> or <W>ḍ</W>. Do not try to learn them all in advance: listen to the word, then look at how it is written.</p>
        <h2>A routine you can keep</h2>
        <p>Five minutes a day beat one long session now and then. Say the words aloud, and ask a relative to correct you. Their way of speaking may differ from a course: both have their place.</p>
      </>),
    },
  },
  {
    date: '2026-12-27',
    fr: {
      slug: 'langues-berberes-differences',
      title: 'Kabyle, tachelhit, tarifit, tamazight : quelles différences ?',
      desc: 'Où se parlent les langues berbères, quels mots elles partagent, et quel faux-ami peut te surprendre.',
      min: 3,
      Body: () => (<>
        <p>On parle souvent « du » berbère, comme d’une seule langue. Il s’agit plutôt d’une famille : les langues amazighes. Elles partagent un fonds commun, et chacune a ses mots et ses habitudes.</p>
        <h2>Où se parlent-elles ?</h2>
        <ul><li><strong>Kabyle</strong> (taqbaylit) : en Kabylie, au nord de l’Algérie.</li><li><strong>Tachelhit</strong> (tacelḥit) : dans le Souss et l’Anti-Atlas, au Maroc.</li><li><strong>Tarifit</strong> : dans le Rif, au nord du Maroc.</li><li><strong>Tamazight</strong> du Maroc central : notamment dans le Moyen Atlas.</li></ul>
        <p>Il en existe d’autres. Ce sont celles-ci que Tama Speak enseigne aujourd’hui.</p>
        <h2>Des mots communs, et d’autres non</h2>
        <Compare head={['', 'Kabyle', 'Tachelhit', 'Tamazight (Atlas)']} rows={[['Eau', 'aman', 'aman', 'aman'], ['Pain', 'aɣrum', 'aɣrum', 'aɣrum'], ['Maison', 'axxam', 'tigmmi', 'taddart']]} />
        <p>L’eau et le pain se disent de la même façon, y compris en tarifit. La maison, elle, change de nom.</p>
        <h2>Un faux-ami à connaître</h2>
        <p><W>Taddart</W> veut dire « village » en kabyle, et « maison » au Maroc central. Même mot, deux sens.</p>
        <h2>Et l’amazighe standard ?</h2>
        <p>Au Maroc, une norme écrite a été élaborée par l’IRCAM, l’Institut royal de la culture amazighe. Elle s’écrit en tifinagh et sert à l’école et sur les panneaux. On l’apprend surtout pour lire.</p>
        <h2>« Tamazight », un mot à deux sens</h2>
        <p>Il désigne la variété du Maroc central, et plus largement l’ensemble des langues amazighes. Quant à « berbère », c’est un nom venu de l’extérieur, encore très employé en français ; « amazigh » est celui que se donnent les intéressés.</p>
        <h2>Laquelle choisir ?</h2>
        <p>Celle de ta famille, si tu en as une. Sinon, celle de la région que tu aimes ou des personnes avec qui tu veux parler.</p>
      </>),
    },
    en: {
      slug: 'berber-languages-differences',
      title: 'Kabyle, Tashelhit, Tarifit, Tamazight: what is the difference?',
      desc: 'Where the Berber languages are spoken, which words they share, and one false friend to watch for.',
      min: 3,
      Body: () => (<>
        <p>People often speak of “Berber” as a single language. It is really a family: the Amazigh languages. They share a common stock, and each has its own words and habits.</p>
        <h2>Where are they spoken?</h2>
        <ul><li><strong>Kabyle</strong> (taqbaylit): in Kabylia, northern Algeria.</li><li><strong>Tashelhit</strong> (tacelḥit): in the Souss and Anti-Atlas, Morocco.</li><li><strong>Tarifit</strong>: in the Rif, northern Morocco.</li><li><strong>Central Atlas Tamazight</strong>: notably in the Middle Atlas, Morocco.</li></ul>
        <p>There are others. These are the ones Tama Speak teaches today.</p>
        <h2>Some words are shared, some are not</h2>
        <Compare head={['', 'Kabyle', 'Tashelhit', 'Tamazight (Atlas)']} rows={[['Water', 'aman', 'aman', 'aman'], ['Bread', 'aɣrum', 'aɣrum', 'aɣrum'], ['House', 'axxam', 'tigmmi', 'taddart']]} />
        <p>Water and bread are the same, in Tarifit too. The house changes its name.</p>
        <h2>A false friend</h2>
        <p><W>Taddart</W> means “village” in Kabyle and “house” in central Morocco. Same word, two meanings.</p>
        <h2>What about Standard Amazigh?</h2>
        <p>In Morocco, a written standard was developed by IRCAM, the Royal Institute of Amazigh Culture. It is written in Tifinagh and used in schools and on signs. People mostly learn it to read.</p>
        <h2>“Tamazight” has two meanings</h2>
        <p>It names the central Moroccan variety and, more broadly, all the Amazigh languages. “Berber” is a name given from outside, still widely used in English; “Amazigh” is the name people use for themselves.</p>
        <h2>Which one should you choose?</h2>
        <p>Your family’s, if you have one. Otherwise, the one from the region you love or of the people you want to speak with.</p>
      </>),
    },
  },
  {
    date: '2026-12-27',
    fr: {
      slug: 'alphabet-tifinagh',
      title: 'L’alphabet tifinagh : les 33 lettres et leur valeur',
      desc: 'Le tableau complet du tifinagh IRCAM avec l’équivalent latin de chaque lettre, et tes premiers mots à lire.',
      min: 3,
      Body: () => (<>
        <p>Le tifinagh est l’alphabet des langues amazighes. La version présentée ici est celle de l’IRCAM, l’Institut royal de la culture amazighe, retenue au Maroc en 2003. Elle compte 33 lettres et se lit de gauche à droite.</p>
        <h2>Tes premiers mots</h2>
        <ul className="grands"><li><b lang="zgh">ⴰⵣⵓⵍ</b> azul, salut</li><li><b lang="zgh">ⴰⵎⴰⵏ</b> aman, l’eau</li><li><b lang="zgh">ⵜⴰⵏⵎⵎⵉⵔⵜ</b> tanmmirt, merci</li></ul>
        <p>Commence par <b lang="zgh">ⴰ</b>, <b lang="zgh">ⵎ</b> et <b lang="zgh">ⵏ</b> : avec ces trois lettres, tu lis déjà <W>aman</W>.</p>
        <h2>Les 33 lettres</h2>
        <Alphabet a="Tifinagh" b="Latin" />
        <h2>Quelques repères</h2>
        <ul><li>La lettre <b lang="zgh">ⵣ</b>, le yaz, est devenue le symbole de l’identité amazighe.</li><li>L’amazighe est langue officielle au Maroc depuis 2011, et tamazight l’est en Algérie depuis 2016.</li><li>Le kabyle s’écrit le plus souvent en lettres latines : on peut très bien le parler sans lire le tifinagh.</li></ul>
        <h2>Comment les retenir</h2>
        <p>Trace-les plutôt que de les réciter. Apprends quatre ou cinq lettres à la fois, puis lis tout de suite un mot qui les contient.</p>
      </>),
    },
    en: {
      slug: 'tifinagh-alphabet',
      title: 'The Tifinagh alphabet: all 33 letters and their values',
      desc: 'The complete IRCAM Tifinagh chart with the Latin equivalent of each letter, and your first words to read.',
      min: 3,
      Body: () => (<>
        <p>Tifinagh is the alphabet of the Amazigh languages. The version shown here is that of IRCAM, the Royal Institute of Amazigh Culture, adopted in Morocco in 2003. It has 33 letters and reads from left to right.</p>
        <h2>Your first words</h2>
        <ul className="grands"><li><b lang="zgh">ⴰⵣⵓⵍ</b> azul, hello</li><li><b lang="zgh">ⴰⵎⴰⵏ</b> aman, water</li><li><b lang="zgh">ⵜⴰⵏⵎⵎⵉⵔⵜ</b> tanmmirt, thank you</li></ul>
        <p>Start with <b lang="zgh">ⴰ</b>, <b lang="zgh">ⵎ</b> and <b lang="zgh">ⵏ</b>: with these three letters you can already read <W>aman</W>.</p>
        <h2>The 33 letters</h2>
        <Alphabet a="Tifinagh" b="Latin" />
        <h2>A few landmarks</h2>
        <ul><li>The letter <b lang="zgh">ⵣ</b>, yaz, has become the symbol of Amazigh identity.</li><li>Amazigh has been an official language in Morocco since 2011, and Tamazight in Algeria since 2016.</li><li>Kabyle is mostly written in Latin letters: you can speak it perfectly well without reading Tifinagh.</li></ul>
        <h2>How to remember them</h2>
        <p>Trace them rather than reciting them. Learn four or five letters at a time, then read a word that uses them straight away.</p>
      </>),
    },
  },
  ...COURTS,
]
