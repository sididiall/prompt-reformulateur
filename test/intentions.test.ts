import { describe, expect, test } from "bun:test";
import { composer } from "../src/assemble";
import { intentionsChoisies, valider, type Prompt } from "../src/rules";

const base: Prompt = {
  role: "concepteur pédagogique spécialisé en formation pour adultes",
  contexte:
    "nous devons former des conseillers bancaires à la détection des fraudes",
  objectif: "disposer d'un plan de formation d'une journée",
  tache:
    "rédige le programme détaillé avec les modules et les objectifs pédagogiques",
  format: "tableau avec les colonnes Module, Objectif, Méthode, Durée",
  exigences:
    "le programme indique les modules, leur durée et un appel à l'action final",
  contraintes: {
    style: "ton neutre et factuel",
    longueur: "exactement 100 mots",
    structure: "liste à puces",
    contenu: "cite des sources pour chaque affirmation",
  },
  exemples: "",
  techniques: ["role"],
  intention: "rediger",
  qqoqcp: {
    qui: "des conseillers bancaires",
    ou: "en salle de formation, à Bamako",
    quand: "sur une journée, avant la prochaine campagne",
  },
};

const occurrences = (texte: string, motif: string) =>
  texte.split(motif).length - 1;

// Lignes de la section Consignes, sans compter les autres listes du prompt.
function lignesConsignes(texte: string): string[] {
  const debut = texte.indexOf("Consignes :");
  if (debut < 0) return [];
  const bloc = texte.slice(debut, texte.indexOf("Format attendu :"));
  return bloc.split("\n").filter((ligne) => ligne.startsWith("- "));
}

describe("intentionsChoisies", () => {
  test("retombe sur intention quand intentions est absent", () => {
    expect(
      intentionsChoisies({
        ...base,
        intention: "comparer",
        intentions: undefined,
      }),
    ).toEqual(["comparer"]);
  });

  test("la liste prime sur le type unique", () => {
    expect(
      intentionsChoisies({
        ...base,
        intention: "rediger",
        intentions: ["comparer", "decider"],
      }),
    ).toEqual(["comparer", "decider"]);
  });

  test("liste vide et type absent rendent une liste vide", () => {
    expect(
      intentionsChoisies({ ...base, intention: undefined, intentions: [] }),
    ).toEqual([]);
  });

  test("écarte une intention inconnue", () => {
    expect(
      intentionsChoisies({
        ...base,
        intention: "inexistante",
        intentions: undefined,
      }),
    ).toEqual([]);
  });
});

describe("composer, plusieurs types de demande", () => {
  test("deux intentions produisent Consignes avec deux lignes", () => {
    const texte = composer({
      ...base,
      intention: undefined,
      intentions: ["comparer", "decider"],
    });
    expect(occurrences(texte, "Consignes :")).toBe(1);
    expect(occurrences(texte, "Consigne :")).toBe(0);
    const lignes = lignesConsignes(texte);
    expect(lignes).toHaveLength(2);
    expect(lignes[0]).toContain("Compare au moins deux options");
    expect(lignes[1]).toContain("Recommande une seule option");
  });

  test("une intention garde le singulier", () => {
    const texte = composer({ ...base, intention: "rediger" });
    expect(occurrences(texte, "Consigne :")).toBe(1);
    expect(occurrences(texte, "Consignes :")).toBe(0);
    expect(texte).toContain("Consigne : Rédige un texte neuf");
  });

  test("respecte l'ordre de la liste", () => {
    const texte = composer({
      ...base,
      intention: undefined,
      intentions: ["decider", "comparer"],
    });
    expect(texte.indexOf("Recommande une seule option")).toBeLessThan(
      texte.indexOf("Compare au moins deux options"),
    );
  });

  test("aucune intention connue ne produit aucune section", () => {
    const texte = composer({
      ...base,
      intention: undefined,
      intentions: ["inexistante"],
    });
    expect(texte).not.toContain("Consigne");
  });
});

describe("valider, type de demande obligatoire", () => {
  test("liste d'intentions vide produit l'erreur demandée", () => {
    const diag = valider({ ...base, intention: undefined, intentions: [] });
    expect(diag.erreurs).toContain(
      "Choisissez au moins un type de demande : sans lui, le prompt ne dit pas ce qu'on attend.",
    );
  });

  test("température 0,8 refusée dès qu'un type parmi plusieurs n'explore pas", () => {
    const diag = valider({
      ...base,
      intention: undefined,
      intentions: ["comparer", "decider"],
      temperature: 0.8,
    });
    expect(diag.erreurs.join(" ")).toMatch(/température/i);
  });

  test("température 0,8 acceptée quand tous les types explorent", () => {
    expect(
      valider({
        ...base,
        intention: undefined,
        intentions: ["explorer"],
        temperature: 0.8,
      }).erreurs,
    ).toEqual([]);
  });
});

describe("composer, précisions QQOQCP", () => {
  test("rend chaque champ renseigné après le contexte", () => {
    const texte = composer({
      ...base,
      qqoqcp: { qui: "le service formation", quand: "avant le 30 juin" },
    });
    expect(texte).toContain("Précisions :");
    expect(texte).toContain("- Qui : le service formation.");
    expect(texte).toContain("- Quand : avant le 30 juin.");
    expect(texte.indexOf("Précisions :")).toBeGreaterThan(
      texte.indexOf("Contexte :"),
    );
    expect(texte.indexOf("Précisions :")).toBeLessThan(
      texte.indexOf("Objectif :"),
    );
  });

  test("n'ajoute ni champ vide ni champ déjà dit par le contexte", () => {
    const texte = composer({
      ...base,
      contexte: "les conseillers bancaires suivent la formation à Bamako",
      qqoqcp: { qui: "les conseillers bancaires", quand: "" },
    });
    expect(texte).not.toContain("- Qui :");
    expect(texte).not.toContain("- Quand :");
    expect(texte).not.toContain("Précisions :");
  });
});
