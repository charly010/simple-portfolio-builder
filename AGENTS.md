# Consignes pour les agents

## Projet
Application React/Vite en français qui simule un portefeuille d’actions et affiche des estimations de dividendes. Ce n’est ni un outil comptable ni un conseil financier.

## Données
- `src/data/stocks.json` contient le catalogue des actions et les données utilisées dans les calculs.
- Le modifier avec précaution : ne pas réécrire ou supprimer des entrées sans raison.
- Conserver la structure des objets et les symboles des actions, car l’application s’appuie dessus.
- Pour ajouter ou corriger des données, vérifier les valeurs et conserver les sources disponibles dans le fichier.
- Respecter la distinction entre dividendes normaux et spéciaux, ainsi qu’entre année de versement et exercice fiscal.

## Déploiement
- Le site est une application statique déployée sur GitHub Pages.
- Conserver la compatibilité avec le chemin de base relatif configuré dans `vite.config.js`.
- Vérifier les changements avec `npm run build`.
