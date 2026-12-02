# Travel Retail Dashboard (démo)

Dashboard de suivi des stocks et des ventes d'une marque de parfums & cosmétiques (fictive : *Maison Avelline*) dans les duty free de 32 aéroports dans le monde.

## Lancer la démo

```bash
npm install
npm run dev
```

Puis ouvrir http://localhost:5173

## Contenu

- **Vue globale** : KPIs (CA, unités, valeur du stock, ruptures) avec évolution vs période précédente, carte mondiale (ventes ou santé du stock), top aéroports, CA par région, top produits.
- **Alertes stock** : ruptures, stock critique (< 7 jours de ventes) et faible (< 14 jours), réassort suggéré (30 jours de couverture), recherche et export CSV.
- **Détail aéroport** : CA quotidien et stock / ventes par référence (clic sur un aéroport de la carte ou du classement).
- Filtres : période (7 / 30 / 90 jours), région, catégorie.

Toutes les données sont fictives, générées avec une graine fixe dans `src/data.js` (mêmes chiffres à chaque chargement). Pour brancher de vraies données, remplacer `SALES` et `STOCK` dans ce fichier.

Stack : Vite + React, Recharts, d3-geo + world-atlas.

_Code écrit avec l'aide de Claude (IA)._
