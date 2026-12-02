import { describe, expect, test } from "bun:test";
import {
  composerDepuisQqoqcp,
  promptDepuisQqoqcp,
  saisieRemplie,
} from "../src/assemble";
import { CHAMPS_QQOQCP, LIBELLES_QQOQCP, couverture } from "../src/rules";

const champs = {
  qui: "des conseillers bancaires",
  quoi: "le programme d'une journée sur la fraude",
  ou: "en salle, à Bamako",
  quand: "avant la campagne de décembre",
  comment: "un tableau avec Module, Durée et Objectif",
  pourquoi: "les préparer à détecter les faux virements",
};

describe("composition locale depuis QQOQCP", () => {
  test("les six champs produisent six lignes nommées", () => {
    const texte = composerDepuisQqoqcp(champs);
    expect(texte).toContain("Qui : des conseillers bancaires.");
    expect(texte).toContain("Quoi : le programme d'une journée sur la fraude.");
    expect(texte).toContain("Où : en salle, à Bamako.");
    expect(texte).toContain("Quand : avant la campagne de décembre.");
    expect(texte).toContain(
      "Comment : un tableau avec Module, Durée et Objectif.",
    );
    expect(texte).toContain(
      "Pourquoi : les préparer à détecter les faux virements.",
    );
  });

  test("garde l'ordre du cours", () => {
    const texte = composerDepuisQqoqcp(champs);
    const positions = Object.values(champs).map((valeur) =>
      texte.indexOf(valeur),
    );
    expect(positions.every((position) => position >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  test("n'ajoute pas de point en double", () => {
    const texte = composerDepuisQqoqcp({ quoi: "un compte rendu." });
    expect(texte).toBe("Quoi : un compte rendu.");
  });

  test("omet un champ vide sans laisser de ligne", () => {
    const texte = composerDepuisQqoqcp({ qui: "la direction", ou: "   " });
    expect(texte).toBe("Qui : la direction.");
    expect(texte.split("\n\n").length).toBe(1);
  });

  test("rend un texte vide quand tout est vide", () => {
    expect(composerDepuisQqoqcp({})).toBe("");
  });

  test("promptDepuisQqoqcp couvre les six champs", () => {
    const etat = couverture(promptDepuisQqoqcp(champs));
    expect(CHAMPS_QQOQCP.filter((champ) => etat[champ]).length).toBe(6);
  });

  test("promptDepuisQqoqcp ignore les champs vides", () => {
    const prompt = promptDepuisQqoqcp({ qui: "la direction" });
    expect(prompt.qqoqcp).toEqual({ qui: "la direction" });
    expect(couverture(prompt).qui).toBe(true);
    expect(couverture(prompt).quoi).toBe(false);
  });
});

describe("libellés QQOQCP du cours", () => {
  test("les six libellés reprennent les phrases du cours", () => {
    expect(LIBELLES_QQOQCP).toEqual({
      qui: "Qui ? Rôle ou point de vue",
      quoi: "Quoi ? Nature exacte de la demande",
      ou: "Où ? Contexte spatial",
      quand: "Quand ? Contexte temporel",
      comment: "Comment ? Format ou méthode",
      pourquoi: "Pourquoi ? Objectif final",
    });
  });
});

const uneContrainte = {
  style: "ton neutre",
  longueur: "",
  structure: "",
  contenu: "",
};

const toutesContraintes = {
  style: "ton neutre",
  longueur: "maximum 300 mots",
  structure: "liste à puces",
  contenu: "cite des sources",
};

describe("contraintes de la page QQOQCP", () => {
  test("les seules contraintes produisent la section sans bloc vide", () => {
    const texte = composerDepuisQqoqcp({}, toutesContraintes);
    expect(texte.startsWith("Contraintes :")).toBe(true);
    expect(texte).toContain("- Style : ton neutre.");
    expect(texte).toContain("- Longueur : maximum 300 mots.");
    expect(texte).toContain("- Structure : liste à puces.");
    expect(texte).toContain("- Contenu : cite des sources.");
    expect(texte).not.toContain("\n\n\n");
  });

  test("QQOQCP puis contraintes, dans cet ordre", () => {
    const texte = composerDepuisQqoqcp(champs, toutesContraintes);
    expect(texte).toContain("Qui : des conseillers bancaires.");
    expect(texte).toContain("Contraintes :");
    expect(texte.indexOf("Qui :")).toBeLessThan(texte.indexOf("Contraintes :"));
  });

  test("une contrainte vide ne produit pas de ligne", () => {
    const texte = composerDepuisQqoqcp({}, uneContrainte);
    expect(texte).toBe("Contraintes :\n- Style : ton neutre.");
  });

  test("le bouton de composition s'active avec une seule contrainte", () => {
    expect(saisieRemplie({}, uneContrainte)).toBe(true);
    expect(
      saisieRemplie(
        {},
        { style: "", longueur: "", structure: "", contenu: "" },
      ),
    ).toBe(false);
    expect(saisieRemplie({ qui: "la direction" }, undefined)).toBe(true);
  });

  test("promptDepuisQqoqcp remplit les quatre familles", () => {
    const prompt = promptDepuisQqoqcp(champs, toutesContraintes);
    expect(prompt.contraintes).toEqual(toutesContraintes);
  });
});
