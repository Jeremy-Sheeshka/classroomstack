// Français (Canada). Reviewed by: (not yet; see progress.md W3-23). Keys mirror en-CA.js.
export default {
 "numberGrid": {
  "make": "Obtenir", "targetLabel": "Le nombre à obtenir",
  "play": "Glissez sur des nombres voisins pour l’obtenir : additionnez, soustrayez, multipliez ou divisez en chemin. Chaque nombre sert une fois par façon.",
  "board": "Grille de nombres : obtenir {n}",
  "found": "Façons d’obtenir {n}", "foundCount": { "one": "{n} façon", "other": "{n} façons" }, "none": "Les façons d’obtenir {n} trouvées par la classe s’affichent ici.",
  "notTarget": "{numbers} ne donnent pas {n}.", "already": "{way} est déjà dans la liste.", "tooShort": "Il faut au moins deux nombres.",
  "notOnGrid": "{numbers} ne sont pas voisins dans la grille.", "removeWay": "Retirer {way}",
  "typeLabel": "Les nombres d’une façon trouvée par la classe, dans l’ordre", "typePlaceholder": "Ou tapez les nombres : 2 1 7", "add": "Ajouter",
  "deal": "Nouveaux nombres",
  "left": { "one": "{n} façon à trouver avec 2 ou 3 nombres", "other": "{n} façons à trouver avec 2 ou 3 nombres" }, "allFound": "Toutes les façons avec 2 ou 3 nombres sont trouvées!",
  "timesUp": { "one": "Temps écoulé! La classe a trouvé {n} façon d’obtenir {target}.", "other": "Temps écoulé! La classe a trouvé {n} façons d’obtenir {target}." },
  "newBest": "Un nouveau record pour la classe!",
  "best": { "one": "Record de la classe pour {target} en {m} min : {n} façon", "other": "Record de la classe pour {target} en {m} min : {n} façons" }
 },
 "letterGrid": {
  "board": "Grille de lettres", "play": "Glissez d’une lettre voisine à l’autre pour former un mot. Utilisez chaque case une seule fois par mot.",
  "shuffle": "Mélanger les lettres", "start": "Démarrer le minuteur ({m} min)", "pause": "Mettre en pause", "resume": "Reprendre le minuteur",
  "round": "Partie", "minutes": "{m} min",
  "timesUp": { "one": "Temps écoulé! La classe a trouvé {n} mot.", "other": "Temps écoulé! La classe a trouvé {n} mots." },
  "newBest": "Un nouveau record pour la classe!",
  "best": { "one": "Record de la classe en {m} min : {n} mot", "other": "Record de la classe en {m} min : {n} mots" },
  "wordLabel": "Un mot trouvé par la classe", "wordPlaceholder": "Ou tapez un mot", "addWord": "Ajouter",
  "found": "Mots trouvés", "foundCount": { "one": "{n} mot", "other": "{n} mots" }, "none": "Les mots trouvés par la classe s’affichent ici.",
  "tooShort": "Un mot doit avoir au moins 3 lettres.", "notOnGrid": "{word} n’est pas dans la grille.", "already": "{word} est déjà dans la liste.",
  "removeWord": "Retirer {word}",
  "left": { "one": "{n} mot à trouver", "other": "{n} mots à trouver" }, "allFound": "Tous les mots sont trouvés!",
  "notListed": "{word} n’est pas dans la liste de mots de l’outil : le compte ne change pas."
 },
 "common": {
  "cancel": "Annuler",
  "clear": "Effacer",
  "save": "Enregistrer",
  "reset": "Réinitialiser",
  "newGame": "Nouvelle partie",
  "edit": "Modifier",
  "undo": "Annuler",
  "redo": "Rétablir",
  "onePerLine": "Un nom par ligne",
  "namesLabel": "Noms, un par ligne",
  "saveNames": "Enregistrer les noms",
  "whoInClass": "Qui est dans cette classe?",
  "addStudents": "Ajouter des élèves",
  "names": "Noms",
  "mode": "Mode",
  "show": "Afficher",
  "pasteLink": "Coller un lien",
  "time": "{h} h {m}"
 },
 "quizGame": {
  "title": "Quiz de classe",
  "count": {
   "one": "{n} question",
   "other": "{n} questions"
  },
  "discuss": "Discuter ensemble",
  "compete": "Défi chronométré",
  "devices": { "one": "{n} appareil connecté", "other": "{n} appareils connectés" },
  "discussionHelp": "Participez sur un appareil ou discutez de vive voix. Le personnel enseignant choisit quand afficher les réponses.",
  "reveal": "Afficher les réponses",
  "finish": "Terminer la discussion",
  "revisit": "Revoir les questions",
  "closeRoom": "Fermer la séance",
  "edit": "Modifier les questions",
  "write": "Vos questions, une par ligne",
  "writeHelp": "Question | la bonne réponse | jusqu'à trois mauvaises réponses. Les réponses sont mélangées dans la partie.",
  "seconds": "Secondes par question du défi",
  "needsServer": "Les élèves jouent sur leurs propres appareils avec un serveur Classroom Stack : celui de votre école ou le mode réseau de classe sur votre portable.",
  "joined": {
   "one": "{n} joueur",
   "other": "{n} joueurs"
  },
  "waiting": "En attente de joueurs…",
  "go": "Commencer",
  "end": "Terminer la partie",
  "of": "Question {n} sur {total}",
  "answered": {
   "one": "{n} sur {total} a répondu",
   "other": "{n} sur {total} ont répondu"
  },
  "showAnswer": "Montrer la réponse",
  "leaders": "Les cinq premiers",
  "next": "Question suivante",
  "winners": "Voir les gagnants",
  "podium": "Les gagnants",
  "again": "Rejouer",
  "starter": [
   "Combien font 7 × 8? | 56 | 54 | 64 | 48",
   "Quel océan borde la côte ouest du Canada? | Pacifique | Atlantique | Arctique | Indien",
   "Lequel est un mammifère? | La baleine | Le saumon | L'aigle | La grenouille",
   "Combien font les 3/4 de 20? | 15 | 12 | 16 | 10",
   "Quel mot est un verbe? | Sauter | Heureux | Table | Vite",
   "Combien de côtés a un hexagone? | 6 | 5 | 8 | 7",
   "Quelle est la capitale du Canada? | Ottawa | Toronto | Montréal | Vancouver"
  ]
 },
 "calculator": {
  "keys": "Calculatrice : vous pouvez aussi taper le calcul",
  "clear": "AC",
  "clearAll": "Effacer",
  "back": "Effacer le dernier",
  "equals": "Égale",
  "divide": "Divisé par",
  "times": "Fois",
  "minus": "Moins",
  "plus": "Plus",
  "percent": "Pour cent",
  "point": "Virgule",
  "showAnswer": "Montrer la réponse",
  "hide": "Cacher la réponse",
  "history": "Les derniers calculs"
 },
 "thermometer": {
  "scale": "Échelle",
  "marks": "Repères",
  "label": "Température : glissez la ligne rouge, ou utilisez les flèches",
  "freezes": "L'eau gèle",
  "room": "Pièce chaude",
  "body": "Corps humain",
  "boils": "L'eau bout",
  "colder": "Plus froid",
  "warmer": "Plus chaud",
  "show": "Montrer la température",
  "hide": "Cacher la température",
  "random": "Au hasard"
 },
 "measuringCup": {
  "size": "Taille",
  "litres": "Aussi en litres",
  "label": "Quantité : glissez l'eau, ou utilisez les flèches",
  "less": "Moins",
  "more": "Plus",
  "show": "Montrer la quantité",
  "hide": "Cacher la quantité",
  "random": "Au hasard"
 },
 "metric": {
  "kind": "Ce qu'on mesure",
  "length": "Longueur",
  "mass": "Masse",
  "capacity": "Capacité",
  "value": "Quantité",
  "unit": "Unité",
  "hide": "Cacher les réponses",
  "notANumber": "Tapez un nombre, comme 2,5",
  "chart": "Tableau des unités"
 },
 "numberBonds": {
  "two": "Deux parties",
  "three": "Trois parties",
  "within": "Nombres jusqu'à",
  "upTo": "Jusqu'à {n}",
  "fresh": "Nouveau lien",
  "label": "Lien entre les nombres : touchez un cercle pour le cacher ou le montrer",
  "whole": "Le tout",
  "part": "Partie {n}",
  "hiddenOne": "{what} : caché",
  "value": "{what} : {n}",
  "less": "Partie {n} : un de moins",
  "more": "Partie {n} : un de plus"
 },
 "randomNumber": {
  "called": "Nombres tirés", "marked": "{n} tiré",
  "from": "De",
  "to": "à",
  "noRepeats": "Sans répétition",
  "pick": "Choisir un nombre",
  "reset": "Recommencer",
  "left": {
   "one": "{n} nombre restant",
   "other": "{n} nombres restants"
  },
  "allDone": "Tous les nombres sont sortis. Recommencer?",
  "past": "Nombres précédents"
 },
 "cover": {
  "reveal": "Montrer ce qu'il y a sous {label}",
  "hidden": "le cache",
  "tap": "Touchez pour montrer",
  "again": "Le cacher de nouveau"
 },
 "flipTiles": {
  "sample": [
   "épaulard",
   "traversier",
   "port",
   "cèdre",
   "saumon",
   "aigle",
   "varech",
   "héron",
   "marée"
  ],
  "help": "Une tuile par ligne. Écrivez « recto | verso », ou seulement le verso : les tuiles sont alors numérotées.",
  "tiles": "Tuiles, une par ligne",
  "tile": "Tuile {n} : touchez pour la retourner",
  "showAll": "Toutes les retourner",
  "hideAll": "Toutes les cacher",
  "shuffle": "Mélanger",
  "edit": "Modifier les tuiles"
 },
 "readAloud": {
  "sample": "Le traversier quitte le port au lever du soleil. Les goélands crient au-dessus de l'eau, et un héron attend sur le quai.",
  "textLabel": "Texte à lire à voix haute",
  "fromHere": "Lire à partir d'ici",
  "noVoice": "Cet ordinateur n'a pas de voix pour cette langue. Ajoutez-en une dans ses paramètres (voix, ou synthèse vocale).",
  "read": "Lire à voix haute",
  "pause": "Pause",
  "resume": "Continuer",
  "stop": "Arrêter",
  "speed": "Vitesse",
  "slow": "Lente",
  "normal": "Normale",
  "fast": "Rapide",
  "language": "Langue",
  "auto": "Comme l'application",
  "edit": "Modifier le texte"
 },
 "wordCloud": {
  "sampleQuestion": "Un mot sur aujourd'hui",
  "questionLabel": "La question",
  "cloud": "Nuage de mots : touchez un mot pour le retirer",
  "add": "Ajoutez des mots, séparés par des virgules",
  "addLabel": "Mots à ajouter, séparés par des virgules",
  "addBtn": "Ajouter",
  "goLive": "Les élèves envoient des mots",
  "end": "Terminer",
  "clear": "Vider le nuage",
  "showHidden": {
   "one": "Montrer {n} mot retiré",
   "other": "Montrer les {n} mots retirés"
  },
  "hideWord": "Retirer « {word} »",
  "empty": "Pas encore de mots. Tapez-en ci-dessous, ou laissez les élèves envoyer les leurs.",
  "count": {
   "one": "{n} élève a envoyé des mots",
   "other": "{n} élèves ont envoyé des mots"
  }
 },
 "hallPass": {
  "empty": "Ajoutez la liste de votre classe pour donner des laissez-passer.",
  "goingTo": "Destination",
  "places": {
   "washroom": "Toilettes",
   "water": "Abreuvoir",
   "office": "Secrétariat",
   "library": "Bibliothèque"
  },
  "atATime": "Combien peuvent sortir à la fois",
  "max": {
   "one": "{n} élève à la fois",
   "other": "{n} élèves à la fois"
  },
  "outNow": "Hors de la classe",
  "back": "De retour",
  "noneOut": "Tout le monde est dans la classe.",
  "wait": "Attends que quelqu'un revienne.",
  "tapToLeave": "Touchez un nom quand cet élève sort",
  "leaves": "{name} sort",
  "showCounts": "Montrer les sorties d'aujourd'hui",
  "hideCounts": "Cacher les sorties d'aujourd'hui"
 },
 "dismissal": {
  "sampleGroups": [
   "🚌 Autobus",
   "🚶 À pied",
   "🚗 On vient me chercher",
   "🏫 Service de garde"
  ],
  "notSet": "Pas choisi",
  "empty": "Ajoutez la liste de votre classe pour organiser le départ.",
  "ways": "Façons de rentrer, une par ligne",
  "whoGoes": "Qui rentre de quelle façon",
  "wayFor": "Comment {name} rentre",
  "done": "Terminé",
  "left": {
   "one": "{n} reste",
   "other": "{n} restent"
  },
  "here": "Arrivé!",
  "call": "Appeler",
  "leaves": "Départ de {name}",
  "gone": "{n} sur {total} partis",
  "reset": "Recommencer",
  "setUp": "Organiser"
 },
 "learningGoals": {
  "sampleGoal": "comparer des fractions qui ont le même numérateur",
  "sampleCriteria": [
   "Je peux dire quelle fraction est la plus grande, et pourquoi",
   "Je peux le montrer avec des bandes de fractions",
   "Je peux l'expliquer à un ou une partenaire"
  ],
  "weAre": "Nous apprenons à",
  "iCan": "Je peux",
  "help": "L'intention sur la première ligne, puis un critère de réussite (« Je peux… ») sur chaque ligne suivante.",
  "editLabel": "L'intention et les critères de réussite",
  "progress": "{n} sur {total} cochés",
  "untick": "Tout décocher",
  "edit": "Modifier"
 },
 "rubric": {
  "sampleTitle": "Notre écriture",
  "levels": [
   "Émergente",
   "En voie d'acquisition",
   "Acquise",
   "Approfondie"
  ],
  "sampleRows": [
   "Idées | Mon idée n'est pas encore claire. | Mon idée principale est claire. | Mon idée est claire, avec des détails. | Mon idée est claire, détaillée et bien à moi.",
   "Organisation | Mon texte saute d'une chose à l'autre. | Mon texte a un début et une fin. | Mon texte suit un ordre : un début, un milieu et une fin. | Mon texte est fluide et captive le lecteur.",
   "Conventions | Beaucoup d'erreurs le rendent difficile à lire. | Quelques erreurs, mais il se lit. | Peu d'erreurs : majuscules, points et orthographe presque toujours justes. | Presque aucune erreur, même aux endroits difficiles."
  ],
  "help": "Le titre sur la première ligne, les niveaux sur la deuxième (séparés par |), puis un critère par ligne : son nom, puis à quoi ressemble chaque niveau, séparés par |.",
  "editLabel": "La grille en texte",
  "cell": "{criterion}, {level} : {text}",
  "clear": "Effacer les marques",
  "edit": "Modifier"
 },
 "fourCorners": {
  "sampleQuestion": "Quelle est la meilleure saison?",
  "sampleAnswers": [
   "Le printemps",
   "L'été",
   "L'automne",
   "L'hiver"
  ],
  "help": "La question sur la première ligne, puis les quatre réponses (A, B, C et D), une par ligne.",
  "editLabel": "La question et les quatre réponses",
  "talk": "Discutez dans votre coin!",
  "called": "Le coin {c}!",
  "pick": "Tout le monde, choisissez un coin…",
  "opinion": "Question",
  "game": "Jeu",
  "move": "Bougez!",
  "seconds": "Temps pour bouger",
  "secondsN": "{n} s",
  "edit": "Modifier",
  "call": "Tirer un coin",
  "round": "Tour {n}",
  "newGame": "Nouvelle partie"
 },
 "stickyNotes": {
  "sample": [
   "Des idées pour le jardin de la classe",
   "Se renseigner sur la sortie",
   "Livres de bibliothèque à rendre vendredi"
  ],
  "note": "Note {n}",
  "move": "Note {n} : glissez-la, ou utilisez les flèches",
  "colour": "Note {n} : une autre couleur",
  "remove": "Note {n} : la retirer",
  "text": "Note {n}",
  "placeholder": "Écrivez ici…",
  "empty": "Pas encore de notes. Ajoutez-en une en bas.",
  "add": "Note",
  "tidy": "Les ranger"
 },
 "venn": {
  "sampleTitles": [
   "Chats",
   "Chiens",
   "Oiseaux"
  ],
  "sampleItems": [
   "poils",
   "queue",
   "ronronne",
   "aboie",
   "domestiques",
   "moustaches"
  ],
  "outside": "hors des cercles",
  "circleName": "Nom du cercle {n}",
  "item": "{text}, {where} : glissez-le, ou utilisez les flèches",
  "both": {
   "one": "{n} dans plus d'un cercle",
   "other": "{n} dans plus d'un cercle"
  },
  "add": "Ajoutez des mots, séparés par des virgules",
  "addLabel": "Mots à ajouter, séparés par des virgules",
  "addBtn": "Ajouter",
  "twoCircles": "Deux cercles",
  "threeCircles": "Trois cercles"
 },
 "crossword": {
  "sample": [
   "ÉPAULARD | Une baleine noire et blanche",
   "TRAVERSIER | Un bateau qui transporte des voitures et des gens",
   "PORT | Où les bateaux s'amarrent",
   "CÈDRE | Un grand arbre toujours vert",
   "SAUMON | Un poisson qui remonte la rivière",
   "AIGLE | Un grand oiseau à la tête blanche"
  ],
  "title": "Mots croisés",
  "help": "Un mot par ligne, puis sa définition : mot | définition.",
  "wordsLabel": "Mots et définitions, un par ligne",
  "square": "Rangée {r}, case {c}",
  "across": "Horizontalement",
  "down": "Verticalement",
  "answers": "Réponses",
  "unplaced": "Pas pu être placés : {words}",
  "solved": "Réussi!",
  "check": "Vérifier",
  "revealWord": "Montrer ce mot",
  "revealAll": "Tout montrer",
  "print": "Imprimer",
  "edit": "Modifier"
 },
 "codeLock": {
  "sampleMessage": "Bravo! Le prochain indice est sous l'horloge.",
  "keys": "Cadenas à code : vous pouvez aussi taper le code",
  "code": "Le code",
  "codeHelp": "Jusqu'à 8 chiffres, ou jusqu'à 8 lettres.",
  "message": "Le message quand il s'ouvre",
  "lockAgain": "Le refermer",
  "entered": "{n} sur {total} entrés",
  "back": "Effacer le dernier",
  "open": "Ouvrir",
  "tries": {
   "one": "{n} essai",
   "other": "{n} essais"
  },
  "set": "Régler le cadenas"
 },
 "hotPotato": {
  "pass": "Passe-la!",
  "stop": "Stop! Qui l'a?",
  "ready": "Prêts à la passer?",
  "again": "Encore",
  "start": "Lancer la musique",
  "stopNow": "Arrêter maintenant",
  "between": "S'arrête entre",
  "shortest": "Temps le plus court",
  "longest": "Temps le plus long",
  "and": "et",
  "seconds": "secondes",
  "rounds": {
   "one": "{n} tour",
   "other": "{n} tours"
  }
 },
 "reactionTimer": {
  "keys": "Temps de réaction : la barre d'espace lance la partie et sert à toucher",
  "ready": "Prêts?",
  "wait": "Attends le vert…",
  "go": "Touche!",
  "early": "Trop tôt!",
  "time": "{n} ms",
  "who": "À qui le tour?",
  "start": "Commencer",
  "again": "Encore",
  "fastest": "Les plus rapides",
  "someone": "Quelqu'un",
  "ms": "{n} ms",
  "record": "Le plus rapide jusqu'ici!"
 },
 "birthdayCake": {
  "name": "Nom",
  "candles": "Bougies",
  "cake": {
   "one": "Gâteau d'anniversaire avec {n} bougie allumée",
   "other": "Gâteau d'anniversaire avec {n} bougies allumées"
  },
  "blowOne": "Souffler la bougie {n}",
  "happyName": "Bonne fête, {name}!",
  "happy": "Bonne fête!",
  "blow": "Souffler",
  "stopListening": "Arrêter d'écouter",
  "relight": "Les rallumer",
  "sing": "Chanter",
  "denied": "Le micro est bloqué : touchez plutôt les flammes.",
  "noMic": "Pas de micro ici : touchez plutôt les flammes."
 },
 "poster": {
  "title": "Affiche",
  "intro": "Choisissez une image à agrandir sur plusieurs feuilles : une affiche pour le mur.",
  "size": "{w} × {h} cm",
  "summary": {
   "one": "1 feuille, environ {size}",
   "other": "{across} × {down} feuilles, environ {size}"
  },
  "blurry": "Cette image est petite pour une affiche aussi grande : elle aura l'air pixelisée. Essayez moins de feuilles, ou une plus grande image.",
  "across": "Feuilles en largeur",
  "paper": "Papier",
  "letter": "Lettre",
  "sheets": "Feuilles",
  "upright": "Portrait",
  "sideways": "Paysage",
  "overlap": "Bords qui se chevauchent, pour coller",
  "print": {
   "one": "Imprimer {n} feuille",
   "other": "Imprimer {n} feuilles"
  },
  "sheetName": "Feuille {name} : colonne {col}, rangée {row}",
  "guideTitle": "Votre affiche : {across} × {down} feuilles, environ {size}",
  "guideSteps": [
   "Imprimez à la taille réelle (100 %), et non « Ajuster à la page ».",
   "Laissez la feuille A1 telle quelle. Sur toutes les autres, coupez la marge blanche à gauche et en haut, le long des lignes en tirets.",
   "Placez les feuilles dans l'ordre, A1 en haut à gauche. Glissez chacune sur sa voisine jusqu'à ce que l'image se raccorde, son bord sur la ligne en pointillé.",
   "Collez-les ensemble avec du ruban adhésif, par derrière."
  ],
  "guideStepsEdge": [
   "Imprimez à la taille réelle (100 %), et non « Ajuster à la page ».",
   "Coupez les marges blanches de chaque feuille, le long des lignes en tirets.",
   "Placez les feuilles dans l'ordre, A1 en haut à gauche, bord à bord.",
   "Collez-les ensemble avec du ruban adhésif, par derrière."
  ]
 },
 "bubbles": {
  "sample": "Bon retour!",
  "empty": "Tapez un mot ou deux ci-dessous.",
  "words": "Mots",
  "look": "Style",
  "looks": {
   "colourIn": "Blanc, à colorier",
   "rainbow": "Arc-en-ciel",
   "blue": "Bleu",
   "pink": "Rose",
   "green": "Vert",
   "purple": "Violet"
  },
  "gettingReady": "Préparation de vos lettres bulles…"
 },
 "certificates": {
  "defaultTitle": "Certificat de réussite",
  "lead": "Ce certificat est remis à",
  "placeholderName": "Nom de l'élève",
  "dateLabel": "Date",
  "signLabel": "Signature",
  "sampleAwards": [
   "Super lecteur ou lectrice | pour avoir lu chaque jour",
   "Prix de la gentillesse | pour avoir toujours aidé les autres",
   "Travail acharné | pour n'avoir jamais abandonné",
   "As des maths | pour sa superbe résolution de problèmes",
   "Belle écoute | pour avoir écouté et appris",
   "Beaux progrès | pour avoir tant grandi ce trimestre",
   "Esprit d'équipe | pour avoir fait ressortir le meilleur de chacun",
   "Esprit créatif | pour de grandes idées"
  ],
  "for": "Certificat pour {name}",
  "previous": "Élève précédent",
  "next": "Élève suivant",
  "student": "Élève",
  "award": "Prix",
  "awardFor": "Prix pour {name}",
  "none": "Pas de certificat",
  "awardIt": "Le remettre",
  "printOne": "Imprimer celui-ci",
  "printAll": "Tout imprimer ({n})",
  "setUp": "Préparer",
  "title": "Titre",
  "design": "Style",
  "designs": {
   "classic": "Classique",
   "stars": "Étoiles",
   "ribbons": "Rubans",
   "confetti": "Confettis"
  },
  "colour": "Couleur",
  "colourN": "Couleur {n}",
  "awards": "Prix",
  "awardsHelp": "Un par ligne : le prix, puis | et pourquoi, si vous voulez.",
  "signedBy": "Signé par",
  "yourName": "Votre nom",
  "date": "Date (vide : aujourd'hui)",
  "whoGets": "Qui reçoit quoi",
  "sameForAll": "Le même prix pour tout le monde :",
  "eachOwn": "En choisir un pour chaque élève",
  "done": "Terminé"
 },
 "steps": {
  "sampleTitle": "23 × 4, étape par étape",
  "sample": [
   "Sépare 23 en dizaines et en unités : 20 et 3.",
   "Multiplie les dizaines : 20 × 4 = 80.",
   "Multiplie les unités : 3 × 4 = 12.",
   "Additionne les deux : 80 + 12 = 92.",
   "Donc 23 × 4 = 92! 🎉"
  ],
  "keys": "Étape par étape : touchez les étapes, ou utilisez les flèches, pour montrer la suivante",
  "count": "{n} sur {total}",
  "back": "Revenir d'une étape",
  "next": "Suivant",
  "all": "Tout montrer",
  "again": "Recommencer",
  "readAloud": "Lire chaque étape à voix haute",
  "titleLabel": "Titre",
  "look": "Style",
  "looks": {
   "steps": "Étapes numérotées",
   "story": "Une histoire en bulles"
  },
  "linesLabel": "Étapes, une par ligne",
  "help": "Une étape par ligne. Pour une histoire, commencez chaque ligne par qui parle, comme 🦊 Renard : Bonjour! Pour une animation ou une simulation, collez son lien dans l'outil Page intégrée."
 },
 "getToKnow": {
  "activity": "Activité",
  "standUp": "Debout, assis",
  "findSomeone": "Trouve quelqu'un qui",
  "twoTruths": "Deux vérités et un mensonge",
  "commonGround": "Points communs",
  "speedFriends": "Amis express",
  "emoji": "Présentations en émojis",
  "hotSeat": "La chaise chaude",
  "snowball": "Bataille de boules de neige",
  "speedFriendsHow": "Discutez-en avec un ou une partenaire. Quand le temps est écoulé, changez de partenaire pour la question suivante.",
  "emojiHow": "Dessinez-les sur un papillon adhésif ou dites-les à voix haute : la classe devine pourquoi.",
  "next": "Suivant",
  "print": "Imprimer la grille",
  "nameLine": "Nom :",
  "timeUp": "Le temps est écoulé!",
  "startTimer": {
   "one": "{n} minute",
   "other": "{n} minutes"
  },
  "standUpPrompts": [
   "Lève-toi si tu as un animal.",
   "Lève-toi si tu es né ou née dans une autre province.",
   "Lève-toi si tu aimes les journées de neige.",
   "Lève-toi si tu joues d'un instrument.",
   "Lève-toi si tu as déjà pris le traversier.",
   "Lève-toi si la pizza est ton plat préféré.",
   "Lève-toi si tu as un petit frère ou une petite sœur.",
   "Lève-toi si tu aimes dessiner.",
   "Lève-toi si tu sais siffler.",
   "Lève-toi si tu as déjà vu une baleine.",
   "Lève-toi si tu aimes lire avant de dormir.",
   "Lève-toi si tu parles plus d'une langue.",
   "Lève-toi si tu fais un sport après l'école.",
   "Lève-toi si tu aimes les jours de pluie.",
   "Lève-toi si tu as perdu une dent cette année.",
   "Lève-toi si tu aimerais visiter la lune."
  ],
  "findSomeonePrompts": [
   "…a un animal",
   "…est né ou née dans une autre province",
   "…joue d'un instrument",
   "…a déjà pris le traversier",
   "…parle deux langues",
   "…aime dessiner",
   "…sait siffler",
   "…a déjà vu une baleine",
   "…fait un sport",
   "…fête son anniversaire ce mois-ci",
   "…aime le même livre que toi",
   "…a la même couleur préférée que toi",
   "…a déjà fait du camping",
   "…sait faire la roue",
   "…a plus de deux frères et sœurs",
   "…aime les légumes"
  ],
  "twoTruthsPrompts": [
   "Pense à deux choses vraies sur toi, et une qui ne l'est pas.",
   "Dis les trois, dans n'importe quel ordre.",
   "Tout le monde devine laquelle n'est pas vraie.",
   "Dis-le! Puis c'est au tour de la personne suivante."
  ],
  "commonGroundPrompts": [
   "Trouve un ou une partenaire que tu connais encore peu.",
   "Trouvez trois choses que vous avez en commun.",
   "Pensez plus loin que ce qui se voit : nourriture, jeux, endroits, famille.",
   "Partagez une de vos trois choses avec la classe."
  ],
  "speedFriendsPrompts": [
   "Quelle est la meilleure collation?",
   "Que ferais-tu d'un après-midi entièrement libre?",
   "À quel jeu es-tu vraiment bon ou bonne?",
   "Si tu pouvais avoir n'importe quel animal, lequel choisirais-tu?",
   "Qu'est-ce que tu veux apprendre cette année?",
   "Quel est ton endroit préféré en ville?",
   "L'été ou l'hiver? Pourquoi?",
   "Quel superpouvoir choisirais-tu?",
   "Quelle chanson pourrais-tu écouter toute la journée?",
   "Qu'est-ce qui t'a fait rire cette semaine?"
  ],
  "emojiPrompts": [
   "Trois émojis qui montrent ta fin de semaine.",
   "Un émoji pour ton humeur d'aujourd'hui. Pourquoi celui-là?",
   "Trois émojis qui te décrivent.",
   "Deux émojis pour ton plat préféré.",
   "Un émoji pour quelque chose dont tu es fier ou fière.",
   "Trois émojis pour un métier que tu aimerais faire un jour."
  ],
  "hotSeatPrompts": [
   "Une personne s'assoit sur la chaise chaude, à l'avant.",
   "La classe pose des questions gentilles : ses goûts, ses passe-temps, ses rêves.",
   "La personne sur la chaise chaude peut passer son tour à n'importe quelle question.",
   "Quand le temps est écoulé, on la remercie et on choisit la personne suivante."
  ],
  "snowballPrompts": [
   "Sur une feuille, écris quelque chose sur toi qui pourrait surprendre la classe. Pas de nom!",
   "Froisse-la en boule de neige.",
   "Au signal, lance-la doucement au milieu de la classe.",
   "Ramasse une boule de neige, lis-la à voix haute, et tout le monde devine à qui elle est."
  ]
 },
 "weather": {
  "skies": {
   "sunny": "Ensoleillé",
   "partly": "Soleil et nuages",
   "cloudy": "Nuageux",
   "rainy": "Pluvieux",
   "snowy": "Neigeux",
   "windy": "Venteux",
   "foggy": "Brumeux",
   "stormy": "Orageux"
  },
  "colder": "Plus froid",
  "warmer": "Plus chaud",
  "sky": "À quoi ressemble le ciel",
  "wear": {
   "cold": "un manteau chaud, une tuque et des mitaines",
   "cool": "un manteau léger",
   "mild": "un chandail",
   "warm": "un t-shirt suffit",
   "rain": "des bottes de pluie et un imperméable",
   "snow": "des bottes et un pantalon de neige",
   "sun": "un chapeau et de la crème solaire",
   "wind": "quelque chose qui se ferme bien"
  },
  "week": "Cette semaine",
  "save": "Noter la météo d'aujourd'hui",
  "saved": "Notée pour aujourd'hui"
 },
 "cubes": {
  "tray": "Cubes à ajouter",
  "add": "Ajouter un cube {colour}",
  "mat": "Le tapis",
  "inTrain": "Cube {colour}, {k} sur {n} dans son train",
  "single": "Cube {colour}",
  "hint": "Touchez une couleur pour ajouter un cube, ou glissez-la sur le tapis. Glissez un cube pour le déplacer avec le reste de son train; glissez des cubes hors du tapis pour les enlever.",
  "total": {
   "one": "{n} cube",
   "other": "{n} cubes"
  },
  "showCounts": "Compter chaque train",
  "colours": {
   "red": "rouge",
   "orange": "orange",
   "yellow": "jaune",
   "green": "vert",
   "blue": "bleu",
   "purple": "violet",
   "pink": "rose",
   "brown": "brun",
   "sky": "bleu ciel",
   "black": "noir"
  }
 },
 "labelPicture": {
  "sample": [
   "Fleur",
   "Feuille",
   "Tige",
   "Racines"
  ],
  "pin": "Repère {n}",
  "pinShown": "Repère {n} : {text}",
  "showOne": "Montrer l'étiquette {n}",
  "labels": "Étiquettes",
  "label": "Étiquette {n}",
  "remove": "Enlever le repère {n}",
  "tapToPlace": "Touchez l'image là où va le repère.",
  "editHelp": "Glissez les repères en place, et tapez leurs étiquettes.",
  "addPin": "Ajouter un repère",
  "done": "Terminé",
  "showAll": "Tout montrer",
  "hideAll": "Tout cacher",
  "edit": "Modifier"
 },
 "buzzers": {
  "where": "Où sont les buzzers",
  "screen": "Sur cet écran",
  "devices": "Sur les appareils des élèves",
  "teams": "Équipes",
  "team": "Équipe {colour}",
  "colours": {
   "red": "rouge",
   "blue": "bleue",
   "green": "verte",
   "gold": "or"
  },
  "press": "{team} appuie (touche {key})",
  "keys": "Buzzers : les touches 1 à 4 fonctionnent aussi",
  "waiting": "En attente d'un buzz…",
  "first": "Plus rapide : {team}!",
  "order": "Qui a appuyé, dans l'ordre",
  "offNow": "Les buzzers sont désactivés.",
  "players": {
   "one": "{n} personne",
   "other": "{n} personnes"
  },
  "devicesHelp": "Les élèves entrent avec le code et un nom, et appuient sur leur propre appareil. Le tableau montre qui a appuyé, dans l'ordre.",
  "goLive": "Lancer les buzzers",
  "signIn": "Les buzzers sur les appareils des élèves demandent un compte Classroom Stack sur le serveur de votre école ou le mode réseau de classe.",
  "next": "Question suivante",
  "off": "Désactiver les buzzers",
  "on": "Activer les buzzers",
  "end": "Terminer"
 },
 "activityClock": {
  "sample": [
   "Réchauffement | 5",
   "Mini-leçon | 15",
   "Travail en équipe | 20",
   "Mise en commun | 10",
   "Rangement | 5"
  ],
  "clock": "Une horloge avec les étapes de la prochaine heure",
  "now": "Maintenant : {step}",
  "left": {
   "one": "encore {n} min",
   "other": "encore {n} min"
  },
  "startsAt": "Commence à {time}",
  "notStarted": "Pas encore commencé",
  "allDone": "Tout est fait!",
  "steps": "Les étapes",
  "minutes": "{n} min",
  "startNow": "Commencer maintenant",
  "startAt": "Commencer à",
  "stop": "Arrêter",
  "edit": "Modifier",
  "help": "Une étape par ligne : quoi | minutes.",
  "stepsLabel": "Étapes, une par ligne"
 },
 "maps": {
  "eu": {"AD": "Andorre", "AL": "Albanie", "AT": "Autriche", "BA": "Bosnie-Herzégovine", "BE": "Belgique", "BG": "Bulgarie", "BY": "Bélarus", "CH": "Suisse", "CY": "Chypre", "CZ": "Tchéquie", "DE": "Allemagne", "DK": "Danemark", "EE": "Estonie", "ES": "Espagne", "FI": "Finlande", "FR": "France", "GB": "Royaume-Uni", "GR": "Grèce", "HR": "Croatie", "HU": "Hongrie", "IE": "Irlande", "IS": "Islande", "IT": "Italie", "LI": "Liechtenstein", "LT": "Lituanie", "LU": "Luxembourg", "LV": "Lettonie", "MC": "Monaco", "MD": "Moldavie", "ME": "Monténégro", "MK": "Macédoine du Nord", "MT": "Malte", "NL": "Pays-Bas", "NO": "Norvège", "PL": "Pologne", "PT": "Portugal", "RO": "Roumanie", "RS": "Serbie", "RU": "Russie", "SE": "Suède", "SI": "Slovénie", "SK": "Slovaquie", "SM": "Saint-Marin", "TR": "Türkiye", "UA": "Ukraine", "VA": "Cité du Vatican", "XK": "Kosovo"},
  "euCapitals": {"AD": "Andorre-la-Vieille", "AL": "Tirana", "AT": "Vienne", "BA": "Sarajevo", "BE": "Bruxelles", "BG": "Sofia", "BY": "Minsk", "CH": "Berne", "CY": "Nicosie", "CZ": "Prague", "DE": "Berlin", "DK": "Copenhague", "EE": "Tallinn", "ES": "Madrid", "FI": "Helsinki", "FR": "Paris", "GB": "Londres", "GR": "Athènes", "HR": "Zagreb", "HU": "Budapest", "IE": "Dublin", "IS": "Reykjavik", "IT": "Rome", "LI": "Vaduz", "LT": "Vilnius", "LU": "Luxembourg", "LV": "Riga", "MC": "Monaco", "MD": "Chișinău", "ME": "Podgorica", "MK": "Skopje", "MT": "La Valette", "NL": "Amsterdam", "NO": "Oslo", "PL": "Varsovie", "PT": "Lisbonne", "RO": "Bucarest", "RS": "Belgrade", "RU": "Moscou", "SE": "Stockholm", "SI": "Ljubljana", "SK": "Bratislava", "SM": "Saint-Marin", "TR": "Ankara", "UA": "Kyiv", "VA": "Cité du Vatican", "XK": "Pristina"},
  "seas": {"atlantic": "Océan Atlantique", "north": "Mer du Nord", "baltic": "Mer Baltique", "mediterranean": "Mer Méditerranée", "black": "Mer Noire"},
  "europeMap": "Carte de l'Europe",
  "tapCountry": "Touchez un pays.",
  "seasLabel": "Mers",
  "mode": "Que faire",
  "explore": "Explorer",
  "colour": "Colorier",
  "quiz": "Jeu-questionnaire",
  "names": "Noms",
  "short": "Abrégés",
  "full": "Au long",
  "none": "Aucun",
  "capitalsLabel": "Capitales",
  "tapToLearn": "Touchez une province ou un territoire.",
  "capitalOf": "capitale : {city}",
  "useColour": "Couleur {c}",
  "eraser": "Gomme",
  "clear": "Effacer les couleurs",
  "find": "Trouve : {name}",
  "findCapital": "{city} est la capitale de quelle province ou de quel territoire?",
  "score": {
   "one": "{right} bonne réponse sur {asked}",
   "other": "{right} bonnes réponses sur {asked}"
  },
  "allDone": "Terminé! {right} sur {asked} du premier coup.",
  "again": "Recommencer",
  "kind": "Questions sur",
  "kindNames": "Les provinces et territoires",
  "kindCapitals": "Les capitales",
  "region": "Endroit {n}",
  "canadaMap": "Carte du Canada",
  "worldMap": "Carte du monde",
  "water": "Les océans",
  "tapWorld": "Touchez un continent ou un océan.",
  "kindContinents": "Les continents",
  "kindOceans": "Les océans",
  "kindBoth": "Les deux",
  "compassRose": "Rose des vents",
  "tapDirection": "Touchez une direction.",
  "pointTo": "Touche : {dir}.",
  "points": "Points",
  "ca": {
   "BC": "Colombie-Britannique",
   "AB": "Alberta",
   "SK": "Saskatchewan",
   "MB": "Manitoba",
   "ON": "Ontario",
   "QC": "Québec",
   "NB": "Nouveau-Brunswick",
   "NS": "Nouvelle-Écosse",
   "PE": "Île-du-Prince-Édouard",
   "NL": "Terre-Neuve-et-Labrador",
   "YT": "Yukon",
   "NT": "Territoires du Nord-Ouest",
   "NU": "Nunavut"
  },
  "caShort": {
   "BC": "C.-B.",
   "AB": "Alb.",
   "SK": "Sask.",
   "MB": "Man.",
   "ON": "Ont.",
   "QC": "Qc",
   "NB": "N.-B.",
   "NS": "N.-É.",
   "PE": "Î.-P.-É.",
   "NL": "T.-N.-L.",
   "YT": "Yn",
   "NT": "T.N.-O.",
   "NU": "Nt"
  },
  "capitals": {
   "BC": "Victoria",
   "AB": "Edmonton",
   "SK": "Regina",
   "MB": "Winnipeg",
   "ON": "Toronto",
   "QC": "Québec",
   "NB": "Fredericton",
   "NS": "Halifax",
   "PE": "Charlottetown",
   "NL": "St. John's",
   "YT": "Whitehorse",
   "NT": "Yellowknife",
   "NU": "Iqaluit",
   "CA": "Ottawa"
  },
  "world": {
   "na": "Amérique du Nord",
   "sa": "Amérique du Sud",
   "eu": "Europe",
   "af": "Afrique",
   "as": "Asie",
   "oc": "Océanie",
   "an": "Antarctique"
  },
  "oceans": {
   "pacific": "océan Pacifique",
   "atlantic": "océan Atlantique",
   "indian": "océan Indien",
   "arctic": "océan Arctique",
   "southern": "océan Austral"
  },
  "compass": {
   "N": "le nord",
   "NE": "le nord-est",
   "E": "l'est",
   "SE": "le sud-est",
   "S": "le sud",
   "SW": "le sud-ouest",
   "W": "l'ouest",
   "NW": "le nord-ouest"
  },
  "compassShort": {
   "N": "N",
   "NE": "NE",
   "E": "E",
   "SE": "SE",
   "S": "S",
   "SW": "SO",
   "W": "O",
   "NW": "NO"
  }
 },
 "rhythmBuilder": {
  "notes": "Valeurs de notes",
  "add": "Ajouter {name}",
  "takeOut": "Retirer {name}",
  "hint": "Touchez une valeur de note (ou glissez-la sur une mesure) pour l'ajouter. Touchez une note dans une mesure pour la retirer.",
  "full": "Ça n'entre pas dans les mesures : retirez une note ou ajoutez une mesure.",
  "bar": "Mesure {n} : {beats} temps sur {total}",
  "play": "Jouer",
  "stop": "Arrêter",
  "random": "Au hasard",
  "clear": "Effacer",
  "level": "Niveau",
  "time": "Temps",
  "bars": "Mesures",
  "under": "Sous les notes",
  "syllables": "Syllabes",
  "counting": "Comptage",
  "nothing": "Rien",
  "tempo": "Tempo"
 },
 "journal": {
  "topic": "Thème",
  "all": "Tous les thèmes",
  "mine": "Vos sujets",
  "today": "Le sujet du jour",
  "used": {
   "one": "{n} sur {total} utilisé",
   "other": "{n} sur {total} utilisés"
  },
  "startOver": "Recommencer",
  "starter": "Inclure les sujets de départ",
  "topics": {
   "me": "Tout sur moi",
   "imagine": "Imagination",
   "feelings": "Émotions et gentillesse",
   "learning": "Apprentissage",
   "canada": "Le Canada et notre ville",
   "nature": "Nature et sciences",
   "opinion": "Opinions"
  },
  "bank": {
   "me": [
    "Nomme une chose dont tu es fier ou fière.",
    "Qu'est-ce qui te rend heureux ou heureuse?",
    "Décris ta fin de semaine parfaite.",
    "Quelle nouvelle chose aimerais-tu essayer?",
    "Quel est ton livre préféré et pourquoi?",
    "Qui est ton héros et pourquoi?",
    "Qu'est-ce qui fait que tu es toi?"
   ],
   "imagine": [
    "Si tu pouvais être un animal pendant une journée, lequel serais-tu et pourquoi?",
    "Que ferais-tu avec un million de dollars?",
    "Si tu pouvais inventer quelque chose, qu'est-ce que ce serait?",
    "Termine cette histoire : la porte s'est ouverte lentement et…",
    "Si tu pouvais poser une question à une baleine, laquelle serait-ce?",
    "À quoi ressemblerait ta classe de rêve?"
   ],
   "feelings": [
    "Pour quoi es-tu reconnaissant ou reconnaissante aujourd'hui?",
    "Raconte une fois où tu as été gentil ou gentille avec quelqu'un.",
    "Qu'est-ce que la gentillesse veut dire pour toi?",
    "Décris un défi que tu as surmonté.",
    "Qu'est-ce qui t'aide à te sentir calme?",
    "À qui peux-tu parler quand tu as besoin d'aide?"
   ],
   "learning": [
    "Qu'as-tu appris aujourd'hui?",
    "Qu'est-ce qui était difficile aujourd'hui, et qu'est-ce qui t'a aidé?",
    "Quelle question te poses-tu encore?",
    "Explique à un plus jeune élève quelque chose que tu sais faire.",
    "Quel est ton objectif pour cette semaine?",
    "Quelle erreur t'a aidé à apprendre quelque chose?"
   ],
   "canada": [
    "Si tu pouvais voyager n'importe où au Canada, où irais-tu?",
    "Quelle est ta saison préférée sur la côte et pourquoi?",
    "Décris ton endroit préféré et pourquoi tu l'aimes.",
    "Écris une carte postale à quelqu'un d'une autre province pour décrire l'endroit où tu vis.",
    "Que montrerais-tu à quelqu'un qui visite notre ville?",
    "Si tu pouvais ajouter une chose à notre communauté, que serait-ce?"
   ],
   "nature": [
    "Sur quel animal aimerais-tu en apprendre plus, et pourquoi?",
    "Décris la météo d'aujourd'hui avec tes cinq sens.",
    "Si tu pouvais explorer le fond de l'océan, qu'espérerais-tu y trouver?",
    "À quoi ressemblera le monde dans 100 ans, selon toi?",
    "Pourquoi les feuilles changent-elles de couleur à l'automne, selon toi?",
    "Invente une nouvelle créature. Où vit-elle et que mange-t-elle?"
   ],
   "opinion": [
    "Les élèves devraient-ils avoir des devoirs? Donne deux raisons.",
    "Qu'est-ce qui est mieux : l'été ou l'hiver? Convaincs-moi.",
    "Chaque classe devrait-elle avoir un animal? Pourquoi ou pourquoi pas?",
    "Quelle est la meilleure collation, et pourquoi?",
    "Vaut-il mieux lire le livre ou voir le film? Explique.",
    "La récréation devrait-elle être plus longue? Donne tes raisons."
   ]
  },
  "label": "Vos propres sujets, un par ligne. Ajoutez un thème avant une barre : Sciences | Pourquoi le ciel est-il bleu?",
  "save": "Enregistrer les sujets",
  "previous": "Sujet précédent",
  "next": "Sujet suivant",
  "random": "Surprenez-moi",
  "empty": "Ajoutez quelques sujets pour commencer.",
  "position": "{n} sur {total}",
  "prompts": [
   "Qu'as-tu appris aujourd'hui?",
   "Pour quoi es-tu reconnaissant ou reconnaissante aujourd'hui?",
   "Décris ton endroit préféré et pourquoi tu l'aimes.",
   "Si tu pouvais être un animal pendant une journée, lequel serais-tu et pourquoi?",
   "Raconte une fois où tu as été gentil ou gentille avec quelqu'un.",
   "Que ferais-tu avec un million de dollars?",
   "Décris ta fin de semaine parfaite.",
   "Si tu pouvais voyager n'importe où au Canada, où irais-tu?",
   "Quelle nouvelle chose aimerais-tu essayer?",
   "Qui est ton héros et pourquoi?",
   "Quelle est ta saison préférée sur la côte et pourquoi?",
   "Nomme une chose dont tu es fier ou fière.",
   "Si tu pouvais inventer quelque chose, qu'est-ce que ce serait?",
   "Qu'est-ce que la gentillesse veut dire pour toi?",
   "Décris un défi que tu as surmonté.",
   "À quoi ressemblerait ta classe de rêve?",
   "Quel est ton livre préféré et pourquoi?",
   "Termine cette histoire : la porte s'est ouverte lentement et…",
   "Qu'est-ce qui te rend heureux ou heureuse?",
   "Si tu pouvais poser une question à une baleine, laquelle serait-ce?"
  ]
 },
 "timer": {
  "setLabel": "Régler le temps, par exemple 5 ou 2:30",
  "left": "Temps restant : {time}",
  "leftTap": "Temps restant : {time}. Touchez pour changer.",
  "tapToType": "Touchez pour taper un temps",
  "done": "Temps écoulé!",
  "less": "Une minute de moins",
  "more": "Une minute de plus",
  "start": "Démarrer",
  "resume": "Reprendre",
  "pause": "Pause",
  "pauseLeft": "Pause, il reste {time}",
  "startLeft": "Démarrer, il reste {time}",
  "minutes": {
   "one": "{n} minute",
   "other": "{n} minutes"
  }
 },
 "noise": {
  "about": "≈ {n} dB",
  "dbLabel": "Environ {n} décibels",
  "graph": "Le niveau de bruit des cinq dernières minutes",
  "quietFor": "Calme pendant {time}",
  "starsToday": {
   "one": "{n} étoile aujourd'hui",
   "other": "{n} étoiles aujourd'hui"
  },
  "lineDb": "Ligne : {n} dB",
  "showFace": "Afficher le visage",
  "showDb": "Afficher les décibels",
  "calibrate": "C'est calme",
  "calibrateHelp": "Appuyez quand la classe est calme : le sonomètre affiche alors environ 40 dB. Chaque micro entend différemment, alors les décibels sont une estimation.",
  "privacy": "Le son est mesuré sur cet appareil seulement. Rien n'est enregistré ni envoyé.",
  "start": "Commencer à écouter",
  "stop": "Arrêter",
  "line": "Ligne « trop fort »",
  "at": "Trop fort à",
  "calm": "Bien calme",
  "ok": "Ça monte",
  "loud": "Trop fort!",
  "denied": "La permission du micro a été refusée. Autorisez-la dans le navigateur pour utiliser le sonomètre.",
  "none": "Aucun micro trouvé."
 },
 "draw": {
  "circle": "Cercle",
  "size": "Taille du crayon",
  "thin": "Fin",
  "medium": "Moyen",
  "thick": "Épais",
  "eraser": "Gomme",
  "pad": "Zone de dessin",
  "penColour": "Couleur du crayon {c}"
 },
 "background": {
  "change": "Changer le fond",
  "theme": "Thème de couleur",
  "title": "Fond de l'écran",
  "colour": "Couleur du fond",
  "own": "Choisir votre propre couleur",
  "yourOwn": "La vôtre :",
  "swatch": "Fond {c}",
  "wallpapers": {
   "sunsetGlow": "Lueur du couchant",
   "mintSky": "Ciel menthe",
   "sandSunrise": "Aube de sable",
   "softLavender": "Lavande douce",
   "duskIndigo": "Indigo du crépuscule"
  }
 },
 "video": {
  "addAnother": "+ Une autre vidéo",
  "position": "{n} sur {total}",
  "previous": "Vidéo précédente",
  "next": "Vidéo suivante",
  "prompt": "Faire jouer une vidéo",
  "placeholder": "Lien YouTube, Vimeo ou vidéo",
  "hint": "YouTube s'affiche en mode Confidentialité avancée.",
  "bad": "Ce lien n'est pas un lien YouTube, Vimeo ou de fichier vidéo.",
  "change": "Changer",
  "title": "Vidéo"
 },
 "poll": {
  "question": "Posez une question à la classe…",
  "questionLabel": "Question du sondage",
  "add": "+ Ajouter un choix",
  "start": "Commencer le vote",
  "hide": "Masquer les résultats",
  "show": "Afficher les résultats",
  "remove": "Retirer le choix {n}",
  "voteFor": "Voter pour {choice}",
  "votes": {
   "one": "{n} vote",
   "other": "{n} votes"
  },
  "tapToVote": "touchez un choix pour ajouter un vote",
  "choice": "Choix {n}",
  "qr": "Code QR pour participer à ce sondage",
  "goTo": "Allez à",
  "codeIs": "Le code est {code}",
  "closed": "Le vote est fermé.",
  "devices": {
   "one": "{n} appareil a voté",
   "other": "{n} appareils ont voté"
  },
  "reopen": "Ouvrir le vote",
  "close": "Fermer le vote",
  "endLive": "Arrêter le vote en direct",
  "goLive": "Vote sur les appareils des élèves",
  "presetsLabel": "Pour commencer :",
  "presets": [
   "As-tu bien compris? | 👍 J'ai compris | 👌 Presque | 👎 J'ai besoin d'aide",
   "Oui ou non? | Oui | Non",
   "Es-tu d'accord? | D'accord | Je ne sais pas | Pas d'accord"
  ]
 },
 "metronome": {
  "bpm": "battements par minute",
  "bpmLabel": "Battements par minute",
  "slower": "Plus lent",
  "faster": "Plus rapide",
  "beats": "Temps par mesure",
  "start": "Démarrer",
  "stop": "Arrêter"
 },
 "timetable": {
  "titleLabel": "Titre de l'horaire",
  "what": "Ce qui se passe",
  "newBlock": "Nouveau bloc",
  "now": "Maintenant",
  "blocks": {
   "meeting": "Causerie du matin",
   "math": "Mathématiques",
   "recess": "Récréation",
   "literacy": "Littératie",
   "lunch": "Dîner",
   "science": "Sciences",
   "art": "Arts plastiques"
  },
  "add": "+ Ajouter un bloc",
  "remove": "Retirer {title}",
  "next": "Ensuite : {title} à {time}",
  "title": "L'horaire d'aujourd'hui",
  "edit": "Modifier",
  "done": "Terminé",
  "startOf": "Début de {title}",
  "endOf": "Fin de {title}",
  "pictureFor": "Image pour {title}",
  "noPicture": "Aucune image"
 },
 "kiddle": {
  "title": "Chercher ensemble",
  "placeholder": "Tapez une question…",
  "label": "Question à chercher",
  "search": "Chercher ↗",
  "help": "Ouvre des résultats adaptés aux enfants dans un nouvel onglet."
 },
 "countdown": {
  "default": "Sortie éducative",
  "what": "Quel événement attendons-nous?",
  "placeholder": "Qu'est-ce qui s'en vient?",
  "date": "Date",
  "done": "Terminé",
  "label": {
   "one": "{n} jour avant {title}. Touchez pour changer.",
   "other": "{n} jours avant {title}. Touchez pour changer."
  },
  "until": {
   "one": "jour avant",
   "other": "jours avant"
  },
  "today": "C'est aujourd'hui :",
  "past": "Passé :"
 },
 "dice": {
  "fewer": "Moins de dés",
  "roll": "Lancer",
  "more": "Plus de dés",
  "total": "Total : {n}",
  "tray": {
   "one": "Lancer 1 dé. On voit {faces}",
   "other": "Lancer {n} dés. On voit {faces}"
  }
 },
 "stopwatch": {
  "lap": "Tour",
  "stop": "Arrêter",
  "lapN": "Tour {n}"
 },
 "sticker": {
  "choose": "Choisir un autocollant",
  "change": "Changer l'autocollant",
  "tap": "Touchez pour changer",
  "ownPicture": "Utiliser une de vos images"
 },
 "problem": {
  "sprint": "Sprint d'une minute",
  "stopSprint": "Arrêter",
  "pace": "Chaque fait pendant",
  "paceN": "{n} s",
  "sprintLeft": "{n} s restantes · {count} faits",
  "sprintDone": {
   "one": "{n} fait en une minute!",
   "other": "{n} faits en une minute!"
  },
  "kind": "Type de question",
  "new": "Nouveau",
  "ops": {
   "add": "Additionner",
   "sub": "Soustraire",
   "mul": "Multiplier",
   "div": "Diviser",
   "mixed": "Mélangé"
  },
  "levels": {
   "easy": "Facile",
   "medium": "Moyen",
   "hard": "Difficile"
  },
  "mix": "Mixte",
  "reveal": "Révéler",
  "hide": "Cacher",
  "one": "Un à la fois", "set": "Une série pour la classe", "setList": "Problèmes pour la classe, numérotés",
  "newSet": "Nouvelle série", "showAnswers": "Afficher les réponses", "hideAnswers": "Masquer les réponses", "howMany": "Combien de problèmes",
  "count": { "one": "{n} problème", "other": "{n} problèmes" },
  "fewer": { "one": "Ce niveau n’a que {n} problème différent.", "other": "Ce niveau n’a que {n} problèmes différents." }
 },
 "embed": {
  "title": "Site Web",
  "titleOf": "Site Web : {site}",
  "prompt": "Montrer un site Web, des diapos ou un document",
  "hint": "Collez le lien de n’importe quel site Web, ou de Google Slides, Docs, Sheets, Drive ou Forms, de Canva, de YouTube ou de Vimeo. Il reste dans cette pile pour la prochaine fois. Si la page reste vide, ce site ne permet pas qu’on l’affiche dans une autre page : ouvrez-le plutôt dans un nouvel onglet.",
  "reload": "Recharger",
  "reloadHint": "Recommencer la page",
  "newTab": "Nouvel onglet",
  "newTabHint": "Ouvrir ce site Web dans un nouvel onglet",
  "change": "Changer",
  "hideNote": "Masquer cette note",
  "notes": {
   "canvaShare": "Pour montrer une création Canva ici, ouvrez-la dans Canva, choisissez Partager, puis « Lien en lecture seule », et collez plutôt ce lien.",
   "officeEmbed": "Pour montrer un fichier PowerPoint ou Word ici, ouvrez-le en ligne, choisissez Fichier, puis Partager, puis Incorporer, et collez plutôt ce lien."
  }
 },
 "workSymbols": {
  "how": "Comment travailler",
  "silent": "Travail en silence",
  "whisper": "Voix chuchotées",
  "partner": "Travail à deux",
  "group": "Travail en équipe",
  "hands": "Lève la main pour parler",
  "listen": "Les yeux et les oreilles vers moi",
  "ask3": "Demande à trois amis, puis à moi",
  "tidy": "On range"
 },
 "traffic": {
  "title": "Feu de circulation",
  "red": "Arrête et écoute",
  "yellow": "Voix douces",
  "green": "Vas-y"
 },
 "music": {
  "what": "Que jouer",
  "calm": "Calme",
  "focus": "Concentration",
  "upbeat": "Entraînante",
  "yourSongs": "Vos chansons",
  "addSongs": "Ajouter des chansons",
  "pick": "Choisissez de la musique",
  "stop": "Arrêter la musique",
  "remove": "Retirer {name}",
  "for": "Jouer pendant",
  "minutes": {
   "one": "{n} minute",
   "other": "{n} minutes"
  },
  "untilStopped": "jusqu'à l'arrêt",
  "shuffle": "Aléatoire",
  "streamButton": "Une liste de lecture en ligne",
  "streamPrompt": "Collez le lien d'une liste de lecture",
  "streamHint": "De YouTube, Spotify, Apple Music ou SoundCloud. Elle joue ici, dans son propre lecteur.",
  "streamUnknown": "Ce lien ne vient pas de YouTube, Spotify, Apple Music ou SoundCloud.",
  "streamTitle": "Lecteur de musique",
  "back": "Retour"
 },
 "doNow": {
  "title": "Mise en route",
  "empty": "Touchez Modifier pour écrire la mise en route du jour.",
  "days": [
   "Lundi",
   "Mardi",
   "Mercredi",
   "Jeudi",
   "Vendredi"
  ],
  "starterWeek": [
   "Combien font 6 × 7? Montre-le de deux façons différentes. | 42",
   "Écris trois mots qui riment avec « neige ». | beige, manège, collège",
   "Laquelle est la plus grande : 3/4 ou 2/3? Comment le sais-tu? | 3/4 (9/12, c'est plus que 8/12)",
   "Arrondis 4 867 à la centaine près. | 4 900",
   "Écris une chose que tu as apprise cette semaine et une question que tu te poses encore."
  ],
  "how": "Quelle tâche s'affiche",
  "byWeekday": "Une pour chaque jour de la semaine",
  "fromList": "La suivante, chaque jour d'école",
  "answerHelp": "Ajoutez une réponse après une barre : Combien font 6 × 7? | 42",
  "listLabel": "Tâches, une par ligne",
  "timerMinutes": "Minutes de la minuterie",
  "previous": "Tâche précédente",
  "next": "Tâche suivante",
  "showAnswer": "Montrer la réponse",
  "hideAnswer": "Masquer la réponse",
  "timeUp": "Temps écoulé : réinitialiser"
 },
 "agenda": {
  "defaultTitle": "Au programme aujourd'hui",
  "titlePlaceholder": "Au programme aujourd'hui",
  "titleLabel": "Titre",
  "starter": [
   "Mise en route | 5",
   "Mini-leçon | 15",
   "Pratique en dyade | 15",
   "Mise en commun | 10",
   "Billet de sortie | 5"
  ],
  "source": "D'où viennent les étapes",
  "mine": "Mes étapes",
  "planner": "La planification du jour",
  "help": "Une étape par ligne. Ajoutez les minutes après une barre : Mini-leçon | 15",
  "plannerHelp": "Montre ce qui est prévu aujourd'hui pour la classe de cette pile (Ma classe → Planification), avec les minutes de chaque période.",
  "stepsLabel": "Étapes, une par ligne",
  "check": "Terminé : {step}",
  "startStep": "Commencer : {step}",
  "minutes": {
   "one": "{n} min",
   "other": "{n} min"
  },
  "timeUp": "Temps écoulé",
  "next": "Suivant",
  "stopTimer": "Arrêter la minuterie",
  "empty": "Touchez Modifier pour ajouter les étapes du jour.",
  "noClass": "Placez cette pile dans une classe pour afficher sa planification ici.",
  "nothingPlanned": "Rien n'est prévu aujourd'hui pour cette classe."
 },
 "growTree": {
  "options": "Réglages de l’arbre",
  "target": "Objectif",
  "mode": "Compter",
  "finish": "Élèves qui ont terminé",
  "shared": "Objectif commun",
  "delay": "Délai entre les gestes",
  "seconds": "{n} s",
  "forest": "Forêt de classe",
  "first": "Ma forêt",
  "newForest": "Nom de la nouvelle forêt",
  "plant": "Créer",
  "reached": "Objectif atteint!",
  "progress": "{n} sur {total} vers notre objectif",
  "goalLabel": "{name}, {n} sur {total} vers notre objectif",
  "treeN": "Arbre {n}", "titleLabel": "Ce que la classe fait pousser", "titlePlaceholder": "Que fait-on pousser? (Orthographe, semaine 12)",
  "views": "Afficher", "view": { "tree": "Arbre", "field": "Forêt", "graph": "Graphique" }, "classSize": "Taille de la classe",
  "water": "Arroser l’arbre", "undo": "Annuler", "newTree": "Nouvel arbre",
  "count": "{n} sur {total} ont fini", "short": "{n} sur {total}", "allDone": "Toute la classe a fini!",
  "treeLabel": "{name} : {n} sur {total} ont fini"
 },
 "participation": {
  "views": "Afficher", "doneList": "Qui a fini", "turns": "Tours de parole",
  "whoFinished": "Qui a fini?", "lists": "Listes du jour", "listName": "Nom de la liste", "listPlaceholder": "Nouvelle liste : Journal, Orthographe…",
  "addList": "Commencer la liste", "nameList": "Nommer la liste", "tapYourName": "Touche ton nom quand tu as fini",
  "doneSum": { "one": "{n} sur {total} a fini", "other": "{n} sur {total} ont fini" },
  "doneLegend": "Une coche signifie que le nom a été touché dans la liste « Qui a fini ».",
  "taskDate": "Date", "taskRoster": "Nom ou siège", "taskExport": "Télécharger la liste (CSV)",
  "numberedSeats": "Sièges numérotés", "namesMode": "Liste de classe", "seatCount": "Sièges", "seat": "Siège {n}",
  "chooseSaved": "Choisissez une liste de classe ci-dessus ou ajoutez des noms ici.", "savedList": "Liste de classe enregistrée", "localList": "Liste de cette classe",
  "title": "Contributions consignées par le personnel enseignant",
  "prompt": "Tu peux partager une idée, montrer ton travail, écouter ou passer ton tour.",
  "legend": "Une cellule vide signifie qu’aucune contribution n’a été consignée.",
  "csvHeader": "Nom — {measure}. {legend}",
  "empty": "Ajoutez la liste de votre classe pour suivre qui a participé.",
  "sum": {
   "one": "Contributions consignées pour {n} élèves sur {total}",
   "other": "Contributions consignées pour {n} élèves sur {total}"
  },
  "names": "Touchez un nom quand l'élève participe",
  "tap": "{name} a participé",
  "everyone": "Tout le monde a eu son tour.",
  "next": "Inviter un élève",
  "invited": "Invitation pour {name}",
  "rule": "Proposer un élève qui a le moins de tours consignés. L’élève peut parler, montrer son travail ou passer.",
  "record": "Consigner la contribution",
  "pass": "Passer pour le moment",
  "restart": "Recommencer les invitations",
  "notYet": "Pas encore",
  "undo": "Annuler",
  "showCounts": "Montrer les décomptes",
  "hideCounts": "Masquer les décomptes",
  "newLesson": "Nouvelle leçon",
  "download": "Télécharger",
  "downloadHelp": "Les décomptes du jour et des jours précédents, en tableur (CSV)"
 },
 "soundboard": {
  "keys": "Table de sons : les touches 1 à 9 font jouer les neuf premiers sons",
  "add": "Vos sons",
  "addTitle": "Choisir des sons",
  "remove": "Retirer {name}",
  "soundsOff": "Les sons sont désactivés dans Paramètres → Préférences.",
  "sounds": {
   "applause": "Bravo!",
   "drumroll": "Roulement de tambour",
   "tada": "Tadam!",
   "correct": "Bonne réponse",
   "oops": "Oups",
   "countdown": "Compte à rebours",
   "whistle": "Sifflet",
   "magic": "Magie",
   "boing": "Boing",
   "crickets": "Grillons",
   "gong": "Gong",
   "chime": "Carillon"
  }
 },
 "text": {
  "placeholder": "Tapez ici…",
  "label": "Texte",
  "editScrolling": "Modifier le texte qui défile",
  "doneEditing": "Terminé"
 },
 "qr": {
  "prompt": "Créer un code QR",
  "hint": "Les élèves le balaient avec l'appareil photo d'une tablette ou d'un téléphone.",
  "codeFor": "Code QR pour {url}"
 },
 "missing": {
  "title": "Cet outil n'est pas disponible",
  "help": "Il vient peut-être d'une version plus récente de Classroom Stack : rechargez la page, ou supprimez-le.",
  "type": "Type : {type}"
 },
 "image": {
  "paste": "ou collez le lien d'une image"
 },
 "document": {
  "placeholder": "Tapez ou collez une lecture, des notes ou des consignes…",
  "label": "Texte du document"
 },
 "tuner": {
  "flat": "Bémol",
  "inTune": "Juste",
  "sharp": "Dièse",
  "inTuneLower": "juste",
  "centsSharp": {
   "one": "{n} cent trop haut",
   "other": "{n} cents trop haut"
  },
  "centsFlat": {
   "one": "{n} cent trop bas",
   "other": "{n} cents trop bas"
  },
  "off": "L'accordeur est éteint",
  "start": "Démarrer l'accordeur",
  "noMic": "Micro non disponible. Autorisez l'accès au micro pour accorder."
 },
 "activity": {
  "title": "Activité",
  "missing": "Cette activité n'est pas encore dans Classroom Stack."
 },
 "mathChampion": {
  "title": "Champion des maths",
  "players": "Joueurs",
  "level": "Difficulté",
  "levels": {
   "easy": "Facile",
   "medium": "Moyen",
   "hard": "Difficile",
   "adaptive": "Adaptatif"
  },
  "streakToWin": "Série pour gagner",
  "timer": "Temps pour chaque question",
  "noTimer": "Aucun",
  "seconds": "{n} s",
  "cooldown": "Attente après une mauvaise réponse",
  "shuffle": "Mélanger les réponses après une erreur",
  "sound": "Son",
  "topics": "Sujets",
  "topic": {
   "add": "Addition",
   "sub": "Soustraction",
   "rep": "Addition répétée",
   "mul": "Multiplication (2×, 5×, 10×)",
   "oe": "Pair ou impair",
   "mix": "Mélangé"
  },
  "start": "Commencer la partie",
  "go": "Partez!",
  "pause": "Pause",
  "paused": "En pause",
  "resume": "Reprendre",
  "skip": "Passer cette question",
  "mute": "Couper le son",
  "unmute": "Remettre le son",
  "newSetup": "Nouveaux réglages",
  "question": "Question {n}",
  "champion": "Champion : {name}",
  "noChampion": "Pas encore de champion",
  "streakOf": "Une série de {n} sur {total}",
  "player": "Joueur {n}",
  "championBadge": "Champion",
  "challengerBadge": "Aspirant",
  "oddEven": "{n} est-il pair ou impair?",
  "odd": "Impair",
  "even": "Pair",
  "timeOut": "Temps mort",
  "timesUp": "Temps écoulé!",
  "plusOne": "+1 à la série!",
  "cheers": "Bravo!|Super!|Fantastique!|Excellent!",
  "tryAgain": "Continue!|Presque!|Tu es capable!|Tout près!",
  "milestones": "Superstar!|En feu!|Incroyable!|Formidable!",
  "switchPlayers": "Changez de joueurs et préparez-vous!",
  "noWinner": "Pas de gagnant. Tout le monde réessaie!",
  "readyCount": "{n} sur {total} prêts. On attend les autres…",
  "allReady": "Tout le monde est prêt! C’est parti…",
  "stay": "Reste",
  "switch": "Change",
  "stayWon": "Tu as gagné! Reste au tableau.",
  "stayNoWin": "Personne n’a marqué. Réessaie!",
  "stepUp": "Nouveau joueur, à toi!",
  "tapReady": "Touche quand tu es prêt",
  "isReady": "Prêt!",
  "wins": "{name} gagne!",
  "winStreak": "Champion avec une série de {n}!",
  "playAgain": "Rejouer",
  "stats": "Voir le bilan",
  "summary": "Le bilan de la partie",
  "rightAnswers": "Bonnes réponses",
  "rightOf": "{right} bonnes sur {tries} essais",
  "questions": {
   "one": "{n} question",
   "other": "{n} questions"
  },
  "average": "Temps moyen pour répondre",
  "longest": "Plus longue série : {n} ({name})",
  "champions": "Champions",
  "timesChampion": "{name} ({n}×)"
 },
 "lock": {
  "locked": "Verrouillé. Maintenez 3 secondes pour déverrouiller",
  "tap": "Touchez pour verrouiller l’écran",
  "holding": "Continuez d’appuyer pour déverrouiller…"
 },
 "piano": {
  "tap": "Touchez une touche",
  "play": "Jouer {note}",
  "names": [
   "do",
   "do♯",
   "ré",
   "ré♯",
   "mi",
   "fa",
   "fa♯",
   "sol",
   "sol♯",
   "la",
   "la♯",
   "si"
  ]
 },
 "pixel": {
  "tools": "Outils de dessin",
  "pencil": "Crayon",
  "erase": "Gomme",
  "fill": "Remplir",
  "pick": "Pipette",
  "size": "Taille de la grille",
  "mirror": "Miroir",
  "mirrors": {
   "off": "Sans miroir",
   "h": "Miroir gauche–droite",
   "v": "Miroir haut–bas",
   "both": "Miroir dans les deux sens"
  },
  "save": "Enregistrer l'image",
  "colours": "Couleurs",
  "anyColour": "Choisir n'importe quelle couleur",
  "grid": "Grille de pixels",
  "colour": "Couleur {c}"
 },
 "groups": {
  "empty": "Ajoutez vos élèves et faites des équipes d'un seul coup.",
  "by": "Faire des équipes par",
  "count": "Nombre d'équipes",
  "size": "Personnes par équipe",
  "make": "Faire des équipes",
  "again": "Nouvelles équipes",
  "group": "Équipe {n}",
  "moveHint": "Touchez maintenant l'équipe où placer {name}.",
  "moveHere": "Placer ici",
  "takeOut": "Retirer des équipes",
  "notInGroup": "Sans équipe",
  "renameHint": "Touchez pour nommer cette équipe",
  "nameGroup": "Nom de l'équipe {n}",
  "removeGroup": "Retirer {name}",
  "addGroup": "Ajouter une équipe",
  "sets": "Équipes enregistrées",
  "chooseSet": "Équipes enregistrées…",
  "saveSet": "Enregistrer ces équipes",
  "setName": "Un nom pour ces équipes",
  "setPlaceholder": "Groupes de lecture",
  "deleteSet": "Supprimer les équipes enregistrées « {name} »"
 },
 "roster": {
  "title": "Qui a terminé?",
  "empty": "Ajoutez vos élèves; ensuite ils touchent leur nom quand ils ont terminé.",
  "titleLabel": "Titre de la liste",
  "clear": "Effacer les crochets"
 },
 "picker": {
  "empty": "Ajoutez vos élèves une fois, et chaque pige de noms et chaque créateur d'équipes de cette classe s'en sert.",
  "allDone": "Tout le monde a eu son tour.",
  "startOver": "Recommencer",
  "spin": "Faire tourner",
  "pick": "Piger",
  "cards": "Cartes",
  "wheel": "Roue",
  "toCards": "Passer aux cartes",
  "toWheel": "Passer à la roue",
  "wheelOf": {
   "one": "Roue avec {n} nom",
   "other": "Roue avec {n} noms"
  },
  "progress": {
   "one": "{n} sur {total} pigé",
   "other": "{n} sur {total} pigés"
  },
  "count": {
   "one": "{n} nom",
   "other": "{n} noms"
  }
 },
 "jobs": {
  "title": "Responsabilités de la classe",
  "label": "Responsabilités, une par ligne",
  "save": "Enregistrer les responsabilités",
  "empty": "Ajoutez vos élèves et les responsabilités font le tour de la classe équitablement.",
  "back": "Revenir d'une semaine",
  "next": "Semaine suivante ›",
  "edit": "Responsabilités",
  "defaults": [
   "Chef de rang",
   "Responsable de la porte",
   "Responsable des messages",
   "Capitaine du rangement",
   "Bibliothécaire",
   "Aide techno",
   "Responsable des plantes",
   "Aide du calendrier"
  ]
 },
 "calendar": {
  "previous": "Mois précédent",
  "next": "Mois suivant",
  "event": "Événement",
  "add": "Ajouter",
  "addLabel": "Ajouter un événement",
  "removeLabel": "Retirer l'événement",
  "days": [
   "dim.",
   "lun.",
   "mar.",
   "mer.",
   "jeu.",
   "ven.",
   "sam."
  ],
  "whatsOn": "Qu'y a-t-il le {day} {month}?",
  "day": "{day} {month}",
  "remove": "Retirer {title}"
 },
 "checklist": {
  "title": "Routine du matin",
  "titleLabel": "Titre de la liste",
  "steps": {
   "arrival": [
    "Accroche ton manteau et ton sac à dos",
    "Remets les messages et les formulaires",
    "Aiguise deux crayons",
    "Commence ton travail du matin"
   ],
   "cleanup": [
    "Remets le matériel à sa place",
    "Essuie ton pupitre",
    "Ramasse trois choses par terre",
    "Rentre ta chaise",
    "Mets-toi en rang en silence"
   ],
   "dismissal": [
    "Mets ton agenda dans ton sac",
    "Rapporte tes messages à la maison",
    "Monte ta chaise",
    "Prends ton manteau et ton sac à dos",
    "Attends ton nom"
   ],
   "independent": [
    "Lis les consignes deux fois",
    "Essaie d'abord par toi-même",
    "Demande à trois amis avant moi",
    "Vérifie ton travail",
    "Remets-le, puis lis un livre"
   ]
  },
  "presets": {
   "arrival": "Arrivée",
   "cleanup": "Rangement",
   "dismissal": "Départ",
   "independent": "Travail autonome"
  },
  "startFrom": "Partir de :",
  "stepsLabel": "Étapes, une par ligne",
  "saveSteps": "Enregistrer les étapes",
  "editSteps": "Modifier les étapes",
  "clearTicks": "Effacer les crochets",
  "progress": "Étapes faites : {done} sur {total}",
  "allDone": "Tout est fait!"
 },
 "checkin": {
  "question": "Comment te sens-tu aujourd'hui?",
  "sets": {
   "feelings": "Émotions",
   "energy": "Énergie",
   "thumbs": "Pouces"
  },
  "choices": {
   "great": "Super",
   "good": "Bien",
   "okay": "Correct",
   "low": "Pas très bien",
   "talk": "J'ai besoin de parler",
   "full": "Plein d'énergie",
   "ready": "En forme",
   "tired": "Un peu de fatigue",
   "empty": "À bout de souffle",
   "up": "J'ai compris",
   "side": "J'y arrive presque",
   "down": "J'ai besoin d'aide"
  },
  "thanks": "Merci!",
  "show": "Afficher les résultats",
  "hide": "Masquer les résultats",
  "newRound": "Nouveau tour",
  "answers": {
   "one": "{n} réponse",
   "other": "{n} réponses"
  },
  "trend": "{n} derniers jours",
  "private": "Les réponses sont comptées, jamais nommées."
 },
 "points": {
  "reward": "Récréation en plus",
  "progress": "{count} sur {goal} billes",
  "add": "Ajouter une bille",
  "remove": "En retirer une",
  "reached": "Objectif atteint! {reward}",
  "newJar": "Commencer un nouveau pot",
  "goal": "Objectif",
  "rewardLabel": "Récompense"
 },
 "hundreds": {
  "colour": "Colorier",
  "cover": "Cacher",
  "countBy": "Compter par",
  "off": "Non",
  "ranges": {
   "r100": "1–100",
   "r99": "0–99",
   "r120": "1–120",
   "hundredths": "Centièmes"
  },
  "shaded": {
   "one": "{n} colorié = {decimal}",
   "other": "{n} coloriés = {decimal}"
  },
  "colourName": "Couleur {n}",
  "cell": "{n}, caché",
  "grid": "Tableau de 100"
 },
 "ttt": {
  "x": "Équipe X",
  "o": "Équipe O",
  "turn": "À jouer : {name}",
  "wins": "{name} gagne!",
  "tie": "Match nul",
  "pick": "Piger les joueurs",
  "score": "Victoires",
  "ties": "Nuls",
  "cell": "Rangée {row}, colonne {col} : {mark}",
  "empty": "vide"
 },
 "webcam": {
  "turnOn": "Allumer la caméra",
  "starting": "La caméra démarre…",
  "denied": "Le navigateur a bloqué la caméra. Autorisez-la dans la barre d'adresse (l'icône de caméra), puis réessayez.",
  "none": "Aucune caméra trouvée. Branchez une caméra document ou une webcam, puis réessayez.",
  "error": "La caméra n'a pas pu démarrer. Fermez les autres applications qui l'utilisent, puis réessayez.",
  "tryAgain": "Réessayer",
  "camera": "Caméra",
  "mirror": "Miroir",
  "rotate": "Tourner",
  "zoomIn": "Agrandir",
  "zoomOut": "Réduire",
  "freeze": "Figer",
  "unfreeze": "En direct",
  "snapshot": "Enregistrer une image",
  "saved": "Image enregistrée dans vos fichiers",
  "private": "Affiché ici seulement. Rien n'est enregistré ni envoyé.",
  "live": "Caméra en direct",
  "still": "Image figée"
 },
 "flashcards": {
  "timed": "Minuté",
  "stopTimed": "Arrêter",
  "pace": "Chaque carte pendant",
  "seconds": "{n} s",
  "deck": "Paquet",
  "decks": {
   "own": "Vos cartes",
   "facts": "Faits mathématiques"
  },
  "dolch": "Mots fréquents : {level}",
  "ops": {
   "add": "Additions",
   "sub": "Soustractions",
   "mul": "Multiplications",
   "div": "Divisions"
  },
  "sample": "Canada | Ottawa\nColombie-Britannique | Victoria\nAlberta | Edmonton\nQuébec | Québec",
  "edit": "Modifier les cartes",
  "editHelp": "Une carte par ligne. Mettez le verso après un | (par exemple : 7 × 8 | 56).",
  "cardsLabel": "Cartes, une par ligne",
  "saveCards": "Enregistrer les cartes",
  "flip": "Touchez la carte pour la retourner",
  "previous": "Carte précédente",
  "next": "Carte suivante",
  "shuffle": "Mélanger",
  "gotIt": "Je la sais",
  "again": "Encore",
  "position": "{n} sur {total}",
  "known": {
   "one": "{n} connue",
   "other": "{n} connues"
  },
  "practise": "Pratiquer le reste",
  "all": "Toutes les cartes",
  "allKnown": "Toutes les cartes sont connues. Bravo!",
  "empty": "Pas encore de cartes. Ajoutez-en avec Modifier les cartes.",
  "front": "Recto",
  "back": "Verso"
 },
 "baseten": {
  "modes": {
   "whole": "Nombres entiers",
   "decimal": "Nombres décimaux"
  },
  "columns": {
   "whole": [
    "Milliers",
    "Centaines",
    "Dizaines",
    "Unités"
   ],
   "decimal": [
    "Dizaines",
    "Unités",
    "Dixièmes",
    "Centièmes"
   ]
  },
  "kinds": {
   "whole": {
    "cube": {
     "one": "{n} millier",
     "other": "{n} milliers"
    },
    "flat": {
     "one": "{n} centaine",
     "other": "{n} centaines"
    },
    "rod": {
     "one": "{n} dizaine",
     "other": "{n} dizaines"
    },
    "unit": {
     "one": "{n} unité",
     "other": "{n} unités"
    }
   },
   "decimal": {
    "cube": {
     "one": "{n} dizaine",
     "other": "{n} dizaines"
    },
    "flat": {
     "one": "{n} unité",
     "other": "{n} unités"
    },
    "rod": {
     "one": "{n} dixième",
     "other": "{n} dixièmes"
    },
    "unit": {
     "one": "{n} centième",
     "other": "{n} centièmes"
    }
   }
  },
  "add": "Ajouter {name}",
  "names": {
   "whole": {
    "cube": "un millier",
    "flat": "une centaine",
    "rod": "une dizaine",
    "unit": "une unité"
   },
   "decimal": {
    "cube": "une dizaine",
    "flat": "une unité",
    "rod": "un dixième",
    "unit": "un centième"
   }
  },
  "regroup": "Échanger 10 contre 1",
  "nothing": "Rien à échanger pour l'instant : 10 d'une sorte s'échangent contre 1 de la suivante.",
  "showTotal": "Afficher le total",
  "hideTotal": "Masquer le total",
  "hidden": "Quel est ce nombre?",
  "empty": "Touchez ou glissez des blocs sur le tapis",
  "hint": "Glissez un bloc dans le plateau pour le ranger. Touchez deux fois un bloc pour le décomposer en 10.",
  "mat": "Tapis de valeur de position",
  "tray": "Blocs"
 },
 "money": {
  "modes": {
   "count": "Compter",
   "change": "Rendre la monnaie"
  },
  "total": "Total : {amount}",
  "hidden": "Combien d'argent y a-t-il?",
  "showTotal": "Afficher le total",
  "hideTotal": "Masquer le total",
  "price": "Prix",
  "paid": "Payé avec",
  "due": "Prix comptant {cash} · payé {paid} · monnaie {change}",
  "onMat": "Sur le tapis : {amount}",
  "right": "✓ C'est la bonne monnaie",
  "notEnough": "Il faut payer plus que le prix",
  "showAnswer": "Afficher la réponse",
  "answer": "Le moins de pièces possible : {pieces}",
  "rounding": "Les totaux payés comptant s'arrondissent aux 5 ¢ près.",
  "empty": "Touchez ou glissez de l'argent sur le tapis",
  "hint": "Glissez l'argent dans le plateau pour le ranger. Touchez-le deux fois pour l'échanger contre de la petite monnaie.",
  "tray": "Argent",
  "add": "Ajouter {name}",
  "names": {
   "5": "une pièce de 5 ¢",
   "10": "une pièce de 10 ¢",
   "25": "une pièce de 25 ¢",
   "100": "un huard",
   "200": "une pièce de 2 $",
   "500": "un billet de 5 $",
   "1000": "un billet de 10 $",
   "2000": "un billet de 20 $",
   "5000": "un billet de 50 $",
   "10000": "un billet de 100 $"
  },
  "mat": "Tapis d'argent",
  "coin": "{n} ¢",
  "dollars": "{n} $",
  "play": [
   "ARGENT",
   "FICTIF"
  ]
 },
 "words": {
  "modes": {
   "tiles": "Tuiles de lettres",
   "boxes": "Boîtes de sons"
  },
  "caps": "Majuscules",
  "lineUp": "Aligner",
  "readIt": "Lire le mot",
  "noVoice": "Lire à voix haute demande une voix installée sur cet ordinateur",
  "mixUp": "Mélanger un mot",
  "wordPrompt": "Quel mot faut-il mélanger?",
  "boxes": "Boîtes",
  "counter": "un jeton",
  "add": "Ajouter {letter}",
  "tray": "Lettres",
  "mat": "Tapis de mots",
  "built": "Sur le tapis : {word}",
  "empty": "Touchez ou glissez des lettres sur le tapis"
 },
 "fractions": {
  "labels": {
   "fraction": "Fractions",
   "decimal": "Décimaux",
   "percent": "Pourcentages",
   "none": "Sans étiquettes"
  },
  "show": "Afficher",
  "rows": "Bandes",
  "shaded": {
   "one": "{n} sur {d} colorié",
   "other": "{n} sur {d} coloriés"
  },
  "piece": "Morceau 1/{n}, {i} sur {n}",
  "whole": "1 entier",
  "clearShading": "Effacer le coloriage"
 },
 "numberLine": {
  "modes": {
   "whole": "Nombres entiers",
   "fraction": "Fractions",
   "decimal": "Nombres décimaux"
  },
  "from": "De",
  "to": "À",
  "parts": "Parties dans chaque unité",
  "hideLabels": "Masquer les étiquettes",
  "showLabels": "Afficher les étiquettes",
  "jumpHelp": "Touchez une marque pour commencer un bond, puis touchez l'endroit où il arrive.",
  "jumpFrom": "Bond à partir de {n} : touchez maintenant l'endroit où il arrive",
  "clearJumps": "Effacer les bonds",
  "undoJump": "Annuler le bond",
  "line": "Droite numérique de {from} à {to}",
  "mark": "Marque {n}",
  "hidden": "cachée"
 },
 "teachingClock": {
  "h24": "Heure sur 24 heures",
  "am": "☀️ Avant-midi",
  "pm": "🌙 Après-midi",
  "switchHalf": "Passer de l'avant-midi à l'après-midi",
  "now": "Maintenant",
  "random": "Heure au hasard",
  "digital": "Numérique",
  "words": "En lettres",
  "hide": "Cacher l'heure",
  "show": "Afficher l'heure",
  "snap": "La grande aiguille avance de",
  "snaps": {
   "1": "1 minute",
   "5": "5 minutes",
   "15": "15 minutes"
  },
  "clock": "Horloge d'apprentissage qui indique {time}",
  "hidden": "Quelle heure est-il?",
  "minuteHand": "Grande aiguille",
  "hourHand": "Petite aiguille",
  "oclock": {
   "one": "{h} heure",
   "other": "{h} heures"
  },
  "past": {
   "one": "{h} heure {m}",
   "other": "{h} heures {m}"
  },
  "to": {
   "one": "{h} heure moins {m}",
   "other": "{h} heures moins {m}"
  },
  "quarterPast": {
   "one": "{h} heure et quart",
   "other": "{h} heures et quart"
  },
  "halfPast": {
   "one": "{h} heure et demie",
   "other": "{h} heures et demie"
  },
  "quarterTo": {
   "one": "{h} heure moins le quart",
   "other": "{h} heures moins le quart"
  },
  "quarter": "quart",
  "half": "demie",
  "minuteWord": {
   "one": "{w}",
   "other": "{w}"
  },
  "numbers": [
   "douze",
   "une",
   "deux",
   "trois",
   "quatre",
   "cinq",
   "six",
   "sept",
   "huit",
   "neuf",
   "dix",
   "onze",
   "douze",
   "treize",
   "quatorze",
   "quinze",
   "seize",
   "dix-sept",
   "dix-huit",
   "dix-neuf",
   "vingt",
   "vingt et une",
   "vingt-deux",
   "vingt-trois",
   "vingt-quatre",
   "vingt-cinq",
   "vingt-six",
   "vingt-sept",
   "vingt-huit",
   "vingt-neuf",
   "trente"
  ]
 },
 "alphabet": {
  "words": [
   "ananas",
   "baleine",
   "chat",
   "dauphin",
   "éléphant",
   "fraise",
   "girafe",
   "hibou",
   "île",
   "jeu",
   "koala",
   "lion",
   "mouton",
   "nuage",
   "ours",
   "pomme",
   "quille",
   "renard",
   "soleil",
   "tortue",
   "usine",
   "vache",
   "wagon",
   "xylophone",
   "yo-yo",
   "zèbre"
  ],
  "emoji": [
   "🍍",
   "🐋",
   "🐱",
   "🐬",
   "🐘",
   "🍓",
   "🦒",
   "🦉",
   "🏝️",
   "🎲",
   "🐨",
   "🦁",
   "🐑",
   "☁️",
   "🐻",
   "🍎",
   "🎳",
   "🦊",
   "☀️",
   "🐢",
   "🏭",
   "🐮",
   "🚃",
   "🎶",
   "🪀",
   "🦓"
  ],
  "previous": "Lettre précédente",
  "next": "Lettre suivante",
  "grid": "Toutes les lettres",
  "one": "Une lettre",
  "hidePicture": "Cacher l'image",
  "showPicture": "Montrer l'image",
  "shuffle": "Mélanger",
  "inOrder": "En ordre",
  "card": "{letter} comme {word}"
 },
 "sentence": {
  "sample": "Le traversier a quitté le port sous la pluie.",
  "prompt": "Tapez une phrase à mélanger",
  "newSentence": "Nouvelle phrase",
  "check": "Vérifier",
  "right": "C'est la phrase!",
  "notYet": "Pas encore : continue d'essayer",
  "clear": "Recommencer",
  "help": "Touche les mots pour les mettre en ordre; touche un mot dans la phrase pour le renvoyer.",
  "bank": "Banque de mots",
  "line": "Ta phrase"
 },
 "memory": {
  "sources": {
   "animals": "Animaux",
   "food": "Aliments",
   "weather": "Météo",
   "library": "Vos images",
   "pairs": "Vos paires"
  },
  "pickTitle": "Choisissez de 2 à 12 images pour les paires",
  "choosePictures": "Choisir des images",
  "pairsLabel": "Paires, une par ligne : écrivez les deux moitiés séparées par un | (chat | cat), ou un seul mot qui va avec lui-même",
  "pairsSample": "chat | cat\nchien | dog\npoisson | fish\noiseau | bird\ncheval | horse\nsouris | mouse",
  "editPairs": "Modifier les paires",
  "savePairs": "Enregistrer les paires",
  "pairs": "Paires",
  "newGame": "Nouvelle partie",
  "turn": "À jouer : {team}",
  "team": "Équipe {n}",
  "matched": {
   "one": "{n} paire trouvée sur {total}",
   "other": "{n} paires trouvées sur {total}"
  },
  "done": "Toutes les paires sont trouvées!",
  "card": "Carte {n} : {what}",
  "faceDown": "face cachée",
  "teams": "Équipes",
  "cards": "Cartes",
  "oneTeam": "Toute la classe",
  "turns": {
   "one": "{n} tour",
   "other": "{n} tours"
  },
  "allIn": "Toutes les paires trouvées en {turns}!",
  "winner": "{team} gagne!",
  "tie": "Égalité!"
 },
 "quiz": {
  "sample": "Canada | 100 | Quelle est la capitale du Canada? | Ottawa\nCanada | 200 | Quel océan touche la Colombie-Britannique? | Le Pacifique\nCanada | 300 | Combien de provinces le Canada compte-t-il? | Dix\nSciences | 100 | Qu'est-ce que le soleil donne aux plantes? | De la lumière\nSciences | 200 | Qu'est-ce que la vapeur d'eau? | De l'eau à l'état gazeux\nSciences | 300 | Quelle planète appelle-t-on la planète rouge? | Mars\nMaths | 100 | 7 × 8 | 56\nMaths | 200 | Combien de côtés un hexagone a-t-il? | Six\nMaths | 300 | Quelle est la moitié de 3/4? | 3/8\nMots | 100 | Le contraire de « peu profond » | Profond\nMots | 200 | Un mot qui veut dire « très grand » | Énorme (ou gigantesque)\nMots | 300 | Combien de syllabes dans « traversier »? | Trois",
  "questionsLabel": "Questions, une par ligne : Catégorie | Points | Question | Réponse (ou collez à partir d'un tableur)",
  "importFile": "À partir d'un fichier…",
  "importTitle": "Choisissez un fichier .csv ou .txt de questions",
  "editQuestions": "Modifier les questions",
  "saveQuestions": "Enregistrer les questions",
  "teams": "Équipes",
  "team": "Équipe {n}",
  "showAnswer": "Afficher la réponse",
  "award": "+{pts} à {team}",
  "nobody": "Personne",
  "back": "Retour au tableau",
  "reset": "Nouvelle partie",
  "tile": "{cat} pour {pts}",
  "used": "déjà jouée",
  "teamName": "Nom de l'équipe {n}",
  "teamScore": "Pointage de {team}",
  "confirmReset": "Commencer une nouvelle partie? Toutes les questions reviennent et les pointages retombent à 0.",
  "winner": "{team} gagne!",
  "tie": "Égalité!",
  "empty": "Ajoutez des questions pour commencer : Catégorie | Points | Question | Réponse"
 },
 "connect": {
  "turn": "À jouer : {name}",
  "wins": "{name} gagne!",
  "tie": "Match nul",
  "red": "Rouge",
  "yellow": "Jaune",
  "column": "Laisser tomber dans la colonne {n}",
  "score": "Victoires",
  "ties": "Nuls",
  "cell": "Rangée {row}, colonne {col} : {what}",
  "empty": "vide"
 },
 "bingo": {
  "pictures": ["🍎 pomme", "🍌 banane", "🐻 ours", "🐝 abeille", "🚲 vélo", "🐦 oiseau", "📚 livres", "🦋 papillon", "🎂 gâteau", "🐱 chat", "🧀 fromage", "⏰ horloge", "☁️ nuage", "🐶 chien", "🦆 canard", "🐟 poisson", "🐸 grenouille", "🎁 cadeau", "🍇 raisins", "🎩 chapeau", "🏠 maison", "🔑 clé", "🍁 feuille d'érable", "🌙 lune", "🐙 pieuvre", "🦉 hibou", "✏️ crayon", "🍕 pizza", "🌈 arc-en-ciel", "🚀 fusée", "⛄ bonhomme de neige", "⭐ étoile", "☀️ soleil", "🌳 arbre", "🐋 baleine"],
  "modes": {
   "numbers": "Nombres de 1 à 75",
   "pictures": "Images",
   "words": "Vos mots"
  },
  "wordsLabel": "Mots, un par ligne (au moins 24)",
  "wordsSample": "port\ntraversier\népaulard\nhéron\nvarech\nmarée\npluie\nquai\ncanot\nsaumon\ngoéland\nphare\nancre\ncoucher de soleil\ntempête\nbaleine\ncrabe\ncoquillage\nvague\nbateau\nplage\nrocher\nbrume\nlune\nétoile\nforêt",
  "editWords": "Modifier les mots",
  "saveWords": "Enregistrer les mots",
  "call": "Tirer le suivant",
  "called": {
   "one": "{n} tiré",
   "other": "{n} tirés"
  },
  "last": "Dernier tiré",
  "start": "Touchez pour commencer le tirage",
  "allCalled": "Tout a été tiré",
  "newGame": "Nouvelle partie",
  "print": "Imprimer des cartes",
  "cards": "Cartes à imprimer",
  "free": "LIBRE",
  "say": "Annoncer",
  "autoSay": "Lire chaque tirage à voix haute",
  "title": "Bingo",
  "notEnough": "Ajoutez au moins 24 mots pour imprimer des cartes.",
  "confirmNew": "Commencer une nouvelle partie? Les tirages faits jusqu'ici sont effacés.",
  "board": "Tirés jusqu'ici"
 },
 "merge": {
  "score": "Pointage",
  "best": "Record",
  "newGame": "Nouvelle partie",
  "over": "Plus de coups possibles : pointage {n}",
  "won": "Tu as fait {n}! Continuer?",
  "help": "Glisse, ou utilise les flèches : les tuiles identiques fusionnent et doublent.",
  "board": "Tableau de fusion, pointage {n}",
  "startAt": "Commencer à",
  "keepGoing": "Continuer",
  "dirs": {
   "up": "Glisser vers le haut",
   "down": "Glisser vers le bas",
   "left": "Glisser vers la gauche",
   "right": "Glisser vers la droite"
  },
  "tile": "Rangée {row}, colonne {col} : {value}",
  "empty": "vide"
 },
 "wyr": {
  "modes": {
   "wyr": "Préférerais-tu",
   "qotd": "Question du jour"
  },
  "wyrList": [
   "Préférerais-tu pouvoir voler | ou respirer sous l'eau?",
   "Préférerais-tu avoir un épaulard | ou un pygargue à tête blanche comme animal?",
   "Préférerais-tu vivre dans un phare | ou dans une cabane dans un arbre?",
   "Préférerais-tu avoir toujours trop chaud | ou toujours trop froid?",
   "Préférerais-tu lire dans les pensées | ou être invisible?",
   "Préférerais-tu avoir de la neige toute l'année | ou l'été toute l'année?",
   "Préférerais-tu explorer le fond de l'océan | ou l'espace?",
   "Préférerais-tu ne jamais avoir de devoirs | ou ne jamais avoir à ranger?",
   "Préférerais-tu parler aux animaux | ou parler toutes les langues?",
   "Préférerais-tu prendre le traversier | ou un hydravion?"
  ],
  "qotdList": [
   "Qu'est-ce qui t'a fait sourire cette semaine?",
   "Si tu pouvais inventer un nouveau congé, ce serait quoi?",
   "Quelle est la meilleure façon de passer une journée de pluie?",
   "Quel animal serait le meilleur animal de classe, et pourquoi?",
   "Que ferais-tu avec une heure de plus chaque jour?",
   "Quelle habileté aimerais-tu apprendre cette année?",
   "Qui aide notre école, et comment?",
   "Si tu écrivais un livre, de quoi parlerait-il?"
  ],
  "next": "Question suivante",
  "previous": "Question précédente",
  "votes": "Touchez pour voter",
  "reset": "Effacer les votes",
  "editList": "Modifier les questions",
  "listLabel": "Questions, une par ligne (pour « Préférerais-tu », mettez un | entre les deux choix)",
  "saveList": "Enregistrer les questions",
  "or": "ou",
  "askPrefix": "Préférerais-tu",
  "count": {
   "one": "{n} vote",
   "other": "{n} votes"
  },
  "voteFor": "Voter pour : {choice}",
  "position": "Question {n} sur {total}"
 },
 "xylophone": {
  "labels": {
   "letters": "Lettres",
   "solfege": "Do ré mi",
   "numbers": "Chiffres",
   "none": "Sans étiquettes"
  },
  "show": "Afficher",
  "bar": "Jouer {note}",
  "help": "Touche les lames, ou appuie sur les touches 1 à 8.",
  "song": "Chanson",
  "freePlay": "Jeu libre",
  "songs": {
   "hotCrossBuns": "Petits pains chauds",
   "mary": "Marie avait un petit agneau",
   "twinkle": "Ah! vous dirai-je, maman",
   "ode": "Hymne à la joie",
   "row": "Rame, rame, rameurs, ramez"
  },
  "playIt": "La faire jouer",
  "stop": "Arrêter",
  "again": "Recommencer",
  "next": "Prochaine : {note}",
  "done": "Tu as joué toute la chanson!",
  "notes": "Les notes de la chanson",
  "high": "{note} aigu",
  "solfege": [
   "do",
   "ré",
   "mi",
   "fa",
   "sol",
   "la",
   "si",
   "do"
  ]
 },
 "rhythm": {
  "play": "Jouer",
  "stop": "Arrêter",
  "clear": "Effacer",
  "tempo": "Tempo",
  "steps": "Pas",
  "step": "{voice}, temps {n} : {state}",
  "on": "activé",
  "off": "désactivé",
  "bpm": "{n} battements par minute",
  "presets": {
   "rock": "Rythme rock",
   "clap": "On tape des mains",
   "march": "Marche",
   "empty": "Vide"
  },
  "startFrom": "Partir de"
 },
 "scoreboard": {
  "team": "Équipe {n}",
  "nameLabel": "Nom de l'équipe {n}",
  "scoreLabel": {
   "one": "{team} : {n} point. Touchez pour ajouter {step}",
   "other": "{team} : {n} points. Touchez pour ajouter {step}"
  },
  "minus": "Retirer un point à {team}",
  "plus": "Donner un point à {team}",
  "addTeam": "+ Équipe",
  "removeTeam": "− Équipe",
  "reset": "Remettre les pointages à zéro"
 },
 "sudoku": {
  "title": "Sudoku",
  "size": "Taille",
  "level": "Niveau",
  "levels": {
   "easy": "Facile",
   "medium": "Moyen",
   "hard": "Difficile"
  },
  "newPuzzle": "Nouvelle grille",
  "check": "Vérifier",
  "hint": "Indice",
  "print": "Imprimer",
  "erase": "Effacer cette case",
  "cell": "Rangée {row}, colonne {col} : {value}",
  "empty": "vide",
  "solved": "Réussi! Chaque rangée, colonne et région est bonne.",
  "wrong": {
   "one": "{n} case n'est pas encore bonne",
   "other": "{n} cases ne sont pas encore bonnes"
  },
  "allRight": "Tout est bon jusqu'ici",
  "progress": {
   "one": "{n} case remplie sur {total}",
   "other": "{n} cases remplies sur {total}"
  },
  "answers": "Réponses"
 },
 "checkers": {
  "red": "Rouge",
  "black": "Noir",
  "turn": "À jouer : {name}",
  "wins": "{name} gagne!",
  "jumpAgain": "{name} : continue de sauter avec le même pion",
  "mustJumpNow": "il faut sauter",
  "mustJump": "Les sauts sont obligatoires",
  "square": "Rangée {row}, colonne {col}",
  "moveHere": "aller ici",
  "pieceOf": "pion de {name}",
  "kingOf": "dame de {name}"
 },
 "dots": {
  "size": "Taille",
  "sizes": {
   "small": "Petit",
   "medium": "Moyen",
   "large": "Grand"
  },
  "teams": "Équipes",
  "teamsN": "{n} équipes",
  "team": "Équipe {n}",
  "turn": "À jouer : {team}",
  "wins": "{team} gagne!",
  "tie": "Égalité!",
  "line": "Tracer un trait du point {from} au point {to}",
  "drawn": "Trait du point {from} au point {to}, tracé"
 },
 "coords": {
  "modes": {
   "plot": "Placer des points",
   "ships": "Navires cachés"
  },
  "quadrants": "Grille",
  "first": "Premier quadrant",
  "four": "Les quatre quadrants",
  "type": "Taper un point",
  "typeHint": "3; 4",
  "plot": "Placer",
  "call": "Annoncer",
  "join": "Relier les points",
  "point": "Point {at}",
  "plotted": "point {name}",
  "results": {
   "miss": "À l'eau",
   "hit": "Touché!",
   "sunk": "Touché, coulé!"
  },
  "shipsHelp": "Quatre navires sont cachés sur la grille. Annoncez un point, comme (3; 4).",
  "calls": {
   "one": "{n} coup",
   "other": "{n} coups"
  },
  "sunkCount": {
   "one": "{n} navire coulé sur {total}",
   "other": "{n} navires coulés sur {total}"
  },
  "allSunk": "Tous les navires trouvés en {n} coups!",
  "reveal": "Montrer les navires",
  "hide": "Cacher les navires",
  "pair": "({x}; {y})"
 },
 "scramble": {
  "sample": "couleur\nvoisin\nquai\ncentre\npréféré\nvoyager\nbeaucoup\npourquoi",
  "wordsLabel": "Mots d'orthographe, un par ligne",
  "saveWords": "Enregistrer les mots",
  "editWords": "Modifier les mots",
  "empty": "Ajoutez les mots d'orthographe de la semaine pour commencer.",
  "position": "Mot {n} sur {total}",
  "solved": {
   "one": "{n} réussi",
   "other": "{n} réussis"
  },
  "yourWord": "Ton mot",
  "letters": "Lettres à utiliser",
  "check": "Vérifier",
  "right": "Bien écrit!",
  "notYet": "Pas encore : touche une lettre pour la renvoyer",
  "hear": "L'entendre",
  "firstLetter": "Première lettre",
  "again": "Mélanger de nouveau",
  "previous": "Mot précédent",
  "next": "Mot suivant"
 },
 "wotd": {
  "sample": "curieux | cu·rieux | adjectif | qui veut savoir ou apprendre quelque chose | La loutre curieuse regarde dans le canot.\nénorme | é·norme | adjectif | très, très grand | Une énorme vague est entrée dans le port.\nfragile | fra·gile | adjectif | qui se brise facilement | Emballe les œufs avec soin : ils sont fragiles.\npersévérer | per·sé·vé·rer | verbe | continuer d'essayer même quand c'est difficile | Elle a persévéré jusqu'à ce que le casse-tête soit fini.\nobserver | ob·ser·ver | verbe | regarder avec attention | Nous avons observé les cuvettes de marée à marée basse.\nvif | vif | adjectif | très brillant ou très clair | Le coucher de soleil était d'un orange vif.\nprudent | pru·dent | adjectif | qui fait attention pour éviter le danger | Sois prudent dans les marches glacées.\nbruine | bruine | nom | pluie très fine | La bruine a duré tout l'après-midi.\nimpatient | im·pa·tient | adjectif | qui a très hâte de faire quelque chose | La classe était impatiente de commencer l'expérience.\nhésiter | hé·si·ter | verbe | prendre un moment avant de faire quelque chose | N'hésite pas à demander de l'aide.\nagile | a·gile | adjectif | qui bouge vite et avec légèreté | L'écureuil agile sautait d'une branche à l'autre.\nréfléchir | ré·flé·chir | verbe | penser avec attention | Il a réfléchi à la devinette toute la récréation.",
  "listLabel": "Mots, un par ligne : mot | syllabes | classe de mot | sens | phrase d'exemple",
  "editList": "Modifier les mots",
  "saveList": "Enregistrer les mots",
  "today": "Mot du jour",
  "previous": "Mot précédent",
  "next": "Mot suivant",
  "meaning": "Sens",
  "example": "Exemple",
  "used": "Nombre de fois qu'on l'a utilisé aujourd'hui",
  "usedLabel": {
   "one": "On l'a utilisé {n} fois aujourd'hui",
   "other": "On l'a utilisé {n} fois aujourd'hui"
  },
  "addUse": "On l'a utilisé!",
  "showMeaning": "Afficher le sens",
  "hideMeaning": "Cacher le sens"
 },
 "graph": {
  "modes": {
   "bar": "Diagramme à bandes",
   "picto": "Pictogramme",
   "pie": "Diagramme circulaire",
   "trend": "Diagramme à ligne brisée",
   "line": "Diagramme à points"
  },
  "nothingYet": "Rien de compté pour l'instant",
  "sampleTitle": "Notre météo préférée",
  "sample": [
   "Ensoleillé | 7",
   "Pluvieux | 4",
   "Neigeux | 9",
   "Venteux | 3",
   "Brumeux | 2"
  ],
  "count": "Nombre d'élèves",
  "titleLabel": "Titre du diagramme",
  "symbol": "Symbole",
  "eachIs": "Chaque symbole vaut",
  "key": "Légende : {symbol} = {n}",
  "from": "De",
  "to": "À",
  "newRow": "Groupe {n}",
  "rowName": "Nom du groupe {n}",
  "less": "Un de moins pour {label}",
  "more": "Un de plus pour {label}",
  "remove": "Retirer {label}",
  "addRow": "+ Ajouter un groupe",
  "total": "Total : {n}",
  "summary": "{title} : {items}",
  "addMark": "{n} : {count}. Touchez pour en ajouter un",
  "removeMark": "En retirer un à {n}",
  "plotHelp": "Touchez au-dessus d'un nombre pour ajouter un ×; − en retire un."
 },
 "fcircles": {
  "add": "+ Cercle",
  "remove": "− Cercle",
  "labels": "Étiqueter les morceaux",
  "compare": "Comparer",
  "circle": "Cercle {n}",
  "piece": "Cercle {n}, morceau {k} sur {d}",
  "pieces": "Morceaux du cercle {n}",
  "oneWhole": "1 entier",
  "parts": "{n} morceaux",
  "whole": "un entier",
  "signLabel": "{a} {sign} {b}"
 },
 "cards": {
  "modes": {
   "deal": "Phrases mathématiques",
   "war": "Bataille"
  },
  "count": "Cartes",
  "op": "Opération",
  "ops": [
   "Additionner",
   "Soustraire",
   "Multiplier"
  ],
  "faces": "Figures (V 11, D 12, R 13)",
  "negRed": "Les cartes rouges sont négatives",
  "deal": "Distribuer",
  "dealAgain": "Distribuer de nouveau",
  "dealHelp": "Distribuez des cartes, puis trouvez la réponse ensemble.",
  "thinkFirst": "Trouvez la réponse, puis affichez-la.",
  "show": "Afficher la réponse",
  "left": {
   "one": "{n} carte restante",
   "other": "{n} cartes restantes"
  },
  "team": "Équipe {n}",
  "teamName": "Nom de l'équipe {n}",
  "flip": "Retourner des cartes",
  "wins": "{team} gagne la manche!",
  "tie": "Égalité : retournez de nouveau",
  "warHelp": "Chaque équipe retourne des cartes. Le plus grand total gagne la manche.",
  "card": "{rank} de {suit}, valeur {value}",
  "suits": [
   "pique",
   "cœur",
   "carreau",
   "trèfle"
  ],
  "ranks": [
   "A",
   "V",
   "D",
   "R"
  ]
 },
 "notes": {
  "clef": "Clé",
  "clefs": {
   "treble": "Clé de sol",
   "bass": "Clé de fa",
   "both": "Les deux clés"
  },
  "range": "Notes",
  "ranges": {
   "staff": "Sur la portée",
   "ledger": "Avec des lignes supplémentaires"
  },
  "namesLabel": "Répondre avec",
  "answers": "Noms des notes",
  "letters": "Lettres",
  "solfege": "Do ré mi",
  "sound": "Faire jouer la note",
  "whatNote": "Une note sur la portée en {clef}. Laquelle est-ce?",
  "staffs": {
   "treble": "clé de sol",
   "bass": "clé de fa"
  },
  "noteIs": "La note est {name}",
  "ask": "Quelle est cette note?",
  "right": "Bravo! C'est {name}.",
  "wrong": "Pas tout à fait : c'est {name}.",
  "next": "Note suivante",
  "hear": "L'entendre",
  "score": "{right} bonnes réponses sur {tries}",
  "streak": "série de {n} (record {best})",
  "resetScore": "Remettre le pointage à zéro"
 },
 "tangram": {
  "puzzle": "Casse-tête",
  "free": "Jeu libre",
  "puzzles": {
   "square2": "Un carré avec 2 pièces",
   "triangle2": "Un triangle avec 2 pièces",
   "para2": "Un parallélogramme avec 2 pièces",
   "square3": "Un carré avec 3 pièces",
   "house": "Une maison",
   "boat": "Un voilier",
   "diamond": "Un grand carré avec 2 pièces",
   "triangle5": "Un grand triangle avec 5 pièces",
   "square7": "Un carré avec les 7 pièces"
  },
  "turn": "Tourner",
  "flip": "Retourner",
  "hint": "Indice",
  "startAgain": "Recommencer",
  "help": "Glissez les pièces sur le tapis. Touchez deux fois une pièce pour la tourner.",
  "fill": "Remplissez la forme foncée avec des pièces. Touchez deux fois pour tourner; Indice place une pièce.",
  "solved": "Bravo! Essayez le prochain casse-tête.",
  "piece": "{name} : glissez, ou utilisez les flèches; R pour tourner, F pour retourner",
  "names": {
   "big": "Grand triangle",
   "mid": "Triangle moyen",
   "small": "Petit triangle",
   "square": "Carré",
   "para": "Parallélogramme"
  }
 },
 "protractor": {
  "shape": "Forme",
  "half": "Demi-cercle",
  "square": "Équerre",
  "full": "Cercle complet",
  "angle": {
   "one": "Rapporteur d'angle qui montre un angle de {n} degré",
   "other": "Rapporteur d'angle qui montre un angle de {n} degrés"
  },
  "arm": "Bras {n} : glissez, ou utilisez les flèches",
  "kinds": {
   "acute": "aigu",
   "right": "droit",
   "obtuse": "obtus",
   "straight": "plat",
   "reflex": "rentrant"
  }
 },
 "ruler": {
  "length": "Longueur",
  "lengths": {
   "15": "15 cm",
   "30": "30 cm",
   "100": "1 mètre"
  },
  "measure": "Mesure : {cm} cm ({mm} mm)",
  "marker": "Fin de la mesure : glissez, ou utilisez les flèches",
  "ruler": "Règle de {n} centimètres"
 },
 "french": {
  "set": "Mots",
  "sets": {
   "couleurs": "Les couleurs",
   "nombres": "Les nombres de 0 à 20",
   "jours": "Les jours",
   "mois": "Les mois",
   "animaux": "Les animaux",
   "meteo": "La météo",
   "salutations": "Les salutations",
   "classe": "La classe",
   "famille": "La famille",
   "vetements": "Les vêtements",
   "own": "Mes mots"
  },
  "modes": {
   "cards": "Cartes",
   "quiz": "Quiz"
  },
  "english": "Afficher l'anglais",
  "previous": "Mot précédent",
  "next": "Mot suivant",
  "hear": "L'entendre",
  "which": "Quel mot français va avec ceci?",
  "right": "Bravo! C'est la bonne réponse.",
  "wrong": "Pas tout à fait : c'est « {word} ».",
  "nextQuestion": "Suivant",
  "score": "{right} bonnes réponses sur {tries}",
  "ownLabel": "Un par ligne : français | anglais | émoji (comme : le chat | the cat | 🐱)",
  "saveOwn": "Enregistrer les mots",
  "editOwn": "Modifier mes mots",
  "empty": "Ajoutez au moins deux mots pour commencer."
 },
 "algebra": {
  "tiles": {
   "x2": "tuile x²",
   "xh": "tuile x horizontale",
   "xv": "tuile x verticale",
   "one": "tuile 1"
  },
  "positive": "positive",
  "negative": "négative",
  "add": "Ajouter une {tile} {sign}",
  "equation": "Tapis d'équation",
  "zeroPairs": "Retirer les paires nulles",
  "mat": "Tuiles algébriques qui montrent {expr}",
  "tray": "Tuiles",
  "help": "Glissez des tuiles sur le tapis. Touchez deux fois une tuile pour changer son signe; glissez-la dans le plateau pour la ranger."
 },
 "spectrogram": {
  "start": "Commencer à écouter",
  "stop": "Arrêter",
  "help": "Allumez le micro, puis chantez, sifflez ou jouez.",
  "listening": "À l'écoute. Rien n'est enregistré ni envoyé nulle part.",
  "denied": "Le micro est bloqué. Autorisez-le dans le navigateur pour utiliser cet outil.",
  "none": "Aucun micro n'est disponible dans ce navigateur.",
  "high": "Aigu",
  "low": "Grave",
  "label": "Un spectrogramme du son dans la classe"
 },
 "melody": {
  "cell": "{note}, temps {n} : {state}"
 },
 "chords": {
  "major": "Majeur",
  "minor": "Mineur",
  "arpeggio": "Une note à la fois (arpège)",
  "play": "Jouer l'accord",
  "keys": "Touches du piano",
  "key": "Un accord sur {note}",
  "names": [
   "do",
   "do♯",
   "ré",
   "mi♭",
   "mi",
   "fa",
   "fa♯",
   "sol",
   "la♭",
   "la",
   "si♭",
   "si"
  ],
  "name": "{root} {quality}",
  "majorName": "majeur",
  "minorName": "mineur"
 },
 "drums": {
  "pads": {
   "kick": "Grosse caisse",
   "snare": "Caisse claire",
   "hihat": "Charleston",
   "clap": "Claquement",
   "tomHigh": "Tom aigu",
   "tomLow": "Tom grave",
   "cowbell": "Cloche",
   "cymbal": "Cymbale"
  },
  "record": "Enregistrer",
  "stop": "Arrêter",
  "play": "Jouer la boucle",
  "clearLoop": "Effacer la boucle",
  "tempo": "Tempo",
  "bpm": "{n} battements par minute",
  "recording": "Enregistrement : touchez les pads",
  "hits": {
   "one": "{n} coup dans la boucle",
   "other": "{n} coups dans la boucle"
  }
 },
 "media": {
  "unavailable": "Aucune ressource à afficher",
  "choosePdf": "Choisir un PDF",
  "clearInk": "Effacer l’encre", "clearInkLabel": "Effacer l’encre de cette page", "clearInkConfirm": "Effacer l’encre de cette page? On ne pourra pas la récupérer.",
  "chooseMusic": "Choisir de la musique ou un son",
  "chooseVideoFile": "Choisir un fichier vidéo",
  "choosePicture": "Choisir une image",
  "chooseSlides": "Choisir une image",
  "slidesHelp": "Le diaporama fait défiler toutes les images du dossier de cette image.",
  "opening": "Ouverture…",
  "error": "Ce fichier n'a pas pu être ouvert.",
  "reconnect": "Reconnecter",
  "reconnectHelp": "Reconnectez votre dossier pour montrer ce fichier",
  "missing": "Ce fichier n'est plus dans la Bibliothèque",
  "change": "Changer",
  "page": "Page {n} sur {total}",
  "previousPage": "Page précédente",
  "nextPage": "Page suivante",
  "zoomIn": "Agrandir",
  "zoomOut": "Réduire",
  "fit": "Ajuster",
  "play": "Lire",
  "pause": "Pause",
  "loop": "Répéter",
  "volume": "Volume",
  "seek": "Position",
  "previous": "Image précédente",
  "next": "Image suivante",
  "seconds": "Secondes par image",
  "of": "{n} sur {total}",
  "or": "ou"
 },
 "rollCall": {
  "title": "Touche ton nom quand tu arrives",
  "here": {
   "one": "{n} présent sur {total}",
   "other": "{n} présents sur {total}"
  },
  "missing": "Pas encore arrivés",
  "showMissing": "Qui n'est pas encore arrivé?",
  "hideMissing": "Cacher la liste",
  "everyone": "Tout le monde est là!",
  "reset": "Recommencer",
  "noStudents": "Ajoutez vos élèves; ensuite ils touchent leur nom en entrant.",
  "addStudents": "Ajouter des élèves",
  "arrived": "{name} : arrivée à {time}"
 },
 "todos": {
  "title": "À faire",
  "add": "Ajouter une tâche",
  "placeholder": "Qu'est-ce qu'il faut faire?",
  "clearDone": "Effacer ce qui est fait",
  "left": {
   "one": "{n} restante",
   "other": "{n} restantes"
  },
  "remove": "Retirer « {text} »",
  "empty": "Rien à faire. Ajoutez une tâche ci-dessus."
 },
 "lunch": {
  "title": "Le dîner aujourd'hui",
  "choices": [
   "Dîner chaud",
   "Dîner de la maison"
  ],
  "help": "Touche ton nom pour choisir; touche de nouveau pour changer.",
  "notChosen": "Pas choisi",
  "summary": "{choice} : {n}",
  "copy": "Copier pour le secrétariat",
  "copied": "Les nombres pour le dîner sont copiés",
  "editChoices": "Modifier les choix",
  "choicesLabel": "Choix, un par ligne",
  "saveChoices": "Enregistrer les choix",
  "reset": "Recommencer",
  "noStudents": "Ajoutez vos élèves; ensuite ils touchent leur nom pour choisir leur dîner.",
  "addStudents": "Ajouter des élèves"
 },
 "stations": {
  "stationsDefault": [
   "Lecture guidée",
   "Étude de mots",
   "Écoute de lecture",
   "Écriture"
  ],
  "makeGroups": "Faire des équipes",
  "remix": "Nouvelles équipes",
  "start": "Démarrer",
  "pause": "Pause",
  "next": "Rotation suivante",
  "minutes": "Minutes à chaque atelier",
  "rotation": "Rotation {n} sur {total}",
  "group": "Équipe {n}",
  "done": "Toutes les équipes sont passées à chaque atelier",
  "editStations": "Modifier les ateliers",
  "stationsLabel": "Ateliers, un par ligne",
  "saveStations": "Enregistrer les ateliers",
  "noStudents": "Ajoutez vos élèves, puis faites des équipes pour les ateliers.",
  "addStudents": "Ajouter des élèves",
  "timeLeft": "Temps restant : {time}"
 },
 "seating": {
  "front": "Avant de la classe",
  "layouts": {
   "rows": "Rangées",
   "pairs": "En paires",
   "groups": "Îlots de 4",
   "ushape": "En U"
  },
  "layout": "Disposition",
  "layoutConfirm": "Commencer une nouvelle disposition? Tout le monde perd sa place.",
  "add": {
   "desk": "Pupitre",
   "pair": "Paire de pupitres",
   "table4": "Table de 4",
   "round": "Table ronde"
  },
  "addLabel": "Ajouter : {kind}",
  "random": "Places au hasard",
  "clear": "Libérer les places",
  "unseated": {
   "one": "{n} sans place",
   "other": "{n} sans place"
  },
  "everyone": "Tout le monde a une place",
  "help": "Touchez un nom, puis une place. Glissez les pupitres pour les déplacer; glissez-en un dans la corbeille pour le retirer.",
  "seat": "Place {n} à ce pupitre : {name}",
  "emptySeat": "libre",
  "pickedUp": "Sélection : {name}. Touchez une place",
  "unseat": "Retirer {name} de sa place",
  "bin": "Déposez un pupitre ici pour le retirer",
  "noStudents": "Ajoutez vos élèves, puis placez-les sur le plan.",
  "addStudents": "Ajouter des élèves",
  "print": "Imprimer",
  "printTitle": "Plan de classe"
 },
 "tenFrame": {
  "one": "Un cadre",
  "two": "Deux cadres",
  "flash": "Éclair",
  "flashHelp": "Montre le cadre pendant 2 secondes",
  "showAgain": "Le remontrer",
  "hideCount": "Cacher le nombre",
  "showCount": "Afficher le nombre",
  "count": {
   "one": "{n} jeton",
   "other": "{n} jetons"
  },
  "parts": "Rouges : {a} · jaunes : {b}",
  "fill": "Remplir",
  "cell": "Cadre {f}, case {n} : {what}",
  "empty": "vide",
  "red": "jeton rouge",
  "yellow": "jeton jaune",
  "hidden": "Combien?"
 },
 "rekenrek": {
  "string": "Collier de {n} perles : touchez une perle, ou utilisez les flèches",
  "modes": {
   "rekenrek": "Rekenrek (2 rangées)",
   "abacus": "Boulier (10 rangées)",
   "string20": "Collier de perles (20)",
   "string100": "Collier de perles (100)"
  },
  "total": "Total : {n}",
  "hidden": "Combien?",
  "hideTotal": "Cacher le total",
  "showTotal": "Afficher le total",
  "row": {
   "one": "Rangée {r} : {n} perle glissée",
   "other": "Rangée {r} : {n} perles glissées"
  },
  "bead": "Rangée {r}, perle {n}"
 },
 "arrays": {
  "rows": "Rangées",
  "cols": "Colonnes",
  "mode": "Afficher en",
  "modes": {
   "dots": "Points",
   "area": "Modèle d'aire"
  },
  "split": "Séparer",
  "splitHelp": "Touchez entre les colonnes ou les rangées pour séparer la disposition rectangulaire",
  "unsplit": "Pas de séparation",
  "hideTotal": "Cacher le total",
  "showTotal": "Afficher le total",
  "gapRow": "Séparer après la rangée {n}",
  "gapCol": "Séparer après la colonne {n}"
 },
 "geoboard": {
  "size": "Clous",
  "colour": "Couleur d'élastique {n}",
  "newBand": "Nouvel élastique",
  "undo": "Annuler le dernier clou",
  "measure": "Afficher l'aire et le périmètre",
  "hideMeasure": "Cacher les mesures",
  "area": "Aire : {a} unités carrées",
  "perimeter": "Périmètre : {p} unités",
  "perimeterApprox": "Périmètre : environ {p} unités",
  "peg": "Clou {x}, {y}",
  "help": "Touchez des clous pour tendre un élastique; touchez le premier clou de nouveau pour le fermer."
 },
 "patternBlocks": {
  "names": {
   "hexagon": "hexagone",
   "trapezoid": "trapèze",
   "rhombus": "losange bleu",
   "triangle": "triangle",
   "square": "carré",
   "thin": "losange mince"
  },
  "add": "Ajouter : {name}",
  "help": "Glissez des formes sur le tapis; touchez deux fois une forme pour la tourner. Glissez-la dans le plateau pour la ranger.",
  "tray": "Formes",
  "mat": "Tapis de blocs-formes"
 },
 "wordSearch": {
  "words": "Mots",
  "sample": "épaulard / traversier / port / pluie / varech / héron / marée / quai",
  "wordsLabel": "Mots à cacher, un par ligne",
  "levels": {
   "easy": "Facile",
   "medium": "Moyen",
   "hard": "Difficile"
  },
  "size": "Grille",
  "level": "Niveau",
  "newPuzzle": "Nouvelle grille",
  "edit": "Modifier les mots",
  "save": "Créer la grille",
  "found": {
   "one": "{n} sur {total} trouvé",
   "other": "{n} sur {total} trouvés"
  },
  "allFound": "Tous les mots sont trouvés!",
  "help": "Touche la première lettre d'un mot, puis sa dernière lettre.",
  "skipped": "Pas pu être placés : {words}",
  "print": "Imprimer",
  "title": "Mots cachés",
  "letter": "Rangée {r}, colonne {c} : {letter}"
 },
 "wordGuess": {
  "title": "Devine le mot",
  "secretPrompt": "Tapez le mot secret (les élèves regardent ailleurs)",
  "newWord": "Nouveau mot",
  "fromList": "Piger dans ma liste",
  "listLabel": "Mots à piger, un par ligne",
  "saveList": "Enregistrer la liste",
  "editList": "Modifier la liste",
  "left": {
   "one": "{n} morceau de bonhomme de neige restant",
   "other": "{n} morceaux de bonhomme de neige restants"
  },
  "won": "Bravo : {word}!",
  "lost": "Le bonhomme de neige est fini! Le mot était {word}.",
  "letter": "Proposer {letter}",
  "sample": "varech\ntraversier\ngoéland\nport\nflaque\nforêt",
  "empty": "Choisissez un mot secret pour commencer.",
  "theme": "Mots tirés de",
  "clue": "Indice : {clue}",
  "typeWord": "Taper un mot secret",
  "secretLabel": "Mot secret (caché pendant que vous tapez)",
  "secretShort": "Mot secret",
  "spoken": { "one": "{n} lettre : {letters}", "other": "{n} lettres : {letters}" },
  "blank": "vide",
  "space": "espace",
  "start": "Commencer",
  "themes": {
   "animals": { "name": "Animaux", "clue": "un animal", "words": ["castor", "orignal", "saumon", "épaulard", "aigle", "raton laveur", "porc-épic", "loutre", "caribou", "morse", "pieuvre", "colibri", "écureuil", "méduse", "hippocampe"] },
   "science": { "name": "Sciences", "clue": "un mot de science", "words": ["aimant", "gravité", "liquide", "solide", "vapeur", "fossile", "énergie", "planète", "volcan", "fusion", "congélation", "évaporation", "squelette", "microscope", "expérience"] },
   "weather": { "name": "Météo", "clue": "la météo", "words": ["arc-en-ciel", "tonnerre", "blizzard", "bruine", "flaque", "parapluie", "flocon", "soleil", "grêle", "tornade", "éclair", "prévisions", "température", "brouillard", "vent"] },
   "canada": { "name": "Lieux au Canada", "clue": "un lieu au Canada", "words": ["Ontario", "Manitoba", "Yukon", "Nunavut", "Québec", "Alberta", "Saskatchewan", "Toronto", "Vancouver", "Halifax", "Winnipeg", "Ottawa", "Victoria", "Terre-Neuve", "Montréal"] },
   "school": { "name": "À l’école", "clue": "à l’école", "words": ["sac à dos", "crayon", "gomme", "bibliothèque", "ciseaux", "calculatrice", "cahier", "récréation", "devoirs", "gymnase", "tableau", "pupitre", "dictionnaire", "règle", "casier"] },
   "own": { "name": "Ma propre liste" }
  }
 },
 "storyDice": {
  "roll": "Lancer les dés à histoires",
  "kinds": {
   "who": "Qui",
   "where": "Où",
   "problem": "Problème",
   "object": "Objet"
  },
  "lists": {
   "who": [
    "un renard curieux",
    "un pirate",
    "un robot",
    "un chiot perdu",
    "une grand-mère",
    "un dragon",
    "une nouvelle élève",
    "une scientifique",
    "un corbeau qui parle",
    "des jumeaux"
   ],
   "where": [
    "dans un phare",
    "dans une forêt pluviale",
    "sur le traversier",
    "dans un château",
    "dans l'espace",
    "dans un aréna",
    "au port",
    "sous la mer",
    "sur une montagne enneigée",
    "dans une bibliothèque la nuit"
   ],
   "problem": [
    "une tempête approche",
    "la carte a disparu",
    "quelqu'un est perdu",
    "il y a une panne de courant",
    "une porte secrète apparaît",
    "le bateau prend l'eau",
    "personne ne les croit",
    "le temps s'arrête",
    "on entend un bruit étrange",
    "le trésor a disparu"
   ],
   "object": [
    "une clé dorée",
    "une lampe de poche",
    "un message dans une bouteille",
    "un crayon magique",
    "une vieille carte",
    "une boussole",
    "un sac à dos",
    "une plume",
    "un téléphone",
    "un télescope"
   ]
  },
  "editLists": "Modifier les dés",
  "listLabel": "{kind} : un par ligne",
  "save": "Enregistrer",
  "prompt": "Écris une histoire sur {who} {where}. Le problème : {problem}. Ce qui aide : {object}."
 },
 "link": {
  "toScreen": "Mène à cet écran",
  "orScreen": "Ou aller à un écran de cette pile :",
  "screenGone": "Cet écran a été supprimé.",
  "chooseAgain": "Choisir de nouveau",
  "label": "Lien vers un site Web"
 },
 "clock": {
  "timeIs": "Il est {time}"
 },
 "soundWaves": {
  "notes": [
   "do",
   "ré",
   "mi",
   "fa",
   "sol",
   "la",
   "si",
   "do"
  ],
  "keys": "Notes",
  "line": "Afficher l'onde",
  "air": "L'air qui bouge dans une onde sonore pour {note}",
  "help": "Chaque point est un peu d'air. Il va seulement d'avant en arrière, mais les bandes d'air comprimé avancent. Les notes plus aiguës font des ondes plus courtes et plus rapides."
 },
 "ticket": {
  "questionLabel": "La question",
  "placeholder": "Qu'as-tu appris aujourd'hui?",
  "presets": [
   "Qu'as-tu appris aujourd'hui?",
   "Quelle question te poses-tu encore?",
   "Qu'est-ce qui était le plus difficile aujourd'hui?",
   "Comment l'expliquerais-tu à un ami ou une amie?"
  ],
  "ask": "Poser la question",
  "goLive": "Réponses sur les appareils des élèves",
  "liveHelp": "Les élèves peuvent répondre sur leur propre appareil, avec un code.",
  "paper": "Choisissez comment répondre. Discutez à deux, dessinez ou écrivez sur papier.",
  "held": "Les réponses sont masquées au tableau. Consultez la classe avant de les montrer.",
  "count": {
   "one": "{n} réponse",
   "other": "{n} réponses"
  },
  "answers": "Réponses, sans noms",
  "closed": "Les réponses sont fermées.",
  "hide": "Cacher les réponses",
  "show": "Afficher les réponses",
  "close": "Fermer les réponses",
  "reopen": "Ouvrir les réponses",
  "clear": "Effacer les réponses",
  "end": "Terminer"
 }
};
