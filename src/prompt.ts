// Prompt système envoyé à host.generate : le petit modèle reformule la demande
// brute en six composants, sans jamais répondre autre chose que du JSON.
// Cible : moins de 1 200 caractères, pour payer le moins d'entrée possible.

import { COMPOSANTS, INTENTIONS, OPTIONS } from "./rules";

export const MAX_OUTPUT_TOKENS = 400;

export function construireSystem(): string {
  const composants = Object.entries(COMPOSANTS)
    .map(([cle, c]) => `${cle}${c.requis ? "*" : ""}`)
    .join(",");
  const intentions = Object.entries(INTENTIONS)
    .map(([cle, i]) => `${cle}:${i.label}`)
    .join(",");
  const options = Object.keys(OPTIONS).join(",");

  return [
    "Réponds en JSON seul, sans texte autour.",
    `Champs:${composants} (*=obligatoire).`,
    `Intentions:${intentions}.`,
    `Options:${options}.`,
    "Rôle=métier. Tâche=verbe impératif. Format=support nommé.",
    "Contraintes limitent, exigences obligent.",
    "Chiffre seulement si la demande en donne un.",
    "Valeurs courtes: 25 mots max par champ.",
    "Sigle défini à sa 1re occurrence, pas de référence culturelle.",
    "Ambiguïté corrigée ou déclarée dans ambiguites.",
    'Schéma:{"role":"","contexte":"","objectif":"","tache":"","format":"","exigences":"","contraintes":{"style":"","longueur":"","structure":"","contenu":""},"exemples":"","qqoqcp":{"qui":"","quoi":"","ou":"","quand":"","comment":"","pourquoi":""},"ambiguites":[]}',
  ].join("\n");
}

export function construirePrompt(
  demande: string,
  intention: string | string[],
  temperature: number,
  techniques: string[],
): string {
  const options =
    techniques.map((cle) => OPTIONS[cle]?.label ?? cle).join(", ") || "aucune";
  // Plusieurs types de demande se lisent dans l'ordre : le modèle les enchaîne.
  const intentions = (Array.isArray(intention) ? intention : [intention])
    .map((texte) => String(texte ?? "").trim())
    .filter(Boolean)
    .join(", ");
  return [
    `Demande brute de l'utilisateur :`,
    demande.slice(0, 20000),
    "",
    `Intention : ${intentions || "aucune"}. Température : ${temperature}. Options demandées : ${options}.`,
    "Réécris cette demande en objet JSON, six champs remplis au plus juste.",
  ]
    .join("\n")
    .slice(0, 60000);
}

const ERREUR_JSON =
  "Réponse du modèle illisible : aucun objet JSON exploitable. Relancez la réécriture, ou composez le prompt à la main dans QQOQCP.";

