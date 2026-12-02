// Mesures de la boucle d'itération, sans modèle et sans juge : longueur tenue,
// conformité du format, couverture. Un chiffre se calcule, il ne se déclare pas.

export interface Mesure {
  mots: number;
  motsDemandes: number | null;
  ecartLongueur: number | null;
  formatConforme: boolean;
  elementsFormat: number;
  manquants: string[];
  couverture: number;
}

export interface Comparaison {
  verdict: "mieux" | "pareil" | "moins bien";
  raisons: string[];
}

export function compterMots(texte: string): number {
  const propre = String(texte ?? "").trim();
  if (!propre) return 0;
  return propre.split(/\s+/).filter(Boolean).length;
}

// Lit la longueur demandée dans les contraintes : « 150 mots », « maximum 300
// mots », « 3 phrases ». Renvoie null quand rien n'est chiffré.
export function longueurDemandee(contraintes: {
  longueur?: string;
  style?: string;
  structure?: string;
  contenu?: string;
}): number | null {
  const texte = [
    contraintes?.longueur,
    contraintes?.style,
    contraintes?.structure,
    contraintes?.contenu,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  const mots = texte.match(/(\d+)\s*(?:mots?|words?)/);
  if (mots) return Number(mots[1]);
  const phrases = texte.match(/(\d+)\s*phrases?/);
  // Une phrase vaut environ vingt mots, seule conversion assumée du module.
  if (phrases) return Number(phrases[1]) * 20;
  return null;
}

interface FormatAttendu {
  genre: "json" | "tableau" | "liste" | "csv" | "sections" | "libre";
  exclu: string;
}

export function formatAttendu(format: string): FormatAttendu {
  const texte = String(format ?? "").toLowerCase();
  if (/json|yaml|xml/.test(texte)) return { genre: "json", exclu: "json" };
  if (/tableau|csv/.test(texte))
    return { genre: /csv/.test(texte) ? "csv" : "tableau", exclu: "tableau" };
  if (/puces|liste/.test(texte)) return { genre: "liste", exclu: "liste" };
  if (/sections?|numérot/.test(texte))
    return { genre: "sections", exclu: "sections" };
  return { genre: "libre", exclu: "" };
}

// Vérifie la structure, jamais le contenu : le format est vrai ou faux.
export function verifierFormat(
  reponse: string,
  format: string,
): { conforme: boolean; elements: number; manquants: string[] } {
  const texte = String(reponse ?? "").trim();
  const attendu = formatAttendu(format);
  const manquants: string[] = [];
  if (!texte)
    return { conforme: false, elements: 0, manquants: ["réponse vide"] };

  if (attendu.genre === "json" || attendu.genre === "csv") {
    if (attendu.genre === "csv") {
      const lignes = texte.split(/\r?\n/).filter((ligne) => ligne.trim());
      const entetes = lignes[0] ?? "";
      const colonnes = entetes.split(/[;,\t]/).filter(Boolean).length;
      if (lignes.length < 2) manquants.push("ligne de données");
      if (colonnes < 2) manquants.push("au moins deux colonnes");
      return {
        conforme: manquants.length === 0,
        elements: lignes.length,
        manquants,
      };
    }
    try {
      const sansBalises = texte.replace(/```[a-zA-Z0-9]*\s*/g, "").trim();
      const debut = sansBalises.indexOf("{");
      const fin = sansBalises.lastIndexOf("}");
      const tranche =
        debut >= 0 && fin > debut
          ? sansBalises.slice(debut, fin + 1)
          : sansBalises;
      const objet = JSON.parse(tranche) as Record<string, unknown>;
      const cles = Object.keys(objet ?? {});
      if (cles.length === 0) manquants.push("aucune clé");
      return { conforme: cles.length > 0, elements: cles.length, manquants };
    } catch {
      return { conforme: false, elements: 0, manquants: ["JSON illisible"] };
    }
  }

  if (attendu.genre === "tableau") {
    const lignes = texte.split(/\r?\n/).filter((ligne) => ligne.includes("|"));
    if (lignes.length < 3) manquants.push("en-tête et deux lignes");
    return {
      conforme: manquants.length === 0,
      elements: lignes.length,
      manquants,
    };
  }

  if (attendu.genre === "liste" || attendu.genre === "sections") {
    const motif =
      attendu.genre === "liste"
        ? /^\s*([-*•]|\d+[.)])\s+/gm
        : /^\s*\d+[.)]\s+/gm;
    const elements = texte.match(motif)?.length ?? 0;
    if (elements < 2) manquants.push("au moins deux éléments");
    return { conforme: manquants.length === 0, elements, manquants };
  }

  return { conforme: true, elements: 0, manquants };
}

export function mesurer(
  reponse: string,
  format: string,
  contraintes: {
    longueur?: string;
    style?: string;
    structure?: string;
    contenu?: string;
  },
  couverture: number,
): Mesure {
  const mots = compterMots(reponse);
  const motsDemandes = longueurDemandee(contraintes);
  const ecartLongueur =
    motsDemandes && motsDemandes > 0
      ? Math.round(((mots - motsDemandes) / motsDemandes) * 100)
      : null;
  const structure = verifierFormat(reponse, format);
  return {
    mots,
    motsDemandes,
    ecartLongueur,
    formatConforme: structure.conforme,
    elementsFormat: structure.elements,
    manquants: structure.manquants,
    couverture,
  };
}

// Décision de la boucle : conserver le changement ou revenir à la version d'avant.
export function comparer(avant: Mesure, apres: Mesure): Comparaison {
  const raisons: string[] = [];
  let gain = 0;

  if (apres.formatConforme && !avant.formatConforme) {
    gain += 2;
    raisons.push("format devenu conforme");
  } else if (!apres.formatConforme && avant.formatConforme) {
    gain -= 2;
    raisons.push("format cassé par le changement");
  }

  if (avant.ecartLongueur !== null && apres.ecartLongueur !== null) {
    const avantAbs = Math.abs(avant.ecartLongueur);
    const apresAbs = Math.abs(apres.ecartLongueur);
    if (apresAbs + 5 < avantAbs) {
      gain += 1;
      raisons.push(
        `longueur plus juste, écart ${apres.ecartLongueur} % contre ${avant.ecartLongueur} %`,
      );
    } else if (apresAbs > avantAbs + 5) {
      gain -= 1;
      raisons.push(
        `longueur moins juste, écart ${apres.ecartLongueur} % contre ${avant.ecartLongueur} %`,
      );
    }
  }

  if (apres.couverture > avant.couverture) {
    gain += 1;
    raisons.push(
      `couverture ${apres.couverture}/6 contre ${avant.couverture}/6`,
    );
  } else if (apres.couverture < avant.couverture) {
    gain -= 1;
    raisons.push(
      `couverture perdue, ${apres.couverture}/6 contre ${avant.couverture}/6`,
    );
  }

  if (raisons.length === 0) raisons.push("aucun indicateur ne bouge");
  return {
    verdict: gain > 0 ? "mieux" : gain < 0 ? "moins bien" : "pareil",
    raisons,
  };
}

// Self-consistency : plusieurs chemins, une seule conclusion retenue.
export const MOTIF_VOTE =
  "Produis trois raisonnements indépendants, puis conclus par trois lignes distinctes commençant par Conclusion 1, Conclusion 2 et Conclusion 3.";

function ligneComparable(reponse: string): string {
  const lignes = String(reponse ?? "")
    .split(/\r?\n/)
    .map((ligne) => ligne.trim())
    .filter(Boolean);
  const derniere = lignes.length ? lignes[lignes.length - 1] : "";
  return derniere
    .toLowerCase()
    .replace(/[.,;:!?…]+$/u, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function vote(reponses: string[]): {
  gagnant: string;
  voix: number;
  total: number;
} {
  const liste = Array.isArray(reponses) ? reponses : [];
  const comptes = new Map<string, { texte: string; voix: number }>();
  for (const reponse of liste) {
    const cle = ligneComparable(reponse);
    if (!cle) continue;
    const vu = comptes.get(cle);
    if (vu) vu.voix += 1;
    else {
      const lignes = String(reponse ?? "")
        .split(/\r?\n/)
        .map((ligne) => ligne.trim())
        .filter(Boolean);
      comptes.set(cle, {
        texte: lignes.length ? lignes[lignes.length - 1] : cle,
        voix: 1,
      });
    }
  }
  let gagnant = "";
  let voix = 0;
  // Ordre d'insertion : à égalité, le premier chemin apparu garde la main.
  for (const [, entree] of comptes) {
    if (entree.voix > voix) {
      gagnant = entree.texte;
      voix = entree.voix;
    }
  }
  return { gagnant, voix, total: liste.length };
}

const MOTS_VIDES = new Set([
  "le",
  "la",
  "les",
  "de",
  "des",
  "du",
  "un",
  "une",
  "et",
  "ou",
  "en",
  "a",
  "au",
  "aux",
  "pour",
  "par",
  "sur",
  "dans",
  "que",
  "qui",
  "est",
  "sont",
]);

function unigrammes(texte: string): string[] {
  return String(texte ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((mot) => mot.length > 0 && !MOTS_VIDES.has(mot));
}

// Premier filtre du cours : recouvrement de mots, jamais une note de qualité.
export function rouge1(
  reference: string,
  reponse: string,
): { precision: number; rappel: number; f1: number } {
  const attendus = unigrammes(reference);
  const obtenus = unigrammes(reponse);
  if (attendus.length === 0 || obtenus.length === 0)
    return { precision: 0, rappel: 0, f1: 0 };
  const restants = new Map<string, number>();
  for (const mot of attendus) restants.set(mot, (restants.get(mot) ?? 0) + 1);
  let communs = 0;
  for (const mot of obtenus) {
    const reste = restants.get(mot) ?? 0;
    if (reste > 0) {
      communs += 1;
      restants.set(mot, reste - 1);
    }
  }
  const precision = communs / obtenus.length;
  const rappel = communs / attendus.length;
  const f1 =
    precision + rappel === 0
      ? 0
      : (2 * precision * rappel) / (precision + rappel);
  return {
    precision: Math.round(precision * 100),
    rappel: Math.round(rappel * 100),
    f1: Math.round(f1 * 100),
  };
}

export function agreger(mesures: Mesure[]): {
  total: number;
  conformes: number;
  ecartMoyen: number | null;
} {
  const liste = Array.isArray(mesures) ? mesures : [];
  const conformes = liste.filter((entree) => entree.formatConforme).length;
  const ecarts = liste
    .map((entree) => entree.ecartLongueur)
    .filter((ecart): ecart is number => ecart !== null);
  const ecartMoyen = ecarts.length
    ? Math.round(
        ecarts.reduce((somme, ecart) => somme + ecart, 0) / ecarts.length,
      )
    : null;
  return { total: liste.length, conformes, ecartMoyen };
}
