import { connectHost } from "@openchamber/sdk";
import {
  applyHostReady,
  mountBanner,
  mountButton,
  mountCheckbox,
  mountSelect,
  mountSpinner,
  mountSwitch,
  mountText,
  mountTextField,
} from "@openchamber/sdk/ui";
import {
  composer,
  composerDepuisQqoqcp,
  promptDepuisQqoqcp,
  saisieRemplie,
} from "../src/assemble";
import {
  MAX_OUTPUT_TOKENS,
  construirePrompt,
  construireSystem,
  empreinteCache,
  preRemplir,
  reparerJson,
} from "../src/prompt";
import {
  MOTIF_VOTE,
  agreger,
  comparer,
  mesurer,
  rouge1,
  vote,
  type Comparaison,
  type Mesure,
} from "../src/boucle";
import {
  AIDE_FORMAT,
  AIDE_STYLE,
  CHAMPS_QQOQCP,
  FORMATS_SORTIE,
  INTENTIONS,
  LIBELLES_QQOQCP,
  NOMS_QQOQCP,
  OPTIONS,
  TERMES,
  TONS,
  couverture,
  reglesIncompletes,
  valider,
  valeursQqoqcp,
  type ChampQqoqcp,
  type Contraintes,
  type Prompt,
} from "../src/rules";

const host = connectHost();
const root = document.querySelector<HTMLElement>("#root")!;

type Page = "demande" | "qqoqcp" | "prompt" | "controles" | "brut";

// Deux pages toujours là, les autres n'apparaissent qu'une fois utilisées :
// « Prompt » dès qu'un prompt existe, « Contrôles » dès qu'il y a quelque chose
// à signaler. Rien avant, pour ne pas encombrer le panneau.
const PAGES_FIXES: Array<[Page, string]> = [
  ["demande", "Demande"],
  ["qqoqcp", "QQOQCP"],
];

function pagesVisibles(): Array<[Page, string]> {
  const pages: Array<[Page, string]> = [...PAGES_FIXES];
  if (resultat) pages.push(["prompt", "Prompt"]);
  if (diagnostic.length || avertissements.length || ambiguites.length)
    pages.push(["controles", "Contrôles"]);
  return pages;
}

let mounted = false;
let demande = "";
// Plusieurs types possibles : une demande peut comparer puis recommander.
const intentions = new Set<string>(["rediger"]);
let temperature = 0.1;
const actives = new Set<string>(["role"]);
let qqoqcp: Record<ChampQqoqcp, string> = {
  qui: "",
  quoi: "",
  ou: "",
  quand: "",
  comment: "",
  pourquoi: "",
};
// Quatre familles de contraintes du cours, sous les six champs QQOQCP.
let contraintes: Contraintes = {
  style: "",
  longueur: "",
  structure: "",
  contenu: "",
};
// Format de sortie choisi : il remplit le champ format du prompt composé.
let formatChoisi = "";
let resultat = "";
let origine: "modele" | "local" | "" = "";
let diagnostic: string[] = [];
let avertissements: string[] = [];
let jsonBrut = "";
let chargement = false;
let page: Page = "demande";
let dernier: Prompt | null = null;
let ambiguites: Array<{ type: string; extrait: string; correction: string }> =
  [];
let total = 0;
let depart = 0;
let minuteur: ReturnType<typeof setInterval> | null = null;

// Boucle d'itération : jusqu'à cinq entrées représentatives, exécutées l'une
// après l'autre, des mesures calculées. La version précédente reste disponible.
const MAX_ENTREES = 5;
let entrees: string[] = [""];
let reponseAttendue = "";
let executions: Array<{
  entree: string;
  texte: string;
  mesure: Mesure;
  f1: number | null;
}> = [];
let voteExecution: { gagnant: string; voix: number; total: number } | null =
  null;
let sortieExecution = "";
let mesure: Mesure | null = null;
let mesureAvant: Mesure | null = null;
let comparaison: Comparaison | null = null;
let execution = false;
let versionPrecedente: { resultat: string; dernier: Prompt | null } | null =
  null;
// Règles conditionnelles saisies à la main, une par ligne.
let reglesConditionnelles: string[] = [];

// Ordre de la liste affichée, jamais l'ordre de clic : la sortie reste stable.
function ordreIntentions(): string[] {
  return Object.keys(INTENTIONS).filter((cle) => intentions.has(cle));
}

