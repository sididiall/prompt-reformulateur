import { describe, expect, test } from "bun:test";
import { composer, composerDepuisQqoqcp } from "../src/assemble";
import { MOTIF_VOTE, agreger, rouge1, vote } from "../src/boucle";
import {
  OPTIONS,
  exemplesSansRaisonnement,
  reglesIncompletes,
  type Prompt,
} from "../src/rules";

const base: Prompt = {
  role: "concepteur pédagogique",
  contexte: "une équipe de conseillers bancaires doit détecter les fraudes",
  objectif: "disposer d'un plan de formation d'une journée",
  tache: "rédige le programme avec les modules et les durées",
  format: "tableau avec les colonnes Module et Durée",
  exigences: "chaque module porte une durée chiffrée",
  contraintes: {
    style: "ton neutre et factuel",
    longueur: "exactement 100 mots",
    structure: "liste à puces",
    contenu: "cite une source par module",
  },
  exemples: "",
  techniques: [],
  intention: "rediger",
};

const avec = (options: string[], extra: Partial<Prompt> = {}): string =>
  composer({ ...base, techniques: options, ...extra });

const SECTION_PAS_A_PAS =
  "Réfléchis étape par étape, en explicitant chaque déduction, puis termine par une Réponse finale séparée.";

describe("zero-shot CoT", () => {
  test("pas_a_pas écrit la phrase de déclenchement du cours", () => {
    expect(avec(["pas_a_pas"])).toContain(SECTION_PAS_A_PAS);
    expect(avec([])).not.toContain("étape par étape");
  });

  test("pas_a_pas et raisonnement ne se doublent pas", () => {
    const texte = avec(["raisonnement", "pas_a_pas"]);
    expect(texte.split(SECTION_PAS_A_PAS).length - 1).toBe(1);
    expect(texte).not.toContain("Détaille ton raisonnement");
  });

  test("raisonnement seul garde son texte d'origine", () => {
    expect(avec(["raisonnement"])).toContain(
      "Détaille ton raisonnement, puis termine par une Réponse finale séparée.",
    );
  });
});

describe("few-shot CoT", () => {
  const exemple = (texte: string): Prompt => ({
    ...base,
    exemples: texte,
    techniques: ["exemples"],
  });

  test("un exemple sans marqueur de raisonnement avertit", () => {
    const messages = exemplesSansRaisonnement(exemple("Devis : 12 palettes"));
    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain("Ajoutez les étapes");
  });

  test("un exemple avec donc passe", () => {
    expect(
      exemplesSansRaisonnement(exemple("Devis : 12 palettes, donc 4 camions")),
    ).toEqual([]);
  });

  test("les marqueurs étape et flèche passent aussi", () => {
    expect(exemplesSansRaisonnement(exemple("Étape 1 : compter"))).toEqual([]);
    expect(
      exemplesSansRaisonnement(exemple("12 palettes -> 4 camions")),
    ).toEqual([]);
  });

  test("sans l'option exemples, aucun avertissement", () => {
    expect(
      exemplesSansRaisonnement({ ...base, exemples: "Devis : 12 palettes" }),
    ).toEqual([]);
  });
});

describe("vote majoritaire", () => {
  test("trois réponses, la plus fréquente gagne", () => {
    const resultat = vote([
      "chemin long\nConclusion 1 : Paris",
      "autre chemin\nConclusion 1 : Lyon",
      "troisième\nconclusion 1 : paris.",
    ]);
    expect(resultat.gagnant).toBe("Conclusion 1 : Paris");
    expect(resultat.voix).toBe(2);
    expect(resultat.total).toBe(3);
  });

  test("à égalité, le premier chemin apparu gagne", () => {
    const resultat = vote(["Conclusion A", "Conclusion B"]);
    expect(resultat.gagnant).toBe("Conclusion A");
    expect(resultat.voix).toBe(1);
    expect(resultat.total).toBe(2);
  });

  test("une réponse vide ne compte pas mais reste dans le total", () => {
    const resultat = vote(["", "Conclusion A", "   "]);
    expect(resultat.gagnant).toBe("Conclusion A");
    expect(resultat.voix).toBe(1);
    expect(resultat.total).toBe(3);
  });

  test("aucune réponse exploitable ne casse rien", () => {
    expect(vote(["", "  "])).toEqual({ gagnant: "", voix: 0, total: 2 });
    expect(vote([])).toEqual({ gagnant: "", voix: 0, total: 0 });
  });

  test("la normalisation ignore casse, ponctuation finale et espaces doubles", () => {
    const resultat = vote([
      "Termine ici\n  Conclusion :  Paris!  ",
      "Autre route\nconclusion : paris",
    ]);
    expect(resultat.voix).toBe(2);
    expect(resultat.total).toBe(2);
  });

  test("le motif de vote est le texte exact du cours", () => {
    expect(MOTIF_VOTE).toBe(
      "Produis trois raisonnements indépendants, puis conclus par trois lignes distinctes commençant par Conclusion 1, Conclusion 2 et Conclusion 3.",
    );
  });
});

