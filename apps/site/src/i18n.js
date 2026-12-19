// The home page in English and in French (fr-CA, at /fr/). Components keep their English inline and show it with
// tr(lang, english); the French is looked up here by the English, the way the app's tx() uses locales/fr-CA/phrases.js.
// Tool names come from the app's own French, so the site and the app name every tool the same way.
// A French page with an English string that has no French here doesn't build: add the French below.
import phrases from '../../web/src/locales/fr-CA/phrases.js';

export const EN = 'en-CA';
export const FR = 'fr-CA';

/** The two home pages, for hreflang links and the language switch in the footer. */
export const HOME = { [EN]: '/', [FR]: '/fr/' };

// Quebec typography, as in the app: « » with non-breaking spaces, a space before the colon, none before ? or !.
const fr = {
  // Layout
  'Skip to main content': 'Passer au contenu principal',
  'Classroom Stack. Plan. Stack. Teach. The classroom screen your lessons run on, free in your browser.':
    'Classroom Stack. Plan. Stack. Teach. L’écran de classe de vos leçons, gratuit dans votre navigateur.',
  // Nav
  Tools: 'Outils',
  'Lesson ideas': 'Idées de leçons',
  Privacy: 'Confidentialité',
  'Self-host': 'Auto-hébergement',
  'Open my stacks': 'Ouvrir mes piles',
  'Sign in': 'Se connecter',
  'Classroom Stack home': 'Accueil de Classroom Stack',
  Primary: 'Navigation principale',
  Menu: 'Menu',
  // Hero
  'Plan.': 'Planifier.',
  'Stack.': 'Empiler.',
  'Teach.': 'Enseigner.',
  'The classroom screen your lessons run on. Free in your browser, with nothing to install.':
    'L’écran de classe où se déroulent vos leçons. Gratuit dans votre navigateur, sans rien à installer.',
  'Open classroom tools': 'Ouvrir les outils de classe',
  'Matter notes.pdf': 'Notes sur la matière.pdf',
  'Science stack': 'Pile de sciences',
  'A video beside the notes': 'Une vidéo à côté des notes',
  'free|Tools': 'gratuits',
  'Phases of matter': 'États de la matière',
  'Water the tree': 'Arroser l’arbre',
  Screens: 'Écrans',
  'saved|Screens': 'enregistrés',
  Stacks: 'Piles',
  'saved|Stacks': 'enregistrées',
  'Beside the worksheet': 'À côté de la fiche',
  'Bingo numbers': 'Numéros de bingo',
  'Done list': 'Qui a fini',
  // Intro and its clips
  'Put a video beside your worksheet. On the next screen, give the class a question and a timer.':
    'Placez une vidéo à côté de votre fiche. Sur l’écran suivant, posez une question à la classe et lancez une minuterie.',
  'Save the whole lesson as a': 'Enregistrez toute la leçon dans une',
  stack: 'pile',
  Science: 'Sciences',
  'Write on a worksheet as the video plays.': 'Écrivez sur une fiche pendant la vidéo.',
  'A teacher writes Gas and Solid on a worksheet beside Bill Nye’s video on heat.':
    'On écrit Gas et Solid sur une fiche, à côté de la vidéo de Bill Nye sur la chaleur.',
  'Word hunt': 'Chasse aux mots',
  'Swipe across letters to beat the class record.': 'Glissez le doigt sur les lettres pour battre le record de la classe.',
  'Words appear beside the letter grid as students swipe. The timer ends with a new class best.':
    'Des mots apparaissent à côté de la grille à mesure que les élèves glissent le doigt sur les lettres. La minuterie s’arrête sur un nouveau record de classe.',
  'Map quiz': 'Quiz sur la carte',
  'Spin the wheel. Who can find the province?': 'Faites tourner la roue. Qui trouvera la province?',
  'The wheel picks a student to find a province on the map of Canada.':
    'La roue désigne l’élève qui doit trouver une province sur la carte du Canada.',
  'Each student waters the tree as they finish.': 'Chaque élève arrose l’arbre quand son travail est terminé.',
  'Rain falls and a new tree grows in front of the class forest.':
    'La pluie tombe et un nouvel arbre pousse devant la forêt de la classe.',
  'Play the clip': 'Lire l’extrait',
  'Pause the clip': 'Mettre l’extrait en pause',
  'Choose a clip': 'Choisir un extrait',
  'The science clip shows “Bill Nye The Science Guy on Heat” from Bill Nye’s YouTube channel, beside a worksheet from Super Simple Sheets.':
    'L’extrait de sciences montre « Bill Nye The Science Guy on Heat », de la chaîne YouTube de Bill Nye, à côté d’une fiche de Super Simple Sheets.',
  // Steps
  'How a lesson comes together': 'Comment une leçon prend forme',
  'Build a stack': 'Créer une pile',
  'Start with a sample lesson or choose the tools for each screen.':
    'Partez d’une leçon modèle ou choisissez les outils de chaque écran.',
  'Bring it to the board': 'Au tableau',
  'Add your own PDF or show a book with the document camera. Present full screen.':
    'Ajoutez votre propre PDF ou montrez un livre avec la caméra document. Présentez en plein écran.',
  'Teach again': 'Enseigner de nouveau',
  'Make a copy for the next class. Choose what to reset and keep the original lesson.':
    'Faites une copie pour le prochain groupe. Choisissez ce qui sera remis à zéro et gardez la leçon d’origine.',
  // Try a tool
  'Try a tool': 'Essayer un outil',
  'Tap to open one now. Save your favourites in My stacks.': 'Touchez un outil pour l’ouvrir. Gardez vos favoris dans Mes piles.',
  'See all {n} tools': 'Voir les {n} outils',
  // Good to know
  'Good to know': 'Bon à savoir',
  'Free to use': 'Gratuit',
  'Teach a whole lesson without an account.': 'Donnez toute une leçon sans créer de compte.',
  'Saved in your browser': 'Enregistré dans votre navigateur',
  'Download a backup before clearing your browser data.':
    'Téléchargez une sauvegarde avant d’effacer les données de votre navigateur.',
  'Offline lessons': 'Leçons hors ligne',
  'Open your files before going offline. Websites and streaming need internet.':
    'Ouvrez vos fichiers avant de passer hors ligne. Les sites Web et la diffusion en continu exigent une connexion Internet.',
  'Open source': 'Code source ouvert',
  'Schools can run their own server to sync and share lessons.':
    'Les écoles peuvent installer leur propre serveur pour synchroniser et partager des leçons.',
  // The closing band
  'Try a sample lesson': 'Essayez une leçon modèle',
  'Choose one of six starters or make your own.': 'Choisissez l’une des six leçons de départ ou créez la vôtre.',
  // Footer
  Terms: 'Conditions d’utilisation',
  Credits: 'Crédits',
  About: 'À propos',
  "What's new": 'Nouveautés',
  'Source code': 'Code source',
  More: 'Plus de liens',
  'Free and open source.': 'Gratuit et à code source ouvert.',
};

/**
 * The words for a page in its language. `context` tells apart an English word that French
 * says two ways, e.g. "saved" for screens (enregistrés) and for stacks (enregistrées).
 */
export function tr(lang, english, context) {
  if (lang !== FR) return english;
  const french = (context && fr[`${english}|${context}`]) ?? fr[english] ?? phrases[english];
  if (french === undefined) throw new Error(`No French for "${english}" (apps/site/src/i18n.js)`);
  return french;
}

/** A link into the app that opens it in the page's language (the app reads ?lang=). */
export function inLang(href, lang) {
  return lang === FR ? `${href}${href.includes('?') ? '&' : '?'}lang=${FR}` : href;
}