function depuisJson(objet: Record<string, unknown>): Prompt {
  const texte = (cle: string) => String(objet[cle] ?? "").trim();
  const contraintes = (objet.contraintes ?? {}) as Record<string, unknown>;
  const famille = (cle: string) => String(contraintes[cle] ?? "").trim();
  const qqoqcpBrut = (objet.qqoqcp ?? {}) as Record<string, unknown>;
  const qqoqcp: Partial<Record<string, string>> = {};
  for (const champ of CHAMPS_QQOQCP) {
    qqoqcp[champ] = String(qqoqcpBrut[champ] ?? "").trim();
  }
  const liste = Array.isArray(objet.ambiguites) ? objet.ambiguites : [];
  ambiguites = liste
    .map((entree) => {
      const objetAmbiguite = (entree ?? {}) as Record<string, unknown>;
      return {
        type: String(objetAmbiguite.type ?? "").trim(),
        extrait: String(objetAmbiguite.extrait ?? "").trim(),
        correction: String(objetAmbiguite.correction ?? "").trim(),
      };
    })
    .filter((entree) => entree.extrait || entree.correction);

  return {
    intentions: ordreIntentions(),
    temperature,
    role: texte("role"),
    contexte: texte("contexte"),
    objectif: texte("objectif"),
    tache: texte("tache"),
    format: texte("format"),
    exigences: texte("exigences"),
    contraintes: {
      style: famille("style"),
      longueur: famille("longueur"),
      structure: famille("structure"),
      contenu: famille("contenu"),
    },
    exemples: texte("exemples"),
    techniques: [...actives],
    qqoqcp,
  };
}

function secondes(ms: number): string {
  return `${(ms / 1000).toFixed(1).replace(".", ",")} s`;
}

function demarrerChrono() {
  depart = Date.now();
  total = 0;
  if (minuteur) clearInterval(minuteur);
  // Le compteur est relu dans le document : un rendu peut le remplacer.
  minuteur = setInterval(() => {
    const cible = document.querySelector("#chrono");
    if (cible) cible.textContent = secondes(Date.now() - depart);
  }, 250);
}

function arreterChrono() {
  if (minuteur) clearInterval(minuteur);
  minuteur = null;
  total = depart ? Date.now() - depart : 0;
  depart = 0;
}

let sysCar = 0;
let repCar = 0;
let dejaReecrit = false;
let mesures: Array<{ ms: number; entree: number; sortie: number }> = [];

async function reformuler() {
  if (!demande.trim() || chargement) return;
  const choix =
    [...ordreIntentions()].sort().join(",") +
    "|" +
    [...actives].sort().join(",") +
    "|" +
    temperature;
  const cle = `cache:${empreinteCache(demande, choix)}`;

  // Même demande, mêmes choix : réponse immédiate, sans appel.
  try {
    const cache = await host.storage.get<{
      resultat: string;
      dernier: Prompt;
      diagnostic: string[];
      avertissements: string[];
      jsonBrut: string;
    }>(cle);
    if (cache && typeof cache.resultat === "string" && cache.resultat) {
      resultat = cache.resultat;
      dernier = cache.dernier;
      diagnostic = cache.diagnostic ?? [];
      avertissements = cache.avertissements ?? [];
      jsonBrut = cache.jsonBrut ?? "";
      ambiguites = [];
      origine = "modele";
      dejaReecrit = true;
      total = 0;
      sysCar = construireSystem().length;
      repCar = 0;
      page = "prompt";
      rendre();
      return;
    }
  } catch {
    // Stockage indisponible : on continue vers le modèle.
  }
  dejaReecrit = false;

  // Aucun affichage intermédiaire : le panneau attend le modèle et montre le
  // résultat une seule fois. Le pré-remplissage local ne sert qu'à QQOQCP.
  // Une version existe déjà : elle reste restaurable pendant l'essai suivant.
  if (resultat) versionPrecedente = { resultat, dernier };
  mesureAvant = mesure;
  chargement = true;
  diagnostic = [];
  demarrerChrono();
  rendre();
  const systeme = construireSystem();
  sysCar = systeme.length;
  try {
    const reponse = await host.generate({
      prompt: construirePrompt(
        demande,
        ordreIntentions().map((cle) => INTENTIONS[cle].label),
        temperature,
        [...actives],
      ),
      system: systeme,
      maxOutputTokens: MAX_OUTPUT_TOKENS,
    });
    repCar = reponse.text.length;
    // Réparation locale : un second appel coûtait plus que le gain espéré.
    const objet = reparerJson(reponse.text);
    const prompt = depuisJson(objet);
    dernier = prompt;
    jsonBrut = JSON.stringify(prompt, null, 2);
    const diag = valider(prompt);
    diagnostic = diag.erreurs;
    avertissements = diag.avertissements;
    resultat = composer(prompt);
    origine = "modele";
    page = "prompt";
    try {
      await host.storage.set(cle, {
        resultat,
        dernier,
        diagnostic,
        avertissements,
        jsonBrut,
      });
    } catch {
      // Cache indisponible : la réécriture reste valide.
    }
  } catch (erreur) {
    const code = (erreur as { code?: string })?.code;
    resultat = "";
    jsonBrut = "";
    dernier = null;
    ambiguites = [];
    origine = "";
    avertissements = [];
    diagnostic = [
      code === "NO_MODEL"
        ? "Aucun petit modèle configuré. Réglages, puis choisissez un Small Model et relancez."
        : `Reformulation impossible : ${erreur instanceof Error ? erreur.message : String(erreur)}`,
    ];
    page = "controles";
  }
  arreterChrono();
  if (origine === "modele" && total > 0) {
    mesures = [{ ms: total, entree: sysCar, sortie: repCar }, ...mesures].slice(
      0,
      5,
    );
  }
  chargement = false;
  rendre();
}