describe("règles conditionnelles", () => {
  const regles = [
    "Si le message demande un devis, alors extrais le nom du client, le produit et la quantité",
    "Si le client refuse, alors propose un rendez-vous téléphonique",
  ];

  test("conditionnels ajoute la section, une ligne par règle", () => {
    const texte = avec(["conditionnels"], { reglesConditionnelles: regles });
    expect(texte).toContain("Règles conditionnelles :");
    expect(texte).toContain(`- ${regles[0]}`);
    expect(texte).toContain(`- ${regles[1]}`);
  });

  test("les règles sortent dans l'ordre saisi", () => {
    const texte = avec(["conditionnels"], { reglesConditionnelles: regles });
    expect(texte.indexOf(regles[0])).toBeLessThan(texte.indexOf(regles[1]));
  });

  test("sans l'option, aucune section même avec des règles", () => {
    expect(avec([], { reglesConditionnelles: regles })).not.toContain(
      "Règles conditionnelles",
    );
  });

  test("la voie QQOQCP porte aussi les règles", () => {
    const texte = composerDepuisQqoqcp(
      { quoi: "traiter les demandes entrantes" },
      undefined,
      "",
      regles,
    );
    expect(texte).toContain(`- ${regles[0]}`);
  });

  test("une règle sans condition ou sans action avertit", () => {
    expect(reglesIncompletes(["alors seulement, envoyer"])).toHaveLength(1);
    expect(
      reglesIncompletes(["Si le client signe, envoyer la facture"]),
    ).toHaveLength(1);
  });

  test("une règle complète passe et une liste vide est ignorée", () => {
    expect(reglesIncompletes([regles[0]])).toEqual([]);
    expect(reglesIncompletes([])).toEqual([]);
  });

  test("l'option conditionnels ne produit aucun tiret cadratin", () => {
    const texte = avec(["conditionnels"], { reglesConditionnelles: regles });
    expect(texte).not.toContain("\u2014");
    expect(OPTIONS.conditionnels.technique).toBe("conditionnels");
  });
});

describe("recouvrement et agrégat", () => {
  test("une réponse identique vaut cent partout", () => {
    expect(
      rouge1(
        "le client signe le devis mardi",
        "le client signe le devis mardi",
      ),
    ).toEqual({ precision: 100, rappel: 100, f1: 100 });
  });

  test("sans mot commun, tout vaut zéro", () => {
    expect(rouge1("client devis", "chat chien")).toEqual({
      precision: 0,
      rappel: 0,
      f1: 0,
    });
  });

  test("une réponse partielle donne un f1 entre les deux", () => {
    const resultat = rouge1(
      "le client signe le devis mardi",
      "le client signe",
    );
    expect(resultat.f1).toBeGreaterThan(0);
    expect(resultat.f1).toBeLessThan(100);
    expect(resultat.precision).toBe(100);
  });

  test("une référence vide donne zéro sans exception", () => {
    expect(rouge1("", "n'importe quoi")).toEqual({
      precision: 0,
      rappel: 0,
      f1: 0,
    });
  });

  test("accents, casse et ponctuation sont ignorés", () => {
    expect(
      rouge1("Décision finale validée.", "decision finale validee").f1,
    ).toBe(100);
  });

  test("l'agrégat compte les conformes et moyenne les écarts", () => {
    const mesure = (formatConforme: boolean, ecartLongueur: number | null) => ({
      mots: 10,
      motsDemandes: null,
      ecartLongueur,
      formatConforme,
      elementsFormat: 1,
      manquants: [],
      couverture: 1,
    });
    const resultat = agreger([
      mesure(true, 10),
      mesure(true, -20),
      mesure(false, null),
    ]);
    expect(resultat.total).toBe(3);
    expect(resultat.conformes).toBe(2);
    expect(resultat.ecartMoyen).toBe(-5);
  });

  test("l'agrégat d'une liste vide ne casse pas", () => {
    expect(agreger([])).toEqual({ total: 0, conformes: 0, ecartMoyen: null });
  });
});
