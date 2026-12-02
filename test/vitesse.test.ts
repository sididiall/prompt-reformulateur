import { describe, expect, test } from "bun:test";
import { composer } from "../src/assemble";
import {
  MAX_OUTPUT_TOKENS,
  construireSystem,
  empreinteCache,
  preRemplir,
} from "../src/prompt";

const DEMANDE =
  "je dois former des conseillers bancaires à la fraude, fais-moi le programme d'une journée";

describe("vitesse", () => {
  test("le prompt système reste sous 1 200 caractères", () => {
    expect(construireSystem().length).toBeLessThan(1200);
  });

  test("la sortie est plafonnée à 400 jetons", () => {
    expect(MAX_OUTPUT_TOKENS).toBe(400);
  });

  test("la proposition locale arrive vite et couvre l'essentiel", () => {
    const debut = performance.now();
    const pre = preRemplir(DEMANDE);
    const texte = composer({
      intentions: ["rediger"],
      temperature: 0.1,
      role: pre.role,
      contexte: pre.contexte,
      objectif: pre.objectif,
      tache: pre.tache,
      format: pre.format,
      exigences: pre.exigences,
      contraintes: pre.contraintes,
      exemples: "",
      techniques: ["role"],
      qqoqcp: pre.qqoqcp,
    });
    expect(performance.now() - debut).toBeLessThan(100);
    expect(texte).toContain("Contexte :");
    expect(texte).toContain("Tâche :");
    expect(texte).toContain("Format attendu :");
  });

  test("le cache distingue deux demandes et retrouve la même", () => {
    const cle1 = empreinteCache(DEMANDE, "rediger|role|0.1");
    const cle2 = empreinteCache(DEMANDE, "rediger|role|0.1");
    const cle3 = empreinteCache("autre demande", "rediger|role|0.1");
    expect(cle1).toBe(cle2);
    expect(cle1).not.toBe(cle3);
  });
});
