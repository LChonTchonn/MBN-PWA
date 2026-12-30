# Prototype mobile hors ligne

Prototype distinct de l'application Android MBN. Aucun compte, composant payant, serveur applicatif ou synchronisation n'est nécessaire. Le texte de test reste dans IndexedDB sur le navigateur utilisé ; aucune donnée saisie n'est envoyée par ce prototype.

## Mettre à disposition sur GitHub Pages

Vérifier que l'entreprise autorise l'accès à GitHub Pages et l'utilisation de cette page sur le téléphone. Le site et ses fichiers sont publics : ne mettre dans ce dossier aucune information professionnelle, donnée personnelle ou secret.

1. Sur GitHub, créer un dépôt public vide dédié au prototype.
2. Y déposer les fichiers et le dossier `icons` contenus dans ce répertoire, à la racine du dépôt. Ne pas déposer le dossier parent MBN.
3. Dans les paramètres du dépôt, ouvrir **Pages**, choisir le déploiement depuis une branche, sélectionner la branche contenant les fichiers et le dossier `/ (root)`, puis enregistrer.
4. Attendre la publication et ouvrir l'adresse HTTPS indiquée par GitHub Pages sur le téléphone. Activer « Enforce HTTPS » si l'option est disponible.

L'accès initial nécessite une connexion et le chargement complet de tous les fichiers. L'adresse GitHub Pages peut rester publique même si les données saisies restent locales. Les règles de l'entreprise peuvent bloquer le site, les applications web ou leur stockage : ce prototype ne les contourne pas.

## Tester sur le téléphone

1. Ouvrir la page HTTPS dans le navigateur autorisé et attendre le message « Prêt pour le test hors ligne ».
2. Saisir un texte **non sensible** et appuyer sur **Enregistrer sur ce téléphone**. Attendre la confirmation.
3. Si disponible, utiliser le menu du navigateur pour ajouter la page à l'écran d'accueil. Sinon, créer un favori si cela est autorisé.
4. Fermer l'application et le navigateur, activer le mode avion et vérifier que le Wi-Fi est désactivé.
5. Rouvrir l'application depuis l'icône ou le favori, vérifier le texte, le modifier et enregistrer. Fermer et rouvrir encore en mode avion pour vérifier la persistance.
6. Après l'essai, réactiver le réseau et effacer le texte avec le bouton prévu.

Si une étape échoue, relever le message, le nom du navigateur et l'étape concernée. L'indicateur « en ligne » du navigateur n'est pas une preuve d'accès Internet.

Le navigateur, le système ou la gestion de l'appareil peuvent effacer le stockage et le cache. Une future application devra prévoir une sauvegarde adaptée et autorisée. Un changement de navigateur, de profil ou d'adresse du site ne retrouve pas automatiquement les données locales. La synchronisation éventuelle n'est pas incluse.

## Mise à jour

En cas de modification des fichiers, changer la version du nom `CACHE` dans `sw.js` avant de republier. Un accès réseau sera nécessaire pour télécharger la nouvelle version. Le mode privé est déconseillé : ses données peuvent disparaître à la fermeture.
