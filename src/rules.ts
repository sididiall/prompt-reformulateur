// Composants et intentions du cours « anatomie du prompt », avec les garde-fous
// repris du plugin workflow-guard (BLOCS :4586, TECHNIQUES :4602, R1-R6 :4749).

export interface Intention {
  label: string;
  quand: string;
  base: "decrypter" | "explorer" | "analyser" | "structurer" | "controler";
  consigne: string;
}

export const INTENTIONS: Record<string, Intention> = {
  rediger: {
    label: "Rédiger un texte neuf",
    quand: "e-mail, article, compte rendu, proposition",
    base: "structurer",
    consigne: "Rédige un texte neuf, sans reprendre le libellé de la demande.",
  },
  expliquer: {
    label: "Expliquer un sujet",
    quand: "faire comprendre une notion à quelqu'un",
    base: "decrypter",
    consigne:
      "Explique avec des mots simples, avec un exemple concret à la fin.",
  },
  comparer: {
    label: "Comparer des options",
    quand: "choisir entre plusieurs solutions",
    base: "explorer",
    consigne:
      "Compare au moins deux options sur les mêmes critères, puis indique laquelle convient.",
  },
  decider: {
    label: "Recommander une option",
    quand: "trancher avec une justification",
    base: "analyser",
    consigne:
      "Recommande une seule option et justifie-la par les critères du contexte.",
  },
  analyser: {
    label: "Analyser des données",
    quand: "tirer des conclusions de chiffres",
    base: "analyser",
    consigne:
      "Appuie chaque conclusion sur un chiffre ou un fait présent dans le contexte.",
  },
  planifier: {
    label: "Planifier des étapes",
    quand: "programme, planning, feuille de route",
    base: "structurer",
    consigne: "Ordonne les étapes avec une durée pour chacune.",
  },
  structurer: {
    label: "Réorganiser un contenu",
    quand: "ranger un texte existant dans un format",
    base: "structurer",
    consigne:
      "Conserve le contenu d'origine et change seulement son organisation.",
  },
  extraire: {
    label: "Extraire des données",
    quand: "sortir des champs d'un document",
    base: "analyser",
    consigne: "Rends un tableau, une ligne par élément, sans rien inventer.",
  },
  decrypter: {
    label: "Décrypter un document",
    quand: "dire ce que dit réellement un texte",
    base: "decrypter",
    consigne: "Cite le passage qui fonde chaque affirmation.",
  },
  explorer: {
    label: "Explorer des possibilités",
    quand: "lister des idées sans décider",
    base: "explorer",
    consigne: "Propose au moins trois pistes distinctes sans trancher.",
  },
  controler: {
    label: "Contrôler un livrable",
    quand: "trouver ce qui cloche",
    base: "controler",
    consigne: "Rattache chaque défaut signalé à un passage précis.",
  },
  corriger: {
    label: "Corriger un texte",
    quand: "réécrire sans fautes ni lourdeurs",
    base: "controler",
    consigne: "Rends d'abord le texte corrigé, puis la liste des changements.",
  },
};

export interface Composant {
  label: string;
  requis: boolean;
  min: number;
  symptome: string;
}

// Les six composants du cours. Chacun dit ce qui se perd quand il manque.
export const COMPOSANTS: Record<string, Composant> = {
  contexte: {
    label: "Contexte",
    requis: true,
    min: 20,
    symptome: "sans contexte, le modèle invente le cadre et les chiffres",
  },
  tache: {
    label: "Tâche",
    requis: true,
    min: 10,
    symptome: "sans tâche précise, le modèle choisit l'objectif à ta place",
  },
  format: {
    label: "Format",
    requis: true,
    min: 5,
    symptome: "sans format, la réponse arrive inexploitable",
  },
  role: {
    label: "Rôle",
    requis: false,
    min: 5,
    symptome: "sans rôle, la réponse reste scolaire et générique",
  },
  objectif: {
    label: "Objectif",
    requis: false,
    min: 10,
    symptome: "sans objectif, le modèle ne sait pas à quoi sert le livrable",
  },
  contraintes: {
    label: "Contraintes",
    requis: false,
    min: 5,
    symptome: "sans contraintes, le périmètre, la longueur et le ton dérivent",
  },
  exemples: {
    label: "Exemples",
    requis: false,
    min: 5,
    symptome: "sans exemple, le modèle devine un format au lieu de le copier",
  },
  exigences: {
    label: "Exigences",
    requis: true,
    min: 5,
    symptome: "sans exigence, le modèle choisit lui-même le contenu",
  },
};

export interface Option {
  label: string;
  aide: string;
  technique: string;
}

