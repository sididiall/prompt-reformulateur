import { describe, expect, test } from "bun:test";
import { reparerJson } from "../src/prompt";

const attendu = { role: "formateur", tache: "rédige le programme" };

describe("reparerJson", () => {
  test("lit un JSON propre", () => {
    expect(reparerJson(JSON.stringify(attendu))).toEqual(attendu);
  });

  test("retire les balises Markdown", () => {
    const texte = `\`\`\`json\n${JSON.stringify(attendu)}\n\`\`\``;
    expect(reparerJson(texte)).toEqual(attendu);
  });

  test("garde du premier { au dernier }", () => {
    const texte = `Voici le résultat :\n${JSON.stringify(attendu)}\nFin.`;
    expect(reparerJson(texte)).toEqual(attendu);
  });

  test("supprime une virgule finale avant l'accolade", () => {
    expect(
      reparerJson('{"role":"formateur","tache":"rédige le programme",}'),
    ).toEqual(attendu);
  });

  test("supprime une virgule finale avant le crochet", () => {
    const objet = reparerJson('{"exemples":["a","b",]}');
    expect(objet).toEqual({ exemples: ["a", "b"] });
  });

  test("supporte balises, texte autour et virgule finale ensemble", () => {
    const texte =
      '```json\nRéponse :\n{"role":"formateur","tache":"rédige le programme",}\n```';
    expect(reparerJson(texte)).toEqual(attendu);
  });

  test("refuse une réponse sans objet JSON", () => {
    expect(() => reparerJson("je ne peux pas répondre")).toThrow(/illisible/i);
  });

  test("refuse un JSON cassé après réparation", () => {
    expect(() => reparerJson('{"role": formateur}')).toThrow(/illisible/i);
  });

  test("refuse un tableau à la racine", () => {
    expect(() => reparerJson('["a","b"]')).toThrow(/illisible/i);
  });

  test("conserve les accents", () => {
    const objet = reparerJson('{"contexte":"réunion à Bamako, dès l\'aube",}');
    expect(objet).toEqual({ contexte: "réunion à Bamako, dès l'aube" });
  });
});