function qqoqcpRempli(): boolean {
  return saisieRemplie(qqoqcp, contraintes, formatChoisi);
}

// Compose le prompt à la main, sans appel au modèle, et reste sur la page.
function composerLocal() {
  const texte = composerDepuisQqoqcp(
    qqoqcp,
    contraintes,
    formatChoisi,
    reglesConditionnelles,
  );
  total = 0;
  if (!texte) {
    diagnostic = [
      "Renseignez au moins un champ QQOQCP ou une contrainte pour composer un prompt.",
    ];
    avertissements = [];
    page = "controles";
    rendre();
    return;
  }
  dernier = promptDepuisQqoqcp(
    qqoqcp,
    contraintes,
    formatChoisi,
    reglesConditionnelles,
  );
  resultat = texte;
  origine = "local";
  page = "qqoqcp";
  // Une règle sans condition ni action n'empêche rien : elle avertit.
  avertissements = reglesIncompletes(reglesConditionnelles);
  rendre();
}

async function envoyer() {
  if (!resultat) return;
  await host.prompt({ text: resultat });
  await host.toast({
    kind: "success",
    message: "Prompt placé dans la zone de saisie.",
  });
}

async function copier() {
  if (!resultat) return;
  await host.writeClipboard(resultat.slice(0, 32000));
  await host.toast({ kind: "success", message: "Prompt copié." });
}

function bloc(classe: string, ...enfants: Node[]): HTMLElement {
  const div = document.createElement("div");
  div.className = classe;
  div.append(...enfants);
  return div;
}

function phrase(classe: string, texte: string): HTMLElement {
  const div = document.createElement("div");
  div.className = classe;
  mountText(div, { text: texte });
  return div;
}

function prerempli(texte: string): HTMLPreElement {
  const pre = document.createElement("pre");
  pre.textContent = texte;
  return pre;
}

function actionsPrompt(): HTMLElement {
  const actions = document.createElement("div");
  actions.className = "actions";
  mountButton(actions, {
    label: "Placer dans la zone de saisie",
    onClick: () => void envoyer(),
  });
  mountButton(actions, {
    label: "Copier",
    variant: "secondary",
    onClick: () => void copier(),
  });
  return actions;
}

function barreOnglets(): HTMLElement {
  const barre = document.createElement("div");
  barre.className = "onglets";
  barre.setAttribute("role", "tablist");
  const pages = pagesVisibles();
  // Une page devenue invisible renvoie à la demande, sans écran vide.
  if (!pages.some(([id]) => id === page)) page = "demande";
  for (const [id, libelle] of pages) {
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.setAttribute("role", "tab");
    bouton.setAttribute("aria-selected", String(page === id));
    bouton.textContent =
      id === "controles" && diagnostic.length
        ? `${libelle} (${diagnostic.length})`
        : libelle;
    bouton.addEventListener("click", () => {
      if (page === id) return;
      page = id;
      rendre();
    });
    barre.append(bouton);
  }
  return barre;
}

