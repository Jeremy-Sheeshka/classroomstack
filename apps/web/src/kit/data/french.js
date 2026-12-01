// French word sets for core French and immersion classes, in the French used in Canada (les mitaines,
// les souliers, le chandail). Each word: the French (with its article), the English, and a picture (an
// emoji or a colour). Teachers can add their own set: "le chat | the cat | 🐱" per line.
const w = (fr, en, pic = '') => ({ fr, en, pic });
export const SETS = {
  couleurs: [w('rouge', 'red', '#D7261B'), w('orange', 'orange', '#F28C28'), w('jaune', 'yellow', '#F5CB0C'), w('vert', 'green', '#12A05A'), w('bleu', 'blue', '#2B5CE6'), w('violet', 'purple', '#7B4FBF'), w('rose', 'pink', '#E995C0'), w('brun', 'brown', '#7A4E2D'), w('noir', 'black', '#131722'), w('blanc', 'white', '#FFFFFF'), w('gris', 'grey', '#9AA4B6')],
  nombres: ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf', 'vingt'].map((fr, n) => w(fr, String(n), String(n))),
  jours: [w('lundi', 'Monday', '1'), w('mardi', 'Tuesday', '2'), w('mercredi', 'Wednesday', '3'), w('jeudi', 'Thursday', '4'), w('vendredi', 'Friday', '5'), w('samedi', 'Saturday', '6'), w('dimanche', 'Sunday', '7')],
  mois: [w('janvier', 'January', '❄️'), w('février', 'February', '💌'), w('mars', 'March', '🌱'), w('avril', 'April', '🌧️'), w('mai', 'May', '🌷'), w('juin', 'June', '🎒'), w('juillet', 'July', '☀️'), w('août', 'August', '🏖️'), w('septembre', 'September', '🍎'), w('octobre', 'October', '🎃'), w('novembre', 'November', '🍂'), w('décembre', 'December', '⛄')],
  animaux: [w('le chat', 'the cat', '🐱'), w('le chien', 'the dog', '🐶'), w('le poisson', 'the fish', '🐟'), w("l'oiseau", 'the bird', '🐦'), w('le lapin', 'the rabbit', '🐰'), w('le cheval', 'the horse', '🐴'), w('la vache', 'the cow', '🐮'), w('le cochon', 'the pig', '🐷'), w("l'ours", 'the bear', '🐻'), w('le cerf', 'the deer', '🦌'), w('la baleine', 'the whale', '🐋'), w('le loup', 'the wolf', '🐺')],
  meteo: [w('Il fait soleil.', "It's sunny.", '☀️'), w('Il pleut.', "It's raining.", '🌧️'), w('Il neige.', "It's snowing.", '❄️'), w('Il fait du vent.', "It's windy.", '💨'), w('Il fait chaud.', "It's hot.", '🥵'), w('Il fait froid.', "It's cold.", '🥶'), w('Il y a des nuages.', "It's cloudy.", '☁️'), w("Il y a de l'orage.", "It's stormy.", '⛈️')],
  salutations: [w('Bonjour!', 'Hello!', '👋'), w('Salut!', 'Hi!', '🙂'), w('Au revoir!', 'Goodbye!', '👋'), w('Merci!', 'Thank you!', '🙏'), w("S'il te plaît.", 'Please.', '🤲'), w('De rien.', "You're welcome.", '😊'), w('Comment ça va?', 'How are you?', '❓'), w('Ça va bien!', "I'm fine!", '👍'), w('Bonne journée!', 'Have a good day!', '🌞'), w('Bonne nuit!', 'Good night!', '🌙'), w('Excuse-moi.', 'Excuse me.', '🙋')],
  classe: [w('le crayon', 'the pencil', '✏️'), w('le stylo', 'the pen', '🖊️'), w('le livre', 'the book', '📕'), w('le cahier', 'the notebook', '📓'), w('la règle', 'the ruler', '📏'), w('les ciseaux', 'the scissors', '✂️'), w('le sac à dos', 'the backpack', '🎒'), w("l'ordinateur", 'the computer', '💻'), w('la chaise', 'the chair', '🪑'), w('la calculatrice', 'the calculator', '🧮')],
  famille: [w('la mère', 'the mother', '👩'), w('le père', 'the father', '👨'), w('la sœur', 'the sister', '👧'), w('le frère', 'the brother', '👦'), w('la grand-mère', 'the grandmother', '👵'), w('le grand-père', 'the grandfather', '👴'), w('le bébé', 'the baby', '👶')],
  vetements: [w('le chandail', 'the sweater', '👕'), w('le pantalon', 'the pants', '👖'), w('la robe', 'the dress', '👗'), w('le manteau', 'the coat', '🧥'), w('les mitaines', 'the mittens', '🧤'), w('le foulard', 'the scarf', '🧣'), w('la casquette', 'the cap', '🧢'), w('les bas', 'the socks', '🧦'), w('les bottes', 'the boots', '🥾'), w('les souliers', 'the shoes', '👟')],
};
export const SET_IDS = Object.keys(SETS);
export const isColour = (pic) => /^#[0-9a-f]{6}$/i.test(pic);

/** The teacher's own words: "le chat | the cat | 🐱" per line. */
export function parseWords(text) {
  const seen = new Set(), out = [];
  for (const raw of String(text || '').split(/\r?\n/)) {
    const [fr = '', en = '', pic = ''] = raw.split('|').map((x) => x.trim());
    if (!fr || seen.has(fr.toLowerCase())) continue;
    seen.add(fr.toLowerCase());
    out.push(w(fr.slice(0, 80), en.slice(0, 80), pic.slice(0, 16)));
  }
  return out.slice(0, 60);
}

/** Four choices (the answer and three others from the same set), in a random order. */
export function choicesFor(words, answer, rng = Math.random) {
  const others = words.filter((x) => x.fr !== answer.fr);
  for (let i = others.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [others[i], others[j]] = [others[j], others[i]]; }
  const pick = [answer, ...others.slice(0, 3)];
  for (let i = pick.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [pick[i], pick[j]] = [pick[j], pick[i]]; }
  return pick;
}
