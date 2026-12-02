# Topologie des agents : décision consignée

| Date | Architecture | Quand | Justification | Obligations |
| ---- | ------------ | ---- | ------------- | ----------- |
| 2026-11-24 | 3. Superviseur | orchestrateur unique qui délègue puis synthétise (régime actuel du workflow) | Un seul specialiste frontend execute le lot 2 sur les memes fichiers, sous supervision de l'orchestrateur qui garde la decision. Deux ecrivains sur src/rules.ts | superviseur sans travail d'exécution lourd ; contributions journalisées par contribution ; reprise possible si le superviseur perd son contexte |