function pageDemande(): HTMLElement {
  const zone = bloc("page");
  zone.append(
    phrase(
      "sub",
      "Écrivez votre demande comme elle vient, même en désordre. Le panneau la réécrit en prompt structuré : rôle, contexte, objectif, tâche, format, contraintes.",
    ),
  );

  const zoneChamp = document.createElement("div");
  zoneChamp.className = "field";
  const champ = mountTextField(zoneChamp, {
    label: "Votre demande",
    value: demande,
    multiline: true,
    rows: 5,
    placeholder:
      "Exemple : je dois former des conseillers bancaires à la fraude, fais-moi le programme d'une journée",
    helper:
      "Aucune mise en forme demandée : le panneau s'occupe de la structure.",
    onChange: (v: string) => {
      demande = v;
      champ.update({ value: v });
      bouton.update({ disabled: !v.trim() || chargement });
    },
  });
  zone.append(zoneChamp);

  const zoneTypes = bloc("options");
  zoneTypes.append(
    phrase("titre-bloc", "Type de demande, plusieurs possibles"),
    phrase(
      "sub",
      "Cochez plusieurs types quand le prompt doit enchaîner les actions, par exemple comparer puis recommander.",
    ),
  );

  // Grille compacte : le libellé seul reste lisible sur deux colonnes.
  const grille = document.createElement("div");
  grille.className = "types";
  for (const [cle, def] of Object.entries(INTENTIONS)) {
    const conteneur = document.createElement("div");
    const boite = mountCheckbox(conteneur, {
      label: def.label,
      checked: intentions.has(cle),
      onChange: (coche: boolean) => {
        // La dernière case cochée reste cochée : sans type, le prompt ne dit rien.
        if (!coche && intentions.size <= 1) {
          boite.update({ checked: true });
          return;
        }
        if (coche) intentions.add(cle);
        else intentions.delete(cle);
        boite.update({ checked: intentions.has(cle) });
      },
    });
    // La phrase d'usage reste accessible au survol, sans occuper la grille.
    const caseACocher = conteneur.querySelector("button");
    if (caseACocher) caseACocher.title = def.quand;
    grille.append(conteneur);
  }
  zoneTypes.append(grille);
  zone.append(zoneTypes);

  const zoneTemperature = document.createElement("div");
  zoneTemperature.className = "field";
  mountSelect(zoneTemperature, {
    label: "Créativité",
    value: String(temperature),
    options: [
      {
        id: "0.1",
        label: "Précise",
        hint: "0,1 : suit les consignes au mot près",
      },
      {
        id: "0.2",
        label: "Standard",
        hint: "0,2 : marge de formulation, reste fidèle",
      },
      {
        id: "0.8",
        label: "Créative",
        hint: "0,8 : pour explorer ou comparer seulement",
      },
    ],
    onChange: (v: string) => {
      temperature = Number(v);
    },
  });
  zone.append(zoneTemperature);

  const zoneOptions = bloc("options");
  zoneOptions.append(phrase("titre-bloc", "Ce qu'il faut ajouter au prompt"));

  for (const [cle, option] of Object.entries(OPTIONS)) {
    const conteneur = document.createElement("div");
    const interrupteur = mountSwitch(conteneur, {
      label: option.label,
      description: option.aide,
      checked: actives.has(cle),
      onChange: (coche: boolean) => {
        if (coche) actives.add(cle);
        else actives.delete(cle);
        interrupteur.update({ checked: coche });
      },
    });
    zoneOptions.append(conteneur);
  }

  const conteneurTermes = document.createElement("div");
  mountSwitch(conteneurTermes, {
    label: TERMES.label,
    description: TERMES.aide,
    checked: true,
    disabled: true,
    onChange: () => {},
  });
  zoneOptions.append(conteneurTermes);
  zone.append(zoneOptions);

  const zoneBouton = document.createElement("div");
  const choisies = ordreIntentions();
  const libelle = chargement
    ? "Réécriture en cours"
    : choisies.length
      ? `Réécrire : ${choisies.map((cle) => INTENTIONS[cle].label).join(", ")}`
      : "Choisissez un type de demande";
  const bouton = mountButton(zoneBouton, {
    label: libelle,
    loading: chargement,
    disabled: !demande.trim() || chargement || choisies.length === 0,
    onClick: () => void reformuler(),
  });
  zone.append(zoneBouton);

  if (chargement) {
    const attente = document.createElement("div");
    mountSpinner(attente, { label: "Le petit modèle réécrit la demande" });
    const compteur = document.createElement("div");
    compteur.id = "chrono";
    compteur.className = "chrono";
    compteur.textContent = depart ? secondes(Date.now() - depart) : "0,0 s";
    zone.append(attente, compteur);
  } else if (total > 0) {
    zone.append(phrase("chrono", `Réécriture terminée en ${secondes(total)}.`));
  }

  return zone;
}