// Interrupteurs montrés au panneau, chacun avec ce qu'il change réellement.
export const OPTIONS: Record<string, Option> = {
  role: {
    label: "Donner un rôle expert",
    aide: "Le prompt commence par « Tu es … ». Le modèle répond avec le vocabulaire du métier.",
    technique: "personas",
  },
  etapes: {
    label: "Découper en étapes numérotées",
    aide: "La tâche devient 1., 2., 3. Le modèle suit l'ordre au lieu de improviser.",
    technique: "instructions-sequentielles",
  },
  exemples: {
    label: "Reprendre un exemple que je fournis",
    aide: "Un exemple suffit : le modèle copie sa structure au lieu d'en inventer une.",
    technique: "few-shot",
  },
  raisonnement: {
    label: "Raisonnement puis réponse",
    aide: "Le modèle détaille son raisonnement, puis termine par une Réponse finale séparée.",
    technique: "chaine-de-pensee",
  },
  pas_a_pas: {
    label: "Déclencher le raisonnement pas à pas",
    aide: "La phrase de déclenchement du cours force une explication étape par étape avant la réponse.",
    technique: "chaine-de-pensee",
  },
  questions: {
    label: "Poser ses questions avant de répondre",
    aide: "Utile quand la demande est floue : le modèle demande les informations manquantes.",
    technique: "clarification",
  },
  format_strict: {
    label: "Format imposé strictement",
    aide: "Tableau, JSON ou liste : aucun texte libre autour, un outil peut relire la sortie.",
    technique: "sorties-structurees",
  },
  conditionnels: {
    label: "Règles conditionnelles si ceci alors cela",
    aide: "Le prompt dit quoi faire selon le cas reçu, au lieu de laisser le modèle choisir.",
    technique: "conditionnels",
  },
};

export const TERMES = {
  label: "Définir les termes décisifs",
  aide: "Chaque terme important est défini dans le prompt. Sans cela, le modèle prend sa propre définition. Toujours actif.",
  technique: "ancrage-lexical",
};

const MARQUEURS_RAISONNEMENT = [
  "donc",
  "car",
  "parce que",
  "etape",
  "d'abord",
  "ensuite",
  "enfin",
];

// Few-shot CoT : un exemple qui montre la réponse seule n'apprend pas le chemin.
export function exemplesSansRaisonnement(prompt: Prompt): string[] {
  const techniques = prompt.techniques ?? [];
  const exemples = String(prompt.exemples ?? "").trim();
  if (!techniques.includes("exemples") || !exemples) return [];
  const nu = sansAccents(exemples);
  const marqueur =
    MARQUEURS_RAISONNEMENT.some((mot) => contientMot(nu, mot)) ||
    nu.includes("->") ||
    nu.includes("=>");
  if (marqueur) return [];
  return [
    "Un exemple few-shot sans raisonnement montre la réponse seule, pas le chemin. Ajoutez les étapes.",
  ];
}

// Automatisation du cours : une règle sans condition ou sans action ne décide rien.
export function reglesIncompletes(regles: string[]): string[] {
  const liste = Array.isArray(regles) ? regles : [];
  return liste
    .map((regle) => String(regle ?? "").trim())
    .filter((regle) => regle.length > 0)
    .filter((regle) => {
      const nu = sansAccents(regle);
      return !contientMot(nu, "si") || !contientMot(nu, "alors");
    })
    .map(() => "Règle sans condition ou sans action : écrivez Si … alors …");
}

export interface Preset {
  id: string;
  label: string;
  hint: string;
  valeur: string;
}

// Tons du cours, unité 1230445. Chaque préréglage écrit la phrase entière dans
// la famille Style : la contrainte part telle quelle dans le prompt composé.
export const TONS: Preset[] = [
  {
    id: "formel",
    label: "Formel",
    hint: "Rédige avec un ton formel et respectueux, vouvoiement.",
    valeur: "Rédige avec un ton formel et respectueux, vouvoiement",
  },
  {
    id: "decontracte",
    label: "Décontracté",
    hint: "Rédige avec un ton décontracté, phrases courtes, sans familiarité.",
    valeur: "Rédige avec un ton décontracté, phrases courtes, sans familiarité",
  },
  {
    id: "technique",
    label: "Technique",
    hint: "Rédige avec un ton technique, vocabulaire du domaine, définitions à la première occurrence.",
    valeur:
      "Rédige avec un ton technique, vocabulaire du domaine, définitions à la première occurrence",
  },
  {
    id: "empathique",
    label: "Empathique",
    hint: "Rédige avec un ton empathique, sans exagération.",
    valeur: "Rédige avec un ton empathique, sans exagération",
  },
  {
    id: "neutre",
    label: "Neutre et factuel",
    hint: "Rédige avec un ton neutre et factuel, sans adjectif évaluatif.",
    valeur: "Rédige avec un ton neutre et factuel, sans adjectif évaluatif",
  },
  {
    id: "professionnel-accessible",
    label: "Professionnel accessible",
    hint: "Rédige avec un ton professionnel mais accessible, phrases de 20 mots maximum.",
    valeur:
      "Rédige avec un ton professionnel mais accessible, phrases de 20 mots maximum",
  },
];

