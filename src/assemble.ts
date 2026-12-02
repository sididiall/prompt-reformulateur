import {
  CHAMPS_QQOQCP,
  INTENTIONS,
  NOMS_QQOQCP,
  famillesRemplies,
  intentionsChoisies,
  type ChampQqoqcp,
  type Contraintes,
  type Prompt,
} from "./rules";

// Réécrit la demande en prompt structuré, dans l'ordre du cours :
// rôle, contexte, objectif, tâche, format, exigences, contraintes, exemples.
// Une section vide est omise : on n'écrit jamais de texte de diagnostic.

const propre = (valeur: string) =>
  String(valeur ?? "")
    .trim()
    .replace(/\.$/, "");

const BALISES = ["[GOAL]", "[DATA]", "[CONSTRAINTS]", "[OUTPUT FORMAT]"];

// Au-delà de 1 200 caractères, le contexte est découpé en quatre sections
// balisées, dans l'ordre des paragraphes, sans rien perdre ni réécrire.
export function baliserContexte(contexte: string): string {
  const texte = String(contexte ?? "");
  if (texte.length <= 1200) return texte;

  const paragraphes = texte
    .split(/\n\s*\n/)
    .map((paragraphe) => paragraphe.trim())
    .filter(Boolean);

  const groupes: string[][] = [[], [], [], []];
  paragraphes.forEach((paragraphe, index) => {
    const groupe = Math.min(
      3,
      Math.floor((index * BALISES.length) / paragraphes.length),
    );
    groupes[groupe].push(paragraphe);
  });

  return BALISES.map((balise, index) =>
    groupes[index].length
      ? `${balise}\n${groupes[index].join("\n\n")}`
      : balise,
  ).join("\n\n");
}

// Une ligne par règle, dans l'ordre saisi : le prompt décide selon le cas reçu.
function sectionRegles(regles: string[] | undefined): string {
  const liste = (Array.isArray(regles) ? regles : [])
    .map((regle) => String(regle ?? "").trim())
    .filter(Boolean);
  if (liste.length === 0) return "";
  return `Règles conditionnelles :\n${liste.map((regle) => `- ${regle}`).join("\n")}`;
}

// Voie manuelle : les six champs QQOQCP deviennent un prompt lisible, sans
// modèle, dans l'ordre du cours. Un champ vide disparaît. Les quatre familles
// de contraintes et les règles conditionnelles ferment le prompt, comme dans composer.
export function composerDepuisQqoqcp(
  champs: Partial<Record<ChampQqoqcp, string>>,
  contraintes?: Contraintes,
  format?: string,
  regles?: string[],
): string {
  const sections = CHAMPS_QQOQCP.map((champ) => {
    const valeur = propre(champs[champ] ?? "");
    return valeur ? `${NOMS_QQOQCP[champ]} : ${valeur}.` : "";
  }).filter(Boolean);
  const formatChoisi = propre(format ?? "");
  if (formatChoisi) sections.push(`Format attendu : ${formatChoisi}.`);
  const familles = famillesRemplies(contraintes);
  if (familles.length) {
    const lignes = familles.map(([label, valeur]) => `- ${label} : ${valeur}.`);
    sections.push(`Contraintes :\n${lignes.join("\n")}`);
  }
  const blocRegles = sectionRegles(regles);
  if (blocRegles) sections.push(blocRegles);
  return sections.join("\n\n");
}

// Une saisie compte dès qu'un des dix champs porte un texte : six QQOQCP et
// quatre familles de contraintes, plus le format de sortie choisi.
export function saisieRemplie(
  champs: Partial<Record<ChampQqoqcp, string>>,
  contraintes?: Contraintes,
  format?: string,
): boolean {
  const qqoqcpPlein = CHAMPS_QQOQCP.some(
    (champ) => String(champs[champ] ?? "").trim().length > 0,
  );
  return (
    qqoqcpPlein ||
    famillesRemplies(contraintes).length > 0 ||
    String(format ?? "").trim().length > 0
  );
}