function pageQqoqcp(): HTMLElement {
  const zone = bloc("page");
  zone.append(
    phrase(
      "sub",
      "Six champs QQOQCP, quatre familles de contraintes, puis un prompt composé sur place. Aucun appel au modèle : la page sert quand la réécriture automatique n'est pas voulue.",
    ),
  );

  for (const champ of CHAMPS_QQOQCP) {
    const conteneur = document.createElement("div");
    conteneur.className = "field";
    mountTextField(conteneur, {
      label: LIBELLES_QQOQCP[champ],
      value: qqoqcp[champ],
      multiline: true,
      rows: 2,
      onChange: (v: string) => {
        qqoqcp = { ...qqoqcp, [champ]: v };
        boutonComposer.update({ disabled: !qqoqcpRempli() });
      },
    });
    zone.append(conteneur);
  }

  // Les quatre familles de contraintes du cours, sous les six champs QQOQCP.
  const FAMILLES_QQOQCP: Array<[keyof Contraintes, string, string]> = [
    ["style", "Style", "ton neutre, ton professionnel"],
    ["longueur", "Longueur", "exactement 100 mots, maximum 300 mots"],
    ["structure", "Structure", "liste à puces, tableau comparatif"],
    ["contenu", "Contenu", "ne pas inclure de projections, cite des sources"],
  ];
  zone.append(
    phrase(
      "titre-bloc",
      "Contraintes, quatre familles : une seule suffit pour composer",
    ),
  );
  for (const [cle, label, exemple] of FAMILLES_QQOQCP) {
    const conteneur = document.createElement("div");
    conteneur.className = "field";
    mountTextField(conteneur, {
      label,
      value: contraintes[cle],
      placeholder: exemple,
      helper: cle === "style" ? AIDE_STYLE : undefined,
      multiline: true,
      rows: 2,
      onChange: (v: string) => {
        contraintes = { ...contraintes, [cle]: v };
        boutonComposer.update({ disabled: !qqoqcpRempli() });
      },
    });
    zone.append(conteneur);
  }

  // Automatisation du cours : un déclencheur conditionnel par ligne.
  const zoneRegles = document.createElement("div");
  zoneRegles.className = "field";
  mountTextField(zoneRegles, {
    label: "Règles conditionnelles",
    value: reglesConditionnelles.join("\n"),
    helper: "Une règle par ligne, sous la forme Si … alors …",
    placeholder:
      "Si le message demande un devis, alors extrais le nom du client, le produit et la quantité",
    multiline: true,
    rows: 3,
    onChange: (v: string) => {
      reglesConditionnelles = v
        .split("\n")
        .map((ligne) => ligne.trim())
        .filter(Boolean);
      boutonComposer.update({ disabled: !qqoqcpRempli() });
    },
  });
  zone.append(zoneRegles);

  // Ton préréglé : il écrit la phrase entière dans la famille Style.
  const zoneTon = document.createElement("div");
  zoneTon.className = "field";
  mountSelect(zoneTon, {
    label: "Ton",
    value: TONS.find((ton) => ton.valeur === contraintes.style)?.id ?? "",
    options: [
      { id: "", label: "Aucun", hint: "aucun ton préréglé" },
      ...TONS.map((ton) => ({
        id: ton.id,
        label: ton.label,
        hint: ton.hint,
      })),
    ],
    onChange: (id: string) => {
      const ton = TONS.find((entree) => entree.id === id);
      contraintes = { ...contraintes, style: ton ? ton.valeur : "" };
      rendre();
    },
  });
  zone.append(zoneTon);

  // Format de sortie : il remplit le champ format du prompt composé.
  const zoneFormat = document.createElement("div");
  zoneFormat.className = "field";
  mountSelect(zoneFormat, {
    label: "Format de sortie",
    value:
      FORMATS_SORTIE.find((format) => format.valeur === formatChoisi)?.id ?? "",
    options: [
      { id: "", label: "Aucun", hint: "aucun format préréglé" },
      ...FORMATS_SORTIE.map((format) => ({
        id: format.id,
        label: format.label,
        hint: format.hint,
      })),
    ],
    onChange: (id: string) => {
      formatChoisi =
        FORMATS_SORTIE.find((entree) => entree.id === id)?.valeur ?? "";
      rendre();
    },
  });
  zone.append(zoneFormat, phrase("couv-note", AIDE_FORMAT));

  const zoneBouton = document.createElement("div");
  const boutonComposer = mountButton(zoneBouton, {
    label: "Composer le prompt",
    disabled: !qqoqcpRempli(),
    onClick: () => composerLocal(),
  });
  zone.append(zoneBouton);

  if (origine === "local" && resultat) {
    const blocResultat = bloc("resultat-local");
    blocResultat.append(
      phrase("titre-bloc", "Prompt composé"),
      prerempli(resultat),
      actionsPrompt(),
    );
    zone.append(blocResultat);
  }

  return zone;
}

function secondesCourtes(ms: number): string {
  return secondes(ms);
}

