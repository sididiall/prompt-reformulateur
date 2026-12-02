import { describe, expect, test } from "bun:test";
import {
  composerDepuisQqoqcp,
  promptDepuisQqoqcp,
  saisieRemplie,
} from "../src/assemble";
import {
  FORMATS_SORTIE,
  TONS,
  cadrageAbsent,
  contraintesNegatives,
  exemplesHeterogenes,
  exigencesAbsentes,
  mouleFormat,
  paresse,
  personnesVisees,
  qqoqcpInsuffisant,
  roleGenerique,
  tonUnLevier,
  valider,
  verbeTache,
  type Prompt,
} from "../src/rules";

// Fixture conforme aux onze contrôles : chaque cas n'en change qu'un champ.
const base: Prompt = {
  role: "concepteur pédagogique",
  contexte:
    "l'équipe formation prépare une session pour la rentrée de septembre",
  objectif: "disposer d'un programme validé",
  tache: "rédige le programme détaillé avec les modules et les objectifs",
  format: "un tableau avec colonnes nommées",
  exigences: "chaque module porte sa durée et son objectif",
  contraintes: {
    style: "vocabulaire simple, ton neutre",
    longueur: "exactement 100 mots",
    structure: "liste à puces",
    contenu: "cite des sources pour chaque affirmation",
  },
  exemples: "",
  techniques: [],
  intention: "rediger",
  qqoqcp: {
    qui: "le service formation",
    ou: "en salle, à Bamako",
    quand: "avant la rentrée de septembre",
  },
};

const vides = { style: "", longueur: "", structure: "", contenu: "" };

