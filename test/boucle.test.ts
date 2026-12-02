import { describe, expect, test } from "bun:test";
import {
  comparer,
  compterMots,
  longueurDemandee,
  mesurer,
  verifierFormat,
} from "../src/boucle";

const SANS_CONTRAINTE = { longueur: "", style: "", structure: "", contenu: "" };

describe("boucle iteration", () => {
  test("compte les mots sans compter les espaces", () => {
    expect(compterMots("  trois   mots ici ")).toBe(3);
    expect(compterMots("")).toBe(0);
  });

  test("lit la longueur demandée en mots et en phrases", () => {
    expect(
      longueurDemandee({ ...SANS_CONTRAINTE, longueur: "maximum 300 mots" }),
    ).toBe(300);
    expect(
      longueurDemandee({ ...SANS_CONTRAINTE, longueur: "3 phrases" }),
    ).toBe(60);
    expect(longueurDemandee(SANS_CONTRAINTE)).toBeNull();
  });

  test("reconnaît un JSON conforme et un JSON cassé", () => {
    expect(verifierFormat('{"a":1,"b":2}', "objet JSON").conforme).toBe(true);
    expect(verifierFormat("voici un texte libre", "objet JSON").conforme).toBe(
      false,
    );
  });

  test("reconnaît un tableau à trois lignes", () => {
    const tableau = "| Module | Durée |\n|---|---|\n| Fraude | 2 h |";
    expect(verifierFormat(tableau, "tableau avec colonnes").conforme).toBe(
      true,
    );
    expect(verifierFormat("| une seule ligne |", "tableau").conforme).toBe(
      false,
    );
  });

  test("reconnaît une liste et un CSV", () => {
    expect(verifierFormat("- un\n- deux", "liste à puces").conforme).toBe(true);
    expect(verifierFormat("a;b\n1;2", "CSV").conforme).toBe(true);
    expect(verifierFormat("a;b", "CSV").conforme).toBe(false);
  });

  test("mesure l'écart de longueur", () => {
    const texte = Array(150).fill("mot").join(" ");
    const mesure = mesurer(
      texte,
      "",
      { ...SANS_CONTRAINTE, longueur: "100 mots" },
      6,
    );
    expect(mesure.mots).toBe(150);
    expect(mesure.ecartLongueur).toBe(50);
  });

  test("conclut mieux quand le format devient conforme", () => {
    const avant = mesurer("texte libre", "objet JSON", SANS_CONTRAINTE, 5);
    const apres = mesurer('{"a":1}', "objet JSON", SANS_CONTRAINTE, 5);
    expect(comparer(avant, apres).verdict).toBe("mieux");
  });

  test("conclut moins bien quand le changement casse le format", () => {
    const avant = mesurer('{"a":1}', "objet JSON", SANS_CONTRAINTE, 6);
    const apres = mesurer("texte libre", "objet JSON", SANS_CONTRAINTE, 6);
    expect(comparer(avant, apres).verdict).toBe("moins bien");
  });

  test("conclut pareil quand rien ne bouge", () => {
    const mesure = mesurer('{"a":1}', "objet JSON", SANS_CONTRAINTE, 6);
    expect(comparer(mesure, mesure).verdict).toBe("pareil");
  });
});