// Même saisie vue comme Prompt : sert à la couverture QQOQCP et au diagnostic.
export function promptDepuisQqoqcp(
  champs: Partial<Record<ChampQqoqcp, string>>,
  contraintes?: Contraintes,
  format?: string,
  regles?: string[],
): Prompt {
  const qqoqcp: Partial<Record<ChampQqoqcp, string>> = {};
  for (const champ of CHAMPS_QQOQCP) {
    const valeur = String(champs[champ] ?? "").trim();
    if (valeur) qqoqcp[champ] = valeur;
  }
  const famille = (cle: keyof Contraintes) =>
    String(contraintes?.[cle] ?? "").trim();
  return {
    role: "",
    contexte: "",
    objectif: "",
    tache: "",
    format: String(format ?? "").trim(),
    exigences: "",
    contraintes: {
      style: famille("style"),
      longueur: famille("longueur"),
      structure: famille("structure"),
      contenu: famille("contenu"),
    },
    exemples: "",
    reglesConditionnelles: (regles ?? [])
      .map((regle) => String(regle ?? "").trim())
      .filter(Boolean),
    techniques: [],
    qqoqcp,
  };
}

export function composer(prompt: Prompt): string {
  const techniques = prompt.techniques ?? [];
  // Un interrupteur éteint ne produit rien : le rôle et l'exemple viennent de là.
  const role = techniques.includes("role") ? propre(prompt.role) : "";
  const exigences = propre(prompt.exigences);
  const sections: string[] = [];

  const contexte = baliserContexte(
    String(prompt.contexte ?? "")
      .trim()
      .replace(/\.$/, ""),
  );
  const objectif = propre(prompt.objectif);
  const tache = propre(prompt.tache);
  const format = propre(prompt.format);
  // Une seule intention garde la phrase du cours ; plusieurs deviennent une liste
  // dans l'ordre de la liste, pour que le modèle enchaîne les actions.
  const consignes = intentionsChoisies(prompt)
    .map((cle) => INTENTIONS[cle].consigne)
    .filter((texte) => texte.length > 0);
  const consigne =
    consignes.length === 1
      ? `Consigne : ${consignes[0]}`
      : consignes.length > 1
        ? `Consignes :\n${consignes.map((texte) => `- ${texte}`).join("\n")}`
        : "";
  const exemples = techniques.includes("exemples")
    ? String(prompt.exemples ?? "").trim()
    : "";
  const familles = famillesRemplies(prompt.contraintes);
  // Précisions : un champ QQOQCP renseigné, sauf s'il répète le contexte.
  const precisions = CHAMPS_QQOQCP.map(
    (champ) =>
      [NOMS_QQOQCP[champ], String(prompt.qqoqcp?.[champ] ?? "").trim()] as [
        string,
        string,
      ],
  ).filter(
    ([, valeur]) =>
      valeur.length > 0 &&
      !contexte.toLowerCase().includes(valeur.toLowerCase().replace(/\.$/, "")),
  );

  if (role) sections.push(`Tu es ${role}.`);
  if (contexte)
    sections.push(
      contexte.includes("\n")
        ? `Contexte :\n${contexte}`
        : `Contexte : ${contexte}.`,
    );
  if (precisions.length) {
    const lignes = precisions.map(
      ([nom, valeur]) => `- ${nom} : ${propre(valeur)}.`,
    );
    sections.push(`Précisions :\n${lignes.join("\n")}`);
  }
  if (objectif) sections.push(`Objectif : ${objectif}.`);
  if (tache) sections.push(`Tâche : ${tache}.`);
  if (consigne) sections.push(consigne);
  if (format) sections.push(`Format attendu : ${format}.`);
  if (exigences) sections.push(`Exigences : ${exigences}.`);
  if (familles.length) {
    const lignes = familles.map(([label, valeur]) => `- ${label} : ${valeur}.`);
    sections.push(`Contraintes :\n${lignes.join("\n")}`);
  }
  if (exemples) sections.push(`Exemples :\n${exemples}`);
  if (techniques.includes("questions")) {
    sections.push("Avant de produire, pose les questions dont tu as besoin.");
  }
  if (techniques.includes("etapes")) {
    sections.push("Procède par étapes numérotées.");
  }
  if (
    techniques.includes("raisonnement") &&
    !techniques.includes("pas_a_pas")
  ) {
    sections.push(
      "Détaille ton raisonnement, puis termine par une Réponse finale séparée.",
    );
  }
  // Zero-shot CoT : la phrase de déclenchement remplace le texte de raisonnement.
  if (techniques.includes("pas_a_pas")) {
    sections.push(
      "Réfléchis étape par étape, en explicitant chaque déduction, puis termine par une Réponse finale séparée.",
    );
  }
  if (techniques.includes("conditionnels")) {
    const blocRegles = sectionRegles(prompt.reglesConditionnelles);
    if (blocRegles) sections.push(blocRegles);
  }
  if (techniques.includes("format_strict")) {
    sections.push("N'ajoute aucun texte en dehors du format demandé.");
  }

  return sections.join("\n\n");
}