// Quatre indicateurs, tous calculés : aucune note de qualité inventée.
function indicateurs(): HTMLElement | null {
  if (!mesure) return null;
  const zone = bloc("indicateurs");
  zone.append(phrase("titre-bloc", "Indicateurs de la dernière exécution"));

  const longueur =
    mesure.motsDemandes === null
      ? `${mesure.mots} mots, aucune longueur demandée`
      : `${mesure.mots} mots sur ${mesure.motsDemandes} demandés, écart ${mesure.ecartLongueur} %`;
  zone.append(phrase("chrono", longueur));
  zone.append(
    phrase(
      "chrono",
      mesure.formatConforme
        ? `Format conforme, ${mesure.elementsFormat} élément(s).`
        : `Format non conforme : ${mesure.manquants.join(", ")}.`,
    ),
  );
  zone.append(phrase("chrono", `Couverture QQOQCP : ${mesure.couverture}/6.`));
  zone.append(
    phrase(
      "chrono",
      `Contrôles : ${diagnostic.length} erreur(s), ${avertissements.length} avertissement(s).`,
    ),
  );
  if (voteExecution) {
    zone.append(
      phrase(
        "chrono",
        `Vote majoritaire : ${voteExecution.voix} voix sur ${voteExecution.total} pour « ${voteExecution.gagnant || "aucune conclusion"} ».`,
      ),
    );
  }

  if (comparaison) {
    const ton =
      comparaison.verdict === "mieux"
        ? "success"
        : comparaison.verdict === "moins bien"
          ? "warning"
          : "info";
    const boite = document.createElement("div");
    mountBanner(boite, {
      tone: ton,
      title:
        comparaison.verdict === "mieux"
          ? "Changement bénéfique, conservez-le."
          : comparaison.verdict === "moins bien"
            ? "Changement coûteux, revenez à la version précédente."
            : "Changement neutre, aucun indicateur ne bouge.",
      body: comparaison.raisons.join(" "),
    });
    zone.append(boite);
  }
  return zone;
}

// Une entrée après l'autre, jamais en parallèle : le petit modèle reste seul.
async function executerEntree(entree: string): Promise<{
  entree: string;
  texte: string;
  mesure: Mesure;
  f1: number | null;
}> {
  const base = `${resultat}\n\nEntrée :\n${entree}`;
  let texte = "";
  if (actives.has("pas_a_pas")) {
    // Self-consistency : trois chemins, un vote majoritaire.
    const reponses: string[] = [];
    for (let essai = 0; essai < 3; essai += 1) {
      const reponse = await host.generate({
        prompt: `${base}\n\n${MOTIF_VOTE}`,
        maxOutputTokens: MAX_OUTPUT_TOKENS,
      });
      reponses.push(reponse.text);
    }
    voteExecution = vote(reponses);
    texte = reponses[0] ?? "";
  } else {
    const reponse = await host.generate({
      prompt: base,
      maxOutputTokens: MAX_OUTPUT_TOKENS,
    });
    voteExecution = null;
    texte = reponse.text;
  }
  const etat = dernier ? couverture(dernier) : null;
  const remplis = etat
    ? CHAMPS_QQOQCP.filter((champ) => etat[champ]).length
    : 0;
  const resultatMesure = mesurer(
    texte,
    dernier?.format ?? "",
    dernier?.contraintes ?? contraintes,
    remplis,
  );
  const f1 = reponseAttendue.trim() ? rouge1(reponseAttendue, texte).f1 : null;
  return { entree, texte, mesure: resultatMesure, f1 };
}

async function executer() {
  const remplies = entrees.map((valeur) => valeur.trim()).filter(Boolean);
  if (!resultat || remplies.length === 0 || execution) return;
  execution = true;
  rendre();
  try {
    const collecte: Array<{
      entree: string;
      texte: string;
      mesure: Mesure;
      f1: number | null;
    }> = [];
    for (const entree of remplies) {
      collecte.push(await executerEntree(entree));
    }
    const derniere = collecte[collecte.length - 1];
    sortieExecution = derniere.texte;
    executions = collecte;
    mesureAvant = mesure;
    mesure = derniere.mesure;
    comparaison = mesureAvant ? comparer(mesureAvant, derniere.mesure) : null;
  } catch (erreur) {
    const code = (erreur as { code?: string })?.code;
    await host.toast({
      kind: "error",
      message:
        code === "NO_MODEL"
          ? "Aucun petit modèle configuré pour exécuter le prompt."
          : `Exécution impossible : ${erreur instanceof Error ? erreur.message : String(erreur)}`,
    });
  }
  execution = false;
  rendre();
}

// Le changement atomique se garde ou se jette : la version d'avant reste là.
function revenir() {
  if (!versionPrecedente) return;
  resultat = versionPrecedente.resultat;
  dernier = versionPrecedente.dernier;
  versionPrecedente = null;
  mesure = null;
  mesureAvant = null;
  comparaison = null;
  sortieExecution = "";
  executions = [];
  voteExecution = null;
  void host.toast({ kind: "info", message: "Version précédente restaurée." });
  rendre();
}