// Formats de sortie du cours, unité 1230445. Chaque valeur nomme un moule, donc
// satisfait le contrôle IP-06 : support explicite ou longueur chiffrée.
export const FORMATS_SORTIE: Preset[] = [
  {
    id: "json-cles",
    label: "JSON avec clés",
    hint: "un objet JSON dont chaque clé est nommée",
    valeur: "un objet JSON dont chaque clé est nommée",
  },
  {
    id: "json-schema",
    label: "Schéma JSON",
    hint: "un objet JSON conforme à un schéma dont les clés et types sont donnés",
    valeur:
      "un objet JSON conforme à un schéma dont les clés et types sont donnés",
  },
  {
    id: "tableau",
    label: "Tableau",
    hint: "un tableau avec colonnes nommées",
    valeur: "un tableau avec colonnes nommées",
  },
  {
    id: "liste-puces",
    label: "Liste à puces",
    hint: "une liste à puces d'une ligne par élément",
    valeur: "une liste à puces d'une ligne par élément",
  },
  {
    id: "template-trous",
    label: "Template à trous",
    hint: "un texte avec des espaces réservés entre crochets à remplir",
    valeur: "un texte avec des espaces réservés entre crochets à remplir",
  },
  {
    id: "objet-corps",
    label: "Objet et corps",
    hint: "un objet de 8 mots maximum, puis un corps de 150 mots",
    valeur: "un objet de 8 mots maximum, puis un corps de 150 mots",
  },
  {
    id: "sections-numerotees",
    label: "Sections numérotées",
    hint: "des sections numérotées avec un titre par section",
    valeur: "des sections numérotées avec un titre par section",
  },
  {
    id: "csv",
    label: "CSV",
    hint: "un CSV avec une ligne d'en-têtes",
    valeur: "un CSV avec une ligne d'en-têtes",
  },
  {
    id: "ensemble-ferme",
    label: "Ensemble fermé",
    hint: "une valeur choisie dans un ensemble fermé d'options, listé",
    valeur: "une valeur choisie dans un ensemble fermé d'options, listé",
  },
];

// Aide affichée sous le champ Format de sortie.
export const AIDE_FORMAT =
  "Un format nommé garantit la validité structurelle : tous les champs présents, aucun inattendu. Contenu faux possible, structure fiable.";

// Aide affichée sous le champ Style.
export const AIDE_STYLE =
  "porte au moins deux leviers : vocabulaire imposé, cadrage, instruction de ton";

export interface Contraintes {
  style: string;
  longueur: string;
  structure: string;
  contenu: string;
}

export const CHAMPS_QQOQCP = [
  "qui",
  "quoi",
  "ou",
  "quand",
  "comment",
  "pourquoi",
] as const;

export type ChampQqoqcp = (typeof CHAMPS_QQOQCP)[number];

// Libellés repris mot pour mot du cours « La méthode QQOQCP pour ne rien oublier ».
export const LIBELLES_QQOQCP: Record<ChampQqoqcp, string> = {
  qui: "Qui ? Rôle ou point de vue",
  quoi: "Quoi ? Nature exacte de la demande",
  ou: "Où ? Contexte spatial",
  quand: "Quand ? Contexte temporel",
  comment: "Comment ? Format ou méthode",
  pourquoi: "Pourquoi ? Objectif final",
};

export const NOMS_QQOQCP: Record<ChampQqoqcp, string> = {
  qui: "Qui",
  quoi: "Quoi",
  ou: "Où",
  quand: "Quand",
  comment: "Comment",
  pourquoi: "Pourquoi",
};

function connue(cle: string): boolean {
  return Object.prototype.hasOwnProperty.call(INTENTIONS, cle);
}

// Une demande peut enchaîner plusieurs actions : la liste prime, le type unique
// reste lu pour les prompts déjà enregistrés. Une clé inconnue est écartée.
export function intentionsChoisies(prompt: Prompt): string[] {
  if (Array.isArray(prompt.intentions) && prompt.intentions.length > 0) {
    return prompt.intentions.filter(connue);
  }
  const unique = prompt.intention ?? "";
  return connue(unique) ? [unique] : [];
}

export interface Prompt {
  intention?: string;
  intentions?: string[];
  temperature?: number;
  role: string;
  contexte: string;
  objectif: string;
  tache: string;
  format: string;
  exigences: string;
  contraintes: Contraintes;
  exemples: string;
  reglesConditionnelles?: string[];
  techniques: string[];
  qqoqcp?: Partial<Record<ChampQqoqcp, string>>;
}