describe("IP-01 verbe d'action", () => {
  test("déclenche sans verbe d'action en tête de tâche", () => {
    const texte = verbeTache({
      ...base,
      tache: "le programme détaillé avec les modules",
    }).join(" ");
    expect(texte).toMatch(/verbe d'action/);
  });

  test("passe quand la tâche commence par un verbe", () => {
    expect(verbeTache(base)).toEqual([]);
  });
});

describe("IP-02 formules de paresse", () => {
  test("déclenche sur peux-tu", () => {
    const texte = paresse({ ...base, contexte: "peux-tu cadrer la session" });
    expect(texte.join(" ")).toMatch(/paresse/);
  });

  test("passe sur une demande directe", () => {
    expect(paresse(base)).toEqual([]);
  });
});

describe("IP-04 rôle justifié", () => {
  test("déclenche sur un rôle générique", () => {
    const texte = roleGenerique({ ...base, role: "expert" }).join(" ");
    expect(texte).toMatch(/métier précis/);
  });

  test("passe sur un rôle métier", () => {
    expect(roleGenerique(base)).toEqual([]);
  });
});

describe("IP-05 contraintes positives", () => {
  test("déclenche quand toutes les contraintes sont négatives", () => {
    const texte = contraintesNegatives({
      ...base,
      contraintes: {
        style: "ne pas utiliser de jargon",
        longueur: "sans dépasser",
        structure: "aucune liste",
        contenu: "jamais de chiffres",
      },
    }).join(" ");
    expect(texte).toMatch(/négatives/);
  });

  test("passe dès qu'une contrainte est positive", () => {
    expect(contraintesNegatives(base)).toEqual([]);
  });
});

describe("IP-06 moule de format", () => {
  test("déclenche sur un format sans moule", () => {
    const texte = mouleFormat({
      ...base,
      format: "un texte soigné et lisible",
    }).join(" ");
    expect(texte).toMatch(/moule/);
  });

  test("passe sur un support nommé", () => {
    expect(mouleFormat(base)).toEqual([]);
  });
});

describe("IP-07 QQOQCP durci", () => {
  test("déclenche quand Qui manque même à cinq champs", () => {
    const texte = qqoqcpInsuffisant({
      ...base,
      qqoqcp: { ou: "en salle", quand: "avant septembre" },
    }).join(" ");
    expect(texte).toMatch(/Qui/);
  });

  test("passe avec six champs couverts", () => {
    expect(qqoqcpInsuffisant(base)).toEqual([]);
  });
});

describe("IP-11 exigences présentes", () => {
  test("déclenche sur un champ exigences vide", () => {
    const texte = exigencesAbsentes({ ...base, exigences: "" }).join(" ");
    expect(texte).toMatch(/Exigences est vide/);
  });

  test("passe sur des exigences renseignées", () => {
    expect(exigencesAbsentes(base)).toEqual([]);
  });
});

describe("IP-16 ton en trois leviers", () => {
  test("déclenche sur un seul levier", () => {
    const texte = tonUnLevier({
      ...base,
      contraintes: { ...base.contraintes, style: "ton neutre" },
    }).join(" ");
    expect(texte).toMatch(/levier/);
  });

  test("passe avec deux leviers", () => {
    expect(tonUnLevier(base)).toEqual([]);
  });
});

describe("IP-13 exemples homogènes", () => {
  test("déclenche sur deux séparateurs différents", () => {
    const texte = exemplesHeterogenes({
      ...base,
      exemples: "Accueil : présentation\nEvaluation -> quiz",
    }).join(" ");
    expect(texte).toMatch(/homogène/);
  });

  test("passe avec un séparateur commun et des étiquettes variées", () => {
    expect(
      exemplesHeterogenes({
        ...base,
        exemples: "Accueil : présentation\nEvaluation : quiz",
      }),
    ).toEqual([]);
  });
});

describe("IP-14 rôle et contexte absents", () => {
  test("déclenche quand les deux sont vides", () => {
    const texte = cadrageAbsent({ ...base, role: "", contexte: "" }).join(" ");
    expect(texte).toMatch(/Ni rôle ni contexte/);
  });

  test("passe dès que le contexte est renseigné", () => {
    expect(cadrageAbsent({ ...base, role: "" })).toEqual([]);
  });
});

describe("IP-20 et IP-21 personnes visées", () => {
  test("déclenche sur un contexte qui nomme des clients", () => {
    const texte = personnesVisees({
      ...base,
      contexte: "les clients de la banque attendent un conseil clair",
    }).join(" ");
    expect(texte).toMatch(/vise des personnes/);
  });

  test("passe sur un prompt sans personne visée", () => {
    expect(personnesVisees(base)).toEqual([]);
  });

  test("déclenche quand seule la tâche nomme des clients", () => {
    const texte = personnesVisees({
      ...base,
      tache: "rédige un message pour les clients de la banque",
    }).join(" ");
    expect(texte).toMatch(/vise des personnes/);
  });

  test("passe quand le mot personne ne vise aucune cible", () => {
    expect(
      personnesVisees({ ...base, tache: "ce texte ne vise personne" }),
    ).toEqual([]);
  });
});

describe("tons et formats du cours", () => {
  const ton = TONS[0];
  const format = FORMATS_SORTIE[2];

  test("le ton choisi apparaît dans la section Contraintes", () => {
    const texte = composerDepuisQqoqcp({}, { ...vides, style: ton.valeur });
    expect(texte).toContain("Contraintes :");
    expect(texte).toContain(`- Style : ${ton.valeur}.`);
  });

  test("le format choisi apparaît en Format attendu", () => {
    const texte = composerDepuisQqoqcp({}, vides, format.valeur);
    expect(texte).toContain(`Format attendu : ${format.valeur}.`);
  });

  test("un choix vide ne produit aucune ligne", () => {
    const texte = composerDepuisQqoqcp({ qui: "la direction" }, vides, "");
    expect(texte).not.toContain("Format attendu :");
    expect(texte).not.toContain("Contraintes :");
    expect(saisieRemplie({}, vides, "")).toBe(false);
  });

  test("chaque préréglage de format nomme un moule", () => {
    for (const preset of FORMATS_SORTIE) {
      expect(mouleFormat({ ...base, format: preset.valeur })).toEqual([]);
    }
  });

  test("le prompt composé transporte ton et format", () => {
    const prompt = promptDepuisQqoqcp(
      { qui: "la direction" },
      { ...vides, style: ton.valeur },
      format.valeur,
    );
    expect(prompt.contraintes.style).toBe(ton.valeur);
    expect(prompt.format).toBe(format.valeur);
    expect(TONS).toHaveLength(6);
    expect(FORMATS_SORTIE).toHaveLength(9);
  });
});

describe("valider, répartition erreurs et avertissements", () => {
  test("la fixture conforme ne produit ni erreur ni avertissement", () => {
    const diag = valider(base);
    expect(diag.erreurs).toEqual([]);
    expect(diag.avertissements).toEqual([]);
  });

  test("un avertissement ne devient pas une erreur", () => {
    const diag = valider({ ...base, role: "expert" });
    expect(diag.erreurs.join(" ")).toMatch(/métier précis/);
    expect(diag.avertissements).toEqual([]);
  });

  test("une contrainte négative seule reste un avertissement", () => {
    const diag = valider({
      ...base,
      contraintes: {
        style: "ne pas utiliser de jargon",
        longueur: "",
        structure: "",
        contenu: "",
      },
    });
    expect(diag.avertissements.join(" ")).toMatch(/négatives/);
  });
});
