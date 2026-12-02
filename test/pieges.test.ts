import { describe, expect, test } from "bun:test";
import {
  jugementsSubjectifs,
  referencesCulturelles,
  siglesNonDefinis,
  unitesVagues,
  valider,
  type Prompt,
} from "../src/rules";

// Prompt de référence : conforme et sans aucun des quatre pièges du cours.
// Chaque cas de piège ne change qu'un seul champ, pour que l'erreur soit imputable.
const reference: Prompt = {
  role: "chef de projet digital dans une petite entreprise de services",
  contexte:
    "l'équipe prépare la refonte du site vitrine pour la rentrée de septembre",
  objectif: "obtenir un plan de refonte validé par la direction avant fin juin",
  tache: "propose un plan de refonte en trois phases avec les livrables",
  format: "tableau avec les colonnes Phase, Livrable, Durée",
  exigences: "chaque phase tient dans un paragraphe de dix lignes",
  contraintes: {
    style: "français courant, phrases courtes",
    longueur: "deux pages",
    structure: "une section par phase",
    contenu: "chiffrage en euros et délais en semaines",
  },
  exemples: "",
  techniques: [],
  // Le type de demande est obligatoire depuis le lot 4 : la fixture le porte.
  intention: "rediger",
  qqoqcp: {
    qui: "la direction générale, en comité de pilotage",
    quand: "avant la réunion de rentrée de septembre",
    ou: "réunion de direction, en visioconférence",
    comment: "tableau puis liste des risques",
  },
};

// Même prompt, les quatre pièges remplacés par le remède attendu du cours.
const corrige: Prompt = {
  ...reference,
  contexte:
    "notre entreprise prépare la refonte de sa gestion de la relation client (CRM)",
  objectif:
    "obtenir un plan de refonte de 6 mois avec 10 collaborateurs validé par la direction",
  tache:
    "propose un plan de refonte en trois phases, avec le vocabulaire élisabéthain du XVIe siècle",
  format:
    "tableau conforme aux guidelines Material Design v3, colonnes Phase, Livrable, Durée",
};

// Les détecteurs renvoient une liste de constats, parfois des objets.
// On ramène tout à un texte comparable : sans accents, en minuscules.
function constats(resultat: unknown): string[] {
  const brut = Array.isArray(resultat) ? resultat : [resultat];
  return brut
    .map((element) =>
      typeof element === "string" ? element : JSON.stringify(element),
    )
    .map((texte) => texte.normalize("NFD").replace(/[\u0300-\u036f]/g, ""))
    .map((texte) => texte.toLowerCase());
}

function texteDes(resultat: unknown): string {
  return constats(resultat).join(" | ");
}

const avec = (champ: keyof Prompt, valeur: string): Prompt => ({
  ...reference,
  [champ]: valeur,
});

describe("siglesNonDefinis", () => {
  test("repère les sigles employés sans définition", () => {
    const texte = texteDes(
      siglesNonDefinis(
        avec("contexte", "refonte du CRM puis du SEO pour la rentrée"),
      ),
    );
    expect(texte).toContain("crm");
    expect(texte).toContain("seo");
  });

  test("laisse passer un sigle défini entre parenthèses", () => {
    const texte = texteDes(
      siglesNonDefinis(
        avec(
          "contexte",
          "refonte de la gestion de la relation client (CRM) pour la rentrée",
        ),
      ),
    );
    expect(texte).not.toContain("crm");
  });
});

describe("referencesCulturelles", () => {
  const aEviter = [
    "écris comme Shakespeare",
    "une identité visuelle façon Monet",
    "un générique style Star Wars",
    "une présentation à la Steve Jobs",
  ];

  const attendus = ["shakespeare", "monet", "star wars", "steve jobs"];

  aEviter.forEach((phrase, index) => {
    test(`repère « ${phrase} »`, () => {
      const texte = texteDes(referencesCulturelles(avec("tache", phrase)));
      expect(texte).toContain(attendus[index]);
    });
  });

  test("laisse passer une référence datée et descriptive", () => {
    const resultat = referencesCulturelles(
      avec("tache", "utilise le vocabulaire élisabéthain du XVIe siècle"),
    );
    expect(constats(resultat).length).toBe(0);
  });
});

describe("unitesVagues", () => {
  const aEviter = [
    "livre un grand projet",
    "convaincre beaucoup de clients",
    "organiser plusieurs réunions",
    "livre rapidement la version finale",
    "un lancement récemment décidé",
  ];

  const attendus = [
    "grand",
    "beaucoup",
    "plusieurs",
    "rapidement",
    "recemment",
  ];

  aEviter.forEach((phrase, index) => {
    test(`repère « ${phrase} »`, () => {
      const texte = texteDes(unitesVagues(avec("tache", phrase)));
      expect(texte).toContain(attendus[index]);
    });
  });

  test("laisse passer une quantité chiffrée", () => {
    const resultat = unitesVagues(
      avec("tache", "un projet de 6 mois avec 10 collaborateurs"),
    );
    expect(constats(resultat).length).toBe(0);
  });
});

describe("jugementsSubjectifs", () => {
  test("repère « un bon design »", () => {
    const texte = texteDes(
      jugementsSubjectifs(avec("format", "un bon design, lisible")),
    );
    expect(texte).toContain("bon");
  });

  test("repère « de qualité »", () => {
    const texte = texteDes(
      jugementsSubjectifs(avec("format", "un rendu de qualité")),
    );
    expect(texte).toContain("qualite");
  });

  test("laisse passer un critère opposable", () => {
    const resultat = jugementsSubjectifs(
      avec("format", "un design conforme aux guidelines Material Design v3"),
    );
    expect(constats(resultat).length).toBe(0);
  });
});

describe("valider", () => {
  test("accepte le prompt de référence sans aucune erreur", () => {
    expect(valider(reference).erreurs).toEqual([]);
  });

  test("accepte le prompt corrigé sans aucune erreur", () => {
    expect(valider(corrige).erreurs).toEqual([]);
  });

  const pieges: Array<[string, Prompt]> = [
    [
      "abréviations non définies",
      avec("contexte", "refonte du CRM puis du SEO pour la rentrée"),
    ],
    [
      "références culturelles subjectives",
      avec(
        "tache",
        "écris la page d'accueil comme Shakespeare, en trois paragraphes",
      ),
    ],
    [
      "unités de mesure vagues",
      avec("tache", "livre un grand projet avec beaucoup de clients"),
    ],
    [
      "jugements subjectifs",
      avec("format", "un bon design de qualité, lisible sur mobile"),
    ],
  ];

  pieges.forEach(([nom, prompt]) => {
    test(`remonte une erreur pour : ${nom}`, () => {
      expect(valider(prompt).erreurs.length).toBeGreaterThan(0);
    });
  });
});