function conserver() {
  if (!versionPrecedente) return;
  versionPrecedente = null;
  void host.toast({ kind: "success", message: "Changement conservé." });
  rendre();
}

function pagePrompt(): HTMLElement {
  const zone = bloc("page");
  zone.append(prerempli(resultat || "Aucun prompt produit, voir Contrôles."));

  // Ligne discrète : ce que la couverture ne dit pas encore, sans verdict.
  if (dernier) {
    const etat = couverture(dernier);
    const remplis = CHAMPS_QQOQCP.filter((champ) => etat[champ]).length;
    const manquants = CHAMPS_QQOQCP.filter((champ) => !etat[champ]).map(
      (champ) => NOMS_QQOQCP[champ],
    );
    if (manquants.length) {
      zone.append(
        phrase(
          "couv-note",
          `QQOQCP : ${remplis}/6, manque ${manquants.join(", ")}.`,
        ),
      );
    }
  }

  if (origine === "local") {
    zone.append(
      phrase("couv-note", "Prompt composé localement, sans modèle ni attente."),
    );
  }
  if (dejaReecrit) {
    zone.append(
      phrase("couv-note", "Déjà réécrit : réponse immédiate, sans appel."),
    );
  }

  if (origine === "modele" && total > 0) {
    zone.append(phrase("chrono", `Réécriture terminée en ${secondes(total)}.`));
  }
  if (chargement) {
    const attente = document.createElement("div");
    mountSpinner(attente, { label: "Le petit modèle réécrit la demande" });
    const compteur = document.createElement("div");
    compteur.id = "chrono";
    compteur.className = "chrono";
    compteur.textContent = depart ? secondes(Date.now() - depart) : "0,0 s";
    zone.append(attente, compteur);
  }
  if (resultat) {
    // Boucle du cours : exécuter, mesurer, comparer, conserver ou revenir.
    const zoneBoucle = bloc("boucle");
    zoneBoucle.append(
      phrase("titre-bloc", "Exécuter et mesurer"),
      phrase(
        "couv-note",
        "Jusqu'à cinq entrées représentatives, les mêmes à chaque essai. Le format se vérifie, le contenu non.",
      ),
    );
    const aucuneSaisie = () => !entrees.some((entree) => entree.trim());
    entrees.forEach((valeur, index) => {
      const conteneur = document.createElement("div");
      conteneur.className = "field";
      mountTextField(conteneur, {
        label:
          entrees.length > 1 ? `Entrée de test ${index + 1}` : "Entrée de test",
        value: valeur,
        multiline: true,
        rows: 3,
        placeholder:
          "Exemple : rapport d'entretien client de 30 minutes, à résumer",
        onChange: (v: string) => {
          entrees = entrees.map((entree, rang) =>
            rang === index ? v : entree,
          );
          boutonExecuter.update({ disabled: aucuneSaisie() || execution });
        },
      });
      zoneBoucle.append(conteneur);
    });
    if (entrees.length < MAX_ENTREES) {
      const zoneAjout = document.createElement("div");
      zoneAjout.className = "actions";
      mountButton(zoneAjout, {
        label: "Ajouter une entrée",
        variant: "secondary",
        disabled: execution,
        onClick: () => {
          entrees = [...entrees, ""];
          rendre();
        },
      });
      zoneBoucle.append(zoneAjout);
    }

    // Une seule réponse attendue pour l'ensemble : elle ajoute le f1.
    const conteneurAttendu = document.createElement("div");
    conteneurAttendu.className = "field";
    mountTextField(conteneurAttendu, {
      label: "Réponse attendue, facultative",
      value: reponseAttendue,
      helper:
        "Remplie, elle ajoute le recouvrement f1 de chaque sortie. Vide, rien ne change.",
      multiline: true,
      rows: 2,
      onChange: (v: string) => {
        reponseAttendue = v;
      },
    });
    zoneBoucle.append(conteneurAttendu);

    const boutonExecuter = mountButton(zoneBoucle, {
      label: execution ? "Exécution en cours" : "Exécuter et mesurer",
      loading: execution,
      disabled: aucuneSaisie() || execution,
      onClick: () => void executer(),
    });

    const blocIndicateurs = indicateurs();
    if (blocIndicateurs) zoneBoucle.append(blocIndicateurs);

    if (executions.length) {
      const recap = document.createElement("table");
      recap.className = "recap";
      const entete = document.createElement("tr");
      for (const titre of ["Entrée", "Mots", "Écart", "Format", "F1"]) {
        const cellule = document.createElement("th");
        cellule.textContent = titre;
        entete.append(cellule);
      }
      recap.append(entete);
      for (const ligne of executions) {
        const rangee = document.createElement("tr");
        const valeurs = [
          ligne.entree.length > 40
            ? `${ligne.entree.slice(0, 40)}...`
            : ligne.entree,
          String(ligne.mesure.mots),
          ligne.mesure.ecartLongueur === null
            ? "non chiffré"
            : `${ligne.mesure.ecartLongueur} %`,
          ligne.mesure.formatConforme ? "conforme" : "non conforme",
          ligne.f1 === null ? "sans référence" : `${ligne.f1} %`,
        ];
        for (const valeur of valeurs) {
          const cellule = document.createElement("td");
          cellule.textContent = valeur;
          rangee.append(cellule);
        }
        recap.append(rangee);
      }
      zoneBoucle.append(recap);
      const agregat = agreger(executions.map((ligne) => ligne.mesure));
      zoneBoucle.append(
        phrase(
          "chrono",
          `${agregat.total} entrée(s) exécutée(s), ${agregat.conformes} format(s) conforme(s), écart moyen ${agregat.ecartMoyen === null ? "non chiffré" : `${agregat.ecartMoyen} %`}.`,
        ),
      );
    }

    if (sortieExecution) {
      zoneBoucle.append(
        phrase("titre-bloc", "Sortie obtenue"),
        prerempli(sortieExecution.slice(0, 4000)),
      );
    }

    if (versionPrecedente) {
      const decisions = document.createElement("div");
      decisions.className = "actions";
      mountButton(decisions, {
        label: "Conserver le changement",
        onClick: () => conserver(),
      });
      mountButton(decisions, {
        label: "Revenir à la version précédente",
        variant: "secondary",
        onClick: () => revenir(),
      });
      zoneBoucle.append(decisions);
    }
    zone.append(zoneBoucle);
  }

  if (resultat) zone.append(actionsPrompt());
  return zone;
}

