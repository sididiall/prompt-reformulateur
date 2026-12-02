import { describe, expect, test } from "bun:test";
import { baliserContexte, composer } from "../src/assemble";
import {
  couverture,
  jugementsSubjectifs,
  siglesNonDefinis,
  valider,
  type Prompt,
} from "../src/rules";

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
  // Le type de demande est obligatoire depuis le lot 4 : la fixture le porte.
  intention: "rediger",
  qqoqcp: {
    qui: "des conseillers bancaires",
    ou: "en salle de formation, à Bamako",
    quand: "sur une journée, avant la prochaine campagne",
  },
};

const vides = { style: "", longueur: "", structure: "", contenu: "" };

describe("contraintes en quatre familles", () => {
  test("refuse un prompt sans aucune contrainte", () => {
    const diag = valider({ ...base, contraintes: vides });
    expect(diag.erreurs.join(" ")).toMatch(/aucune contrainte/i);
  });

  test("accepte une seule famille remplie", () => {
    const diag = valider({
      ...base,
      contraintes: { ...vides, longueur: "maximum 300 mots" },
    });
    expect(diag.erreurs.join(" ")).not.toMatch(/aucune contrainte/i);
  });

  test("refuse l'absence d'exigence", () => {
    const diag = valider({ ...base, exigences: "" });
    expect(diag.erreurs.join(" ")).toMatch(/exigence/i);
  });
});

describe("jugements subjectifs", () => {
  test("repère « de qualité »", () => {
    const diag = jugementsSubjectifs({
      ...base,
      tache: "produis un texte de qualité",
    });
    expect(diag.join(" ")).toMatch(/"qualité" n'est pas mesurable/);
  });

  test("laisse passer une longueur chiffrée", () => {
    expect(
      jugementsSubjectifs({ ...base, tache: "produis un texte de 120 mots" }),
    ).toEqual([]);
  });
});

describe("sigles", () => {
  test("repère un sigle non défini", () => {
    expect(
      siglesNonDefinis({ ...base, tache: "suis le KPI chaque semaine" }),
    ).toContain("KPI");
  });

  test("ignore un sigle défini entre parenthèses", () => {
    expect(
      siglesNonDefinis({
        ...base,
        tache: "suis le KPI (indicateur clé de performance) chaque semaine",
      }),
    ).not.toContain("KPI");
  });
});

describe("couverture QQOQCP", () => {
  test("marque qui, quoi et pourquoi renseignés", () => {
    const etat = couverture({ ...base, qqoqcp: { qui: "l'équipe formation" } });
    expect(etat.qui).toBe(true);
    expect(etat.quoi).toBe(true);
    expect(etat.pourquoi).toBe(true);
  });

  test("signale les champs manquants", () => {
    const etat = couverture({ ...base, format: "", qqoqcp: {} });
    expect(etat.comment).toBe(false);
    expect(etat.ou).toBe(false);
    expect(etat.quand).toBe(false);
  });

  test("refuse une couverture sous cinq champs", () => {
    const diag = valider({ ...base, format: "", qqoqcp: {} });
    expect(diag.erreurs.join(" ")).toMatch(/couverture incomplète/i);
  });
});

describe("contexte balisé", () => {
  test("laisse un texte court intact", () => {
    const court = "un contexte de quelques mots suffit";
    expect(baliserContexte(court)).toBe(court);
  });

  test("balise un texte long sans rien perdre", () => {
    const paragraphes = [
      `Objectif de la séance. ${"a".repeat(400)}`,
      `Données fournies. ${"b".repeat(400)}`,
      `Contraintes du client. ${"c".repeat(400)}`,
      `Format de sortie attendu. ${"d".repeat(400)}`,
    ];
    const long = paragraphes.join("\n\n");
    const sortie = baliserContexte(long);
    for (const balise of [
      "[GOAL]",
      "[DATA]",
      "[CONSTRAINTS]",
      "[OUTPUT FORMAT]",
    ]) {
      expect(sortie).toContain(balise);
    }
    for (const paragraphe of paragraphes) {
      expect(sortie).toContain(paragraphe);
    }
  });
});

describe("composer, exigences avant contraintes", () => {
  test("place les exigences avant les contraintes", () => {
    const texte = composer(base);
    expect(texte.indexOf("Exigences :")).toBeGreaterThan(-1);
    expect(texte.indexOf("Exigences :")).toBeLessThan(
      texte.indexOf("Contraintes :"),
    );
  });

  test("rend chaque famille remplie sur sa ligne", () => {
    const texte = composer(base);
    expect(texte).toContain("- Style : ton neutre et factuel.");
    expect(texte).toContain("- Longueur : exactement 100 mots.");
    expect(texte).toContain("- Structure : liste à puces.");
    expect(texte).toContain(
      "- Contenu : cite des sources pour chaque affirmation.",
    );
  });

  test("omet une famille vide", () => {
    const texte = composer({
      ...base,
      contraintes: { ...vides, style: "ton neutre et factuel" },
    });
    expect(texte).toContain("- Style :");
    expect(texte).not.toContain("- Longueur :");
  });
});