// Réparation locale, sans second appel : le modèle encadre parfois le JSON de
// balises Markdown, ajoute du texte autour ou laisse une virgule avant l'accolade.
export function reparerJson(texte: string): Record<string, unknown> {
  const sansBalises = String(texte ?? "").replace(/```[a-zA-Z0-9]*\s*/g, "");
  const debut = sansBalises.indexOf("{");
  const fin = sansBalises.lastIndexOf("}");
  if (debut < 0 || fin <= debut) throw new Error(ERREUR_JSON);

  const tranche = sansBalises
    .slice(debut, fin + 1)
    .replace(/,\s*([}\]])/g, "$1");

  let objet: unknown;
  try {
    objet = JSON.parse(tranche);
  } catch {
    throw new Error(ERREUR_JSON);
  }
  if (!objet || typeof objet !== "object" || Array.isArray(objet)) {
    throw new Error(ERREUR_JSON);
  }
  return objet as Record<string, unknown>;
}

export interface PreRemplissage {
  role: string;
  contexte: string;
  objectif: string;
  tache: string;
  format: string;
  exigences: string;
  contraintes: {
    style: string;
    longueur: string;
    structure: string;
    contenu: string;
  };
  qqoqcp: Partial<Record<string, string>>;
}

// Pré-remplissage local, sans modèle : tire des champs ce que le texte contient
// déjà. Rapide (< 5 ms) et déterministe. Le modèle affine ensuite.
export function preRemplir(demande: string): PreRemplissage {
  const brut = String(demande ?? "")
    .trim()
    .replace(/\s+/g, " ");
  const bas = brut.toLowerCase();
  const vide = { style: "", longueur: "", structure: "", contenu: "" };
  if (!brut) {
    return {
      role: "",
      contexte: "",
      objectif: "",
      tache: "",
      format: "",
      exigences: "",
      contraintes: { ...vide },
      qqoqcp: {},
    };
  }

  const tache = brut
    .replace(
      /^(bonjour|salut|hello|s'il vous plaît|s'il te plaît|stp|svp)[,.]?\s*/i,
      "",
    )
    .replace(
      /^(je dois|je veux|j'aimerais|il faut|fais-moi|faites-moi|peux-tu|pouvez-vous)\s+/i,
      "",
    )
    .trim();
  const phrase = tache.charAt(0).toUpperCase() + tache.slice(1);

  let role = "";
  if (/form(er|ation)|apprenant|stagiaire/.test(bas))
    role = "formateur professionnel";
  else if (/compar|tarif|fournisseur|devis/.test(bas))
    role = "analyste comparatif";
  else if (/corriger|relire|faute|orthographe/.test(bas))
    role = "correcteur professionnel";
  else if (/juridique|contrat|loi|contentieux|clause/.test(bas))
    role = "juriste";
  else if (/financ|budget|compta|trésorerie/.test(bas))
    role = "analyste financier";
  else if (/recrut|entretien|candidat/.test(bas))
    role = "chargé de recrutement";
  else if (/commercial|vente|prospect/.test(bas))
    role = "responsable commercial";

  let objectif = "";
  if (/programme|plan de formation|formation/.test(bas))
    objectif = "disposer d'un programme utilisable";
  else if (/décision|décider|choisir|recommander|comparer/.test(bas))
    objectif = "prendre une décision fondée";
  else if (/corriger|relire/.test(bas))
    objectif = "obtenir un texte sans faute";
  else if (/résumer|synthèse|synthese/.test(bas))
    objectif = "disposer d'une synthèse lisible";

  let format = "";
  if (/tableau/.test(bas)) format = "tableau avec colonnes";
  else if (/e-?mail|mail|courriel/.test(bas)) format = "e-mail avec objet";
  else if (/json/.test(bas)) format = "objet JSON";
  else if (/liste/.test(bas)) format = "liste à puces";
  else if (/plan|programme/.test(bas)) format = "plan structuré en sections";

  let exigences = "";
  if (/module|objectif|colonne/.test(bas))
    exigences = "chaque élément demandé est renseigné";
  else if (/chiffre|donnée|source/.test(bas))
    exigences = "chaque affirmation est sourcée";

  const contraintes = { ...vide };
  const duree = brut.match(
    /(\d+)\s*(mots?|minutes?|heures?|pages?|jours?|mois)/i,
  );
  if (duree) contraintes.longueur = `${duree[0].toLowerCase()}`;
  else if (/journée|journee/.test(bas))
    contraintes.longueur = "durée totale 7 heures";
  if (/simple|sans jargon|factuel/.test(bas))
    contraintes.style = "langage simple";
  else if (/professionnel/.test(bas)) contraintes.style = "ton professionnel";
  else if (/neutre/.test(bas)) contraintes.style = "ton neutre";
  if (/tableau/.test(bas)) contraintes.structure = "tableau";
  else if (/liste/.test(bas)) contraintes.structure = "liste à puces";
  if (/source|rglementaire|réglementaire|cite/.test(bas))
    contraintes.contenu = "cite les sources";

  const qqoqcp: Partial<Record<string, string>> = {};
  const qui = brut.match(
    /(conseillers? bancaires?|clients?|équipe|collaborateurs?|étudiants?|stagiaires?|candidats?)/i,
  );
  if (qui) qqoqcp.qui = qui[0].toLowerCase();
  if (tache)
    qqoqcp.quoi = phrase.length > 140 ? `${phrase.slice(0, 137)}...` : phrase;
  const ou = brut.match(/(en ligne|à distance|en salle|au bureau)/i);
  if (ou) qqoqcp.ou = ou[0].toLowerCase();
  const quand = brut.match(
    /(une journée|7 heures|\d+\s*(minutes?|heures?|jours?|mois)|demain|lundi|mardi|mercredi|jeudi|vendredi)/i,
  );
  if (quand) qqoqcp.quand = quand[0].toLowerCase();
  if (format) qqoqcp.comment = format;
  const pourquoi = brut.match(
    /(pour|afin de|détecter|détection[^,.]*|former[^,.]*)/i,
  );
  if (pourquoi)
    qqoqcp.pourquoi = pourquoi[0].replace(/^(pour|afin de)\s+/i, "").trim();

  return {
    role,
    contexte: brut.length > 220 ? `${brut.slice(0, 217)}...` : brut,
    objectif,
    tache: phrase,
    format,
    exigences,
    contraintes,
    qqoqcp,
  };
}

// Empreinte du cache local : même demande, mêmes choix = même résultat.
export function empreinteCache(demande: string, choix: string): string {
  const texte = `${demande.trim().toLowerCase()}|${choix}`;
  let hachage = 5381;
  for (let index = 0; index < texte.length; index += 1) {
    hachage = ((hachage * 33) ^ texte.charCodeAt(index)) >>> 0;
  }
  return `v1:${hachage.toString(16)}`;
}
