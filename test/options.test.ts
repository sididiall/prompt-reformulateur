import { describe, expect, test } from "bun:test";
import { composer } from "../src/assemble";
import { OPTIONS, type Prompt } from "../src/rules";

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
  exemples: "Module 1 : accueil, 30 min",
  techniques: [],
  intention: "rediger",
  qqoqcp: { qui: "le service formation" },
};

const avec = (options: string[]): string =>
  composer({ ...base, techniques: options });

// Chaque interrupteur du panneau doit changer le texte produit.
describe("interrupteurs", () => {
  test("chaque clé de OPTIONS existe encore", () => {
    expect(Object.keys(OPTIONS).sort()).toEqual(
      [
        "conditionnels",
        "etapes",
        "exemples",
        "format_strict",
        "pas_a_pas",
        "questions",
        "raisonnement",
        "role",
      ].sort(),
    );
  });

  test("rôle : la phrase Tu es suit l'interrupteur", () => {
    expect(avec(["role"]).startsWith("Tu es concepteur")).toBe(true);
    expect(avec([])).not.toContain("Tu es ");
  });

  test("exemples : la section suit l'interrupteur", () => {
    expect(avec(["exemples"])).toContain("Exemples :");
    expect(avec(["exemples"])).toContain("Module 1 : accueil");
    expect(avec([])).not.toContain("Exemples :");
  });

  test("questions : la phrase de clarification apparaît", () => {
    expect(avec(["questions"])).toContain(
      "Avant de produire, pose les questions dont tu as besoin.",
    );
    expect(avec([])).not.toContain("pose les questions");
  });

  test("etapes : la phrase d'étapes numérotées apparaît", () => {
    expect(avec(["etapes"])).toContain("Procède par étapes numérotées.");
    expect(avec([])).not.toContain("étapes numérotées");
  });

  test("raisonnement : la réponse finale séparée est demandée", () => {
    expect(avec(["raisonnement"])).toContain(
      "Détaille ton raisonnement, puis termine par une Réponse finale séparée.",
    );
    expect(avec([])).not.toContain("Réponse finale");
  });

  test("format_strict : aucun texte hors format", () => {
    expect(avec(["format_strict"])).toContain(
      "N'ajoute aucun texte en dehors du format demandé.",
    );
    expect(avec([])).not.toContain("en dehors du format");
  });

  test("aucun interrupteur ne produit de tiret cadratin", () => {
    for (const cle of Object.keys(OPTIONS)) {
      expect(avec([cle])).not.toContain("\u2014");
    }
  });
});
