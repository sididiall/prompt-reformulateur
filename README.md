# prompt-reformulateur

Extension OpenChamber qui reformule une demande brute en prompt structuré :
rôle, tâche, contexte, contraintes, format de sortie. Les contrôles du plugin
`workflow-guard` sont appliqués au prompt produit.

## Ce que fait le projet

- Panneau intégré à OpenChamber pour saisir une demande et lire le prompt produit.
- Appel au modèle choisi dans OpenChamber, sans clé en dur.
- Contrôles de qualité sur la sortie : longueur des champs, présence du format
  attendu, pas de consigne absolue non justifiée.
- Tests unitaires sur la composition du prompt et sur la vitesse de rendu.

## Installation

```bash
npm install
```

## Développement

```bash
npm run build   # reconstruit panel/main.js
npm test        # bun test
npm run check   # vérifie la conformité de l'extension
```

## Configuration

L'extension déclare son panneau et ses capacités (`prompt`, `model`) dans
`package.json`, section `openchamber`. Elle requiert OpenChamber 2.8.0 ou plus.

## Structure

| Chemin   | Rôle                                |
| -------- | ----------------------------------- |
| `src/`   | construction du prompt et contrôles |
| `panel/` | interface et bundle compilé         |
| `test/`  | tests unitaires                     |
| `docs/`  | notes de conception                 |