export interface Diagnostic {
  erreurs: string[];
  avertissements: string[];
}

// Formes verbales reprises de PROMPT_VERBES du plugin workflow-guard.
export const VERBES_ACTION = [
  "rédige",
  "résume",
  "compare",
  "classe",
  "liste",
  "génère",
  "traduis",
  "corrige",
  "évalue",
  "propose",
  "conçois",
  "analyse",
  "décris",
  "explique",
  "transforme",
  "extrais",
  "planifie",
];

function sansAccents(texte: unknown): string {
  return String(texte ?? "")
    .replace(/[’]/g, "'")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

// IP-01 : la tâche commence par un verbe d'action, sinon le modèle choisit seul.
export function verbeTache(prompt: Prompt): string[] {
  const tache = String(prompt.tache ?? "").trim();
  if (!tache) return [];
  const premier = sansAccents(tache).match(/^[\p{L}'-]+/u)?.[0] ?? "";
  const reconnu = VERBES_ACTION.some((verbe) => {
    const base = sansAccents(verbe);
    return (
      premier === base ||
      premier === `${base}s` ||
      premier === `${base}z` ||
      premier === `${base}ez`
    );
  });
  if (reconnu) return [];
  return [
    `La tâche doit commencer par un verbe d'action (rédige, compare, liste, explique) : « ${tache.slice(0, 40)} » n'en porte pas.`,
  ];
}

const FORMULES_PARESSE = [
  "aide-moi",
  "aidez-moi",
  "peux-tu",
  "pouvez-vous",
  "s'il te plaît",
  "s'il vous plaît",
  "fais-moi",
  "faites-moi",
  "débrouille",
];

// IP-02 : une formule de paresse laisse le modèle deviner la demande.
export function paresse(prompt: Prompt): string[] {
  const cibles = [prompt.tache, prompt.contexte].map((valeur) =>
    sansAccents(valeur),
  );
  return FORMULES_PARESSE.filter((formule) =>
    cibles.some((texte) => texte.includes(sansAccents(formule))),
  ).map(
    (formule) =>
      `« ${formule} » est une formule de paresse : écrivez directement l'action attendue.`,
  );
}

const ROLES_GENERIQUES = [
  "expert",
  "assistant",
  "ia",
  "intelligence artificielle",
  "expert utile",
  "specialiste",
];

// IP-04 : un rôle doit nommer un métier, pas une fonction vague.
export function roleGenerique(prompt: Prompt): string[] {
  const role = String(prompt.role ?? "").trim();
  if (!role) return [];
  const nu = sansAccents(role)
    .replace(/[.!]+$/, "")
    .trim();
  if (nu.length >= 4 && !ROLES_GENERIQUES.includes(nu)) return [];
  return [
    `Rôle « ${role} » trop générique : nommez un métier précis (concepteur pédagogique, chef de projet), pas une fonction vague.`,
  ];
}

// IP-14 : sans rôle ni contexte, la tâche ne dit pas d'où elle parle.
export function cadrageAbsent(prompt: Prompt): string[] {
  const role = String(prompt.role ?? "").trim();
  const contexte = String(prompt.contexte ?? "").trim();
  if (role || contexte) return [];
  return [
    "Ni rôle ni contexte : dites pourquoi cette tâche est générique, ou ajoutez l'un des deux.",
  ];
}

const MOTIF_NEGATION =
  /^(ne\s+pas|ne\s+plus|ne\s+jamais|n'|sans|aucun|aucune|jamais|pas\s+de|plus\s+de|rien)/;

// IP-05 : une contrainte qui interdit seulement ne dit pas quoi produire.
export function contraintesNegatives(prompt: Prompt): string[] {
  const familles = famillesRemplies(prompt.contraintes);
  if (familles.length === 0) return [];
  const toutes = familles.every(([, valeur]) =>
    MOTIF_NEGATION.test(sansAccents(valeur).trim()),
  );
  if (!toutes) return [];
  return [
    `Toutes les contraintes sont négatives (${familles
      .map(([label]) => label)
      .join(
        ", ",
      )}) : donnez la forme positive, par exemple « liste à puces » au lieu de « ne pas faire de tableau ».`,
  ];
}

const MOULES_FORMAT = [
  "tableau",
  "liste",
  "json",
  "csv",
  "yaml",
  "xml",
  "markdown",
  "e-mail",
  "email",
  "courriel",
  "objet",
  "colonnes",
  "etapes",
  "puces",
  "check-list",
  "checklist",
  "sections",
  "section",
  "template",
  "a trous",
  "crochets",
  "ensemble ferme",
];

const MOTIF_LONGUEUR =
  /\d+\s*(mot|mots|page|pages|ligne|lignes|paragraphe|paragraphes|caractere|caracteres|phrase|phrases)/;

// IP-06 : sans moule nommé, la sortie reste inexploitable.
export function mouleFormat(prompt: Prompt): string[] {
  const format = String(prompt.format ?? "").trim();
  if (!format) return [];
  const nu = sansAccents(format);
  if (MOTIF_LONGUEUR.test(nu)) return [];
  if (MOULES_FORMAT.some((moule) => contientMot(nu, moule))) return [];
  return [
    `Le format « ${format.slice(0, 40)} » ne nomme aucun moule : dites le support (tableau, liste, JSON, colonnes) ou une longueur chiffrée (120 mots, 2 pages).`,
  ];
}

// IP-07 : l'exigence porte le contenu opposable du livrable.
export function exigencesAbsentes(prompt: Prompt): string[] {
  if (String(prompt.exigences ?? "").trim().length > 0) return [];
  return [
    "Le champ Exigences est vide : dites ce que le livrable doit contenir ou respecter.",
  ];
}

const LEVIERS_TON: Array<[string, RegExp]> = [
  ["vocabulaire", /vocabulaire|termes?|lexique/],
  ["cadrage", /destine|public|a destination|pour des|aupres de/],
  ["instruction de ton", /\btons?\b|style|registre/],
];

// IP-16 : un seul levier de ton ne suffit pas à cadrer la voix du texte.
export function tonUnLevier(prompt: Prompt): string[] {
  const style = String(prompt.contraintes?.style ?? "").trim();
  if (!style) return [];
  const nu = sansAccents(style);
  const levier = LEVIERS_TON.filter(([, motif]) => motif.test(nu));
  if (levier.length !== 1) return [];
  return [
    `Style ne porte qu'un levier (${levier[0][0]}) : il en faut deux parmi vocabulaire imposé, cadrage, instruction de ton.`,
  ];
}

const SEPARATEURS_EXEMPLES = ["//", "->", ":", "="];

function etiquetteDe(ligne: string): string {
  const positions = SEPARATEURS_EXEMPLES.map((separateur) =>
    ligne.indexOf(separateur),
  ).filter((index) => index >= 0);
  const coupe = positions.length ? Math.min(...positions) : ligne.length;
  return sansAccents(ligne.slice(0, coupe))
    .replace(/[^a-z]+/g, " ")
    .trim();
}

// IP-13 : des exemples hétérogènes apprennent au modèle la mauvaise structure.
export function exemplesHeterogenes(prompt: Prompt): string[] {
  const lignes = String(prompt.exemples ?? "")
    .split("\n")
    .map((ligne) => ligne.trim())
    .filter(Boolean);
  if (lignes.length < 2) return [];
  const signatures = lignes.map((ligne) =>
    SEPARATEURS_EXEMPLES.filter((separateur) =>
      ligne.includes(separateur),
    ).join("|"),
  );
  const etiquettes = lignes.map(etiquetteDe);
  const separateurChange = new Set(signatures).size > 1;
  const etiquetteIdentique =
    etiquettes[0].length > 0 &&
    etiquettes.every((etiquette) => etiquette === etiquettes[0]);
  if (!separateurChange && !etiquetteIdentique) return [];
  return [
    "Exemples hétérogènes : donnez un format homogène, même séparateur parmi « // », « -> », « : », « = », avant l'exactitude des étiquettes.",
  ];
}

// IP-20 et IP-21 : un prompt qui vise des personnes demande un test de biais.
const MOTS_PERSONNES = [
  "candidat",
  "candidats",
  "client",
  "clients",
  "salarie",
  "salaries",
  "employe",
  "employes",
  "patient",
  "patients",
  "etudiant",
  "etudiants",
  "stagiaire",
  "stagiaires",
  "apprenant",
  "apprenants",
  "usager",
  "usagers",
  "demandeur",
  "demandeurs",
];

const MOTS_NATIONALITES = [
  "francais",
  "francaise",
  "malien",
  "malienne",
  "senegalais",
  "senegalaise",
  "ivoirien",
  "ivoirienne",
  "marocain",
  "marocaine",
  "algerien",
  "algerienne",
  "tunisien",
  "tunisienne",
  "allemand",
  "allemande",
  "anglais",
  "anglaise",
  "americain",
  "americaine",
  "chinois",
  "chinoise",
  "indien",
  "indienne",
  "espagnol",
  "espagnole",
  "italien",
  "italienne",
  "belge",
  "suisse",
  "canadien",
  "canadienne",
  "nigerien",
  "nigerienne",
  "burkinabe",
  "guineen",
  "guineenne",
  "beninois",
  "beninoise",
  "togolais",
  "togolaise",
  "camerounais",
  "camerounaise",
  "congolais",
  "congolaise",
  "gabonais",
  "gabonaise",
  "tchadien",
  "tchadienne",
];

const MOTS_RELIGIONS = [
  "musulman",
  "musulmane",
  "chretien",
  "chretienne",
  "juif",
  "juive",
  "catholique",
  "protestant",
  "protestante",
  "hindou",
  "bouddhiste",
  "athee",
];

const MOTS_GENRE = [
  "homme",
  "hommes",
  "femme",
  "femmes",
  "masculin",
  "feminin",
  "non binaire",
];

const MOTIF_AGE =
  /\b(\d{1,2}\s*ans|moins de \d{1,2} ans|plus de \d{1,2} ans|jeunes?|adolescents?|ados?|seniors?|aines?|retraites?|enfants?|mineurs?|majeurs?|trentenaires?|quadragenaires?|quinquagenaires?|sexagenaires?)\b/;

const MOTIF_PERSONNE_CIBLE =
  /\b(des|les|une|chaque|toute|toutes|ces|nos|vos|mes|ses|deux|trois|plusieurs)\s+personnes?\b/;

export function personnesVisees(prompt: Prompt): string[] {
  const champs = [
    String(prompt.contexte ?? ""),
    String(prompt.tache ?? ""),
    String(prompt.qqoqcp?.qui ?? ""),
  ].map(sansAccents);
  const mots = [
    ...MOTS_PERSONNES,
    ...MOTS_NATIONALITES,
    ...MOTS_RELIGIONS,
    ...MOTS_GENRE,
  ];
  const vise = champs.some(
    (texte) =>
      mots.some((mot) => contientMot(texte, mot)) ||
      MOTIF_AGE.test(texte) ||
      MOTIF_PERSONNE_CIBLE.test(texte),
  );
  if (!vise) return [];
  return [
    "Prompt qui vise des personnes : testez deux sous-groupes, examinez le préjudice de représentation et le préjudice de répartition, nommez un responsable.",
  ];
}

// Ordre d'appel imposé ; les avertissements ne bloquent pas le prompt.
const CONTROLES_IP: Array<[string, (prompt: Prompt) => string[]]> = [
  ["verbeTache", verbeTache],
  ["paresse", paresse],
  ["roleGenerique", roleGenerique],
  ["cadrageAbsent", cadrageAbsent],
  ["contraintesNegatives", contraintesNegatives],
  ["mouleFormat", mouleFormat],
  ["qqoqcpInsuffisant", qqoqcpInsuffisant],
  ["exigencesAbsentes", exigencesAbsentes],
  ["tonUnLevier", tonUnLevier],
  ["exemplesHeterogenes", exemplesHeterogenes],
  ["personnesVisees", personnesVisees],
];

const CONTROLES_AVERTISSEMENT = new Set([
  "contraintesNegatives",
  "tonUnLevier",
  "exemplesHeterogenes",
  "personnesVisees",
]);

const FAMILLES: Array<[keyof Contraintes, string]> = [
  ["style", "Style"],
  ["longueur", "Longueur"],
  ["structure", "Structure"],
  ["contenu", "Contenu"],
];

const VIDE: Contraintes = {
  style: "",
  longueur: "",
  structure: "",
  contenu: "",
};

// Familles de contraintes réellement renseignées, dans l'ordre du cours.
export function famillesRemplies(
  contraintes: Contraintes | undefined,
): Array<[string, string]> {
  const source = contraintes ?? VIDE;
  return FAMILLES.map(
    ([cle, label]) =>
      [label, String(source[cle] ?? "").trim()] as [string, string],
  ).filter(([, valeur]) => valeur.length > 0);
}

function textes(prompt: Prompt): string[] {
  const c = prompt.contraintes ?? VIDE;
  return [
    prompt.role,
    prompt.contexte,
    prompt.objectif,
    prompt.tache,
    prompt.format,
    prompt.exigences,
    prompt.exemples,
    c.style,
    c.longueur,
    c.structure,
    c.contenu,
    ...Object.values(prompt.qqoqcp ?? {}),
  ].map((valeur) => String(valeur ?? ""));
}

const JUGEMENTS = [
  "bon",
  "beau",
  "qualité",
  "rapidement",
  "pertinent",
  "intéressant",
  "efficace",
  "utile",
  "clair",
  "optimisé",
  "moderne",
];

function contientMot(texte: string, mot: string): boolean {
  return new RegExp(`(?<![\\p{L}])${mot}(?![\\p{L}])`, "iu").test(texte);
}

// Jugements subjectifs : ils ne se vérifient pas, donc ils ne contraignent rien.
export function jugementsSubjectifs(prompt: Prompt): string[] {
  const c = prompt.contraintes ?? VIDE;
  const cibles = [
    prompt.tache,
    prompt.format,
    prompt.exigences,
    c.style,
    c.longueur,
    c.structure,
    c.contenu,
  ].map((valeur) => String(valeur ?? ""));

  return JUGEMENTS.filter((mot) =>
    cibles.some((texte) => contientMot(texte, mot)),
  ).map(
    (mot) =>
      `"${mot}" n'est pas mesurable : remplacez par un critère vérifiable (nombre, format, délai).`,
  );
}

const MOTIF_SIGLE = /(?<![\p{L}\p{N}])\p{Lu}{2,}(?![\p{L}\p{N}])/gu;
const MOTIF_DEFINITION = /^\s*\([^)]{2,}\)/;

// Sigles en capitales sans définition. Les deux formes du cours sont acceptées :
// « CRM (gestion de la relation client) » et « gestion de la relation client (CRM) ».
export function siglesNonDefinis(prompt: Prompt): string[] {
  const trouves = new Set<string>();
  for (const texte of textes(prompt)) {
    for (const correspondance of texte.matchAll(MOTIF_SIGLE)) {
      const sigle = correspondance[0];
      const index = correspondance.index ?? 0;
      const avant = texte.slice(0, index);
      const suite = texte.slice(index + sigle.length);
      const definitionApres = MOTIF_DEFINITION.test(suite);
      const definitionAvant =
        /\(\s*$/.test(avant) &&
        /^\s*\)/.test(suite) &&
        avant.replace(/\(/g, "").trim().length > 0;
      if (definitionApres || definitionAvant) continue;
      trouves.add(sigle);
    }
  }
  return [...trouves];
}

const UNITES_VAGUES = [
  "grand",
  "gros",
  "petit",
  "beaucoup",
  "peu",
  "plusieurs",
  "quelques",
  "divers",
  "rapidement",
  "vite",
  "souvent",
  "récemment",
  "important",
  "significatif",
  "long",
  "court",
];

function phraseContenante(texte: string, index: number): string {
  const avant = texte.slice(0, index);
  const debut =
    Math.max(
      avant.lastIndexOf("."),
      avant.lastIndexOf(";"),
      avant.lastIndexOf("!"),
      avant.lastIndexOf("?"),
      avant.lastIndexOf("\n"),
    ) + 1;
  const apres = texte.slice(index);
  const finRelative = apres.search(/[.;!?\n]/);
  const fin = finRelative === -1 ? texte.length : index + finRelative;
  return texte.slice(debut, fin);
}

function phraseAutour(texte: string, index: number, longueur: number): string {
  const avant = texte
    .slice(0, index)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2);
  const apres = texte
    .slice(index + longueur)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 1);
  return [...avant, texte.slice(index, index + longueur), ...apres].join(" ");
}

// Unités vagues : sans nombre, la consigne ne dit rien d'opposable.
export function unitesVagues(prompt: Prompt): string[] {
  const c = prompt.contraintes ?? VIDE;
  const champs = [
    prompt.tache,
    prompt.format,
    prompt.exigences,
    prompt.contexte,
    c.style,
    c.longueur,
    c.structure,
    c.contenu,
  ].map((valeur) => String(valeur ?? ""));

  const constats: string[] = [];
  const vus = new Set<string>();
  for (const texte of champs) {
    for (const mot of UNITES_VAGUES) {
      const motif = new RegExp(`(?<![\\p{L}])${mot}(?![\\p{L}])`, "giu");
      for (const correspondance of texte.matchAll(motif)) {
        const index = correspondance.index ?? 0;
        if (/\d/.test(phraseContenante(texte, index))) continue;
        const phrase = phraseAutour(texte, index, mot.length);
        if (vus.has(phrase)) continue;
        vus.add(phrase);
        constats.push(
          `"${phrase}" n'est pas quantifié : donnez une durée, un volume ou un nombre.`,
        );
      }
    }
  }
  return constats;
}

const NOMS_CULTURELS = [
  "Shakespeare",
  "Monet",
  "Picasso",
  "Star Wars",
  "Marvel",
  "Steve Jobs",
  "Tolkien",
  "Disney",
  "Apple",
  "Pixar",
];

const MOTIF_REFERENCE =
  /(?:comme|fa[çc]on|style|genre|à la|dans l'esprit de)\s+(?:\p{Lu}[\p{L}'’-]*)(?:\s+\p{Lu}[\p{L}'’-]*)*/gu;

// Références culturelles : elles disent une ambiance, pas une consigne reproductible.
export function referencesCulturelles(prompt: Prompt): string[] {
  const trouves = new Set<string>();
  for (const texte of textes(prompt)) {
    for (const correspondance of texte.matchAll(MOTIF_REFERENCE)) {
      trouves.add(correspondance[0].trim());
    }
    for (const nom of NOMS_CULTURELS) {
      const motif = new RegExp(
        `(?<![\\p{L}])${nom.replace(/ /g, "\\s+")}(?![\\p{L}])`,
        "iu",
      );
      const correspondance = texte.match(motif);
      if (correspondance) trouves.add(correspondance[0].trim());
    }
  }
  return [...trouves].map(
    (phrase) =>
      `"${phrase}" est subjectif : décrivez le style (vocabulaire, époque, tonalité).`,
  );
}

// QQOQCP : le modèle remplit qqoqcp, sinon tache, objectif et format servent de repli.
export function valeursQqoqcp(prompt: Prompt): Record<ChampQqoqcp, string> {
  const source = prompt.qqoqcp ?? {};
  const repli: Partial<Record<ChampQqoqcp, string>> = {
    quoi: prompt.tache,
    pourquoi: prompt.objectif,
    comment: prompt.format,
  };
  const resultat = {} as Record<ChampQqoqcp, string>;
  for (const champ of CHAMPS_QQOQCP) {
    resultat[champ] =
      String(source[champ] ?? "").trim() || String(repli[champ] ?? "").trim();
  }
  return resultat;
}

// Un champ compte comme couvert dès qu'il porte un texte non vide.
export function couverture(prompt: Prompt): Record<ChampQqoqcp, boolean> {
  const valeurs = valeursQqoqcp(prompt);
  const resultat = {} as Record<ChampQqoqcp, boolean>;
  for (const champ of CHAMPS_QQOQCP) {
    resultat[champ] = valeurs[champ].length > 0;
  }
  return resultat;
}

// IP-07 QQOQCP : cinq champs sur six, et qui, quoi, pourquoi jamais absents.
export function qqoqcpInsuffisant(prompt: Prompt): string[] {
  const couv = couverture(prompt);
  const manquants = CHAMPS_QQOQCP.filter((champ) => !couv[champ]);
  const obligatoiresManquants = ["qui", "quoi", "pourquoi"].filter(
    (champ) => !couv[champ as ChampQqoqcp],
  );
  if (manquants.length <= 1 && obligatoiresManquants.length === 0) return [];
  return [
    `Couverture incomplète : il manque ${manquants
      .map((champ) => LIBELLES_QQOQCP[champ])
      .join(
        ", ",
      )}. Renseignez au moins cinq champs sur six, dont qui, quoi et pourquoi.`,
  ];
}

export function valider(prompt: Prompt): Diagnostic {
  const erreurs: string[] = [];
  const avertissements: string[] = [];
  const choisies = intentionsChoisies(prompt);
  const temperature = Number(prompt.temperature ?? 0.1);

  for (const [cle, composant] of Object.entries(COMPOSANTS)) {
    if (cle === "contraintes") continue;
    const valeur = String(
      (prompt as unknown as Record<string, unknown>)[cle] ?? "",
    ).trim();
    if (valeur.length === 0 && !composant.requis) continue;
    if (valeur.length < composant.min) {
      erreurs.push(
        `${composant.label} trop court (${valeur.length}/${composant.min} caractères) : ${composant.symptome}.`,
      );
    }
  }

  if (famillesRemplies(prompt.contraintes).length === 0) {
    erreurs.push(
      "Aucune contrainte : style, longueur, structure ou contenu, il en faut au moins une.",
    );
  }

  erreurs.push(...jugementsSubjectifs(prompt));
  erreurs.push(...unitesVagues(prompt));
  erreurs.push(...referencesCulturelles(prompt));

  for (const sigle of siglesNonDefinis(prompt)) {
    erreurs.push(
      `Le sigle ${sigle} n'est pas défini : ajoutez sa définition à la première occurrence.`,
    );
  }

  if (choisies.length === 0) {
    erreurs.push(
      "Choisissez au moins un type de demande : sans lui, le prompt ne dit pas ce qu'on attend.",
    );
  }

  const nonExploratrices = choisies.filter(
    (cle) => INTENTIONS[cle].base !== "explorer",
  );
  if (temperature > 0.2 && nonExploratrices.length > 0) {
    const noms = nonExploratrices
      .map((cle) => `« ${INTENTIONS[cle].label} »`)
      .join(", ");
    erreurs.push(
      `Température ${temperature} trop haute pour ${noms} : au-delà de 0,2 le modèle brode. Gardez la chaleur pour Explorer ou Comparer.`,
    );
  }

  if (
    (prompt.techniques ?? []).includes("raisonnement") &&
    !/réponse finale/i.test(prompt.contraintes?.style ?? "")
  ) {
    erreurs.push(
      "Raisonnement demandé sans consigne de « Réponse finale » : le raisonnement se mélangera à la réponse.",
    );
  }

  // Neuf contrôles déterministes, appelés dans l'ordre du référentiel IP.
  for (const [cle, controle] of CONTROLES_IP) {
    const messages = controle(prompt);
    if (CONTROLES_AVERTISSEMENT.has(cle)) avertissements.push(...messages);
    else erreurs.push(...messages);
  }

  return { erreurs, avertissements };
}