function pageControles(): HTMLElement {
  const zone = bloc("page");
  if (!diagnostic.length && !avertissements.length) {
    zone.append(
      phrase(
        "diag-ok",
        "Les six composants sont présents et la créativité correspond au type de demande.",
      ),
    );
  }
  for (const message of diagnostic) {
    const boite = document.createElement("div");
    mountBanner(boite, { tone: "warning", title: message });
    zone.append(boite);
  }
  // Avertissements sous les erreurs : ils n'empêchent pas d'envoyer le prompt.
  for (const message of avertissements) {
    const boite = document.createElement("div");
    mountBanner(boite, { tone: "info", title: message });
    zone.append(boite);
  }
  if (total > 0 || sysCar > 0) {
    zone.append(phrase("titre-bloc", "Mesures, pour comparer deux modèles"));
    zone.append(
      phrase(
        "chrono",
        `Dernière mesure : ${total > 0 ? secondes(total) : "cache"} , entrée ${sysCar} caractères, réponse ${repCar} caractères.`,
      ),
    );
    mesures.slice(0, 5).forEach((mesure, index) => {
      zone.append(
        phrase(
          "chrono",
          `#${index + 1} : ${secondes(mesure.ms)} , entrée ${mesure.entree}, réponse ${mesure.sortie}.`,
        ),
      );
    });
  }
  if (ambiguites.length) {
    zone.append(phrase("titre-bloc", "Ambiguïtés déclarées"));
    for (const ambiguite of ambiguites) {
      const boite = document.createElement("div");
      boite.className = "ambiguite";
      mountText(boite, {
        text: `Extrait : ${ambiguite.extrait || "(vide)"}. Correction : ${ambiguite.correction || "à préciser"}.`,
      });
      zone.append(boite);
    }
  } else {
    zone.append(phrase("diag-ok", "Aucune ambiguïté détectée."));
  }
  return zone;
}

function pageBrut(): HTMLElement {
  return bloc("page", prerempli(jsonBrut || "Aucune donnée."));
}

function rendre() {
  root.innerHTML = "";

  const titre = document.createElement("div");
  titre.className = "titre-panneau";
  mountText(titre, { text: "Reformulateur" });
  root.append(titre, barreOnglets());

  const contenu =
    page === "qqoqcp"
      ? pageQqoqcp()
      : page === "prompt"
        ? pagePrompt()
        : page === "controles"
          ? pageControles()
          : page === "brut"
            ? pageBrut()
            : pageDemande();
  root.append(contenu);
}

host.onReady((ctx) => {
  applyHostReady(ctx, document.documentElement);
  if (mounted) return;
  mounted = true;
  rendre();
});
