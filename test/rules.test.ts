import { describe, expect, test } from "bun:test";
import { composer } from "../src/assemble";
import { valider, type Prompt } from "../src/rules";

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

describe("composer", () => {
  test("produit un prompt prêt à l'emploi, pas un diagnostic", () => {
    const texte = composer(base);
    expect(texte.startsWith("Tu es concepteur pédagogique")).toBe(true);
    expect(texte).toContain("Contexte :");
    expect(texte).toContain("Objectif :");
    expect(texte).toContain("Tâche :");
    expect(texte).toContain("Format attendu :");
    expect(texte).toContain("Contraintes :");
    expect(texte).not.toContain("Ancrage absent");
    expect(texte).not.toContain("bloc 1");
    expect(texte).not.toContain("Température");
    expect(texte).not.toContain("Preuve");
  });

  test("omet les sections vides sans inventer", () => {
    const texte = composer({
      ...base,
      objectif: "",
      contraintes: { style: "", longueur: "", structure: "", contenu: "" },
      exemples: "",
    });
    expect(texte).not.toContain("Objectif :");
    expect(texte).not.toContain("Contraintes :");
    expect(texte).not.toContain("Exemples :");
  });

  test("ajoute les exemples quand l'interrupteur est actif", () => {
    const texte = composer({
      ...base,
      techniques: ["role", "exemples"],
      exemples: "Module 1 : accueil, 30 min",
    });
    expect(texte).toContain("Exemples :");
    expect(texte).toContain("Module 1 : accueil");
  });

  test("termine par une consigne de réponse quand le raisonnement est demandé", () => {
    const texte = composer({ ...base, techniques: ["role", "raisonnement"] });
    expect(texte).toMatch(/Réponse finale/i);
  });
});

describe("valider", () => {
  test("accepte un prompt complet", () => {
    expect(valider(base).erreurs).toEqual([]);
  });

  test("signale un contexte trop court en langage clair", () => {
    const diag = valider({ ...base, contexte: "court" });
    expect(diag.erreurs.join(" ")).toMatch(/Contexte/);
  });

  test("signale l'absence de format", () => {
    const diag = valider({ ...base, format: "" });
    expect(diag.erreurs.join(" ")).toMatch(/format/i);
  });

  test("signale une température haute hors exploration", () => {
    const diag = valider({ ...base, intention: "rediger", temperature: 0.8 });
    expect(diag.erreurs.join(" ")).toMatch(/température/i);
  });

  test("accepte une température haute pour explorer", () => {
    expect(
      valider({ ...base, intention: "explorer", temperature: 0.8 }).erreurs,
    ).toEqual([]);
  });
});

describe("consigne selon l'intention", () => {
  const occurrences = (texte: string, motif: string) =>
    texte.split(motif).length - 1;

  test("deux intentions produisent deux consignes différentes", () => {
    const rediger = composer({ ...base, intention: "rediger" });
    const comparer = composer({ ...base, intention: "comparer" });
    expect(rediger).toContain("Consigne : Rédige un texte neuf");
    expect(comparer).toContain("Consigne : Compare au moins deux options");
    expect(rediger).not.toBe(comparer);
    expect(rediger).not.toContain("\u2014");
    expect(comparer).not.toContain("\u2014");
  });

  test("le préfixe Consigne n'apparaît qu'une fois", () => {
    const texte = composer({ ...base, intention: "rediger" });
    expect(occurrences(texte, "Consigne :")).toBe(1);
    expect(occurrences(texte, "Consignes :")).toBe(0);
  });

  test("le préfixe Consignes n'apparaît qu'une fois pour plusieurs types", () => {
    const texte = composer({
      ...base,
      intention: undefined,
      intentions: ["comparer", "decider"],
    });
    expect(occurrences(texte, "Consignes :")).toBe(1);
    expect(occurrences(texte, "Consigne :")).toBe(0);
  });

  test("place la consigne entre la tâche et le format", () => {
    const texte = composer({ ...base, intention: "planifier" });
    expect(texte.indexOf("Consigne :")).toBeGreaterThan(
      texte.indexOf("Tâche :"),
    );
    expect(texte.indexOf("Consigne :")).toBeLessThan(
      texte.indexOf("Format attendu :"),
    );
  });

  test("ignore une intention inconnue", () => {
    const texte = composer({ ...base, intention: "inexistante" });
    expect(texte).not.toContain("Consigne :");
  });
});
