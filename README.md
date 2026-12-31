# Notes et tâches — application mobile hors ligne

Application web distincte de l'application Android MBN. Aucun compte, composant payant, serveur applicatif ou synchronisation n'est nécessaire. Les notes et les tâches sont stockées dans IndexedDB sur l'appareil et ne sont pas envoyées par l'application. La barre en bas permet de passer entre **Notes** et **Tâches**.

## Utiliser les notes

- **Nouvelle** crée une note. Le titre est obligatoire ; la catégorie et le contenu sont facultatifs. Saisir une catégorie librement ou choisir une catégorie déjà utilisée, puis **Enregistrer**.
- Toucher une note pour l'ouvrir, la modifier ou la supprimer. La suppression demande confirmation. Les changements ne sont sauvegardés qu'après avoir appuyé sur **Enregistrer**, en haut ou au bas de la carte ; un retour avec des modifications demande confirmation.
- La recherche porte sur le titre et le contenu, sans distinction de casse ou d'accents. La liste peut être filtrée par catégorie et triée par date de création ou de modification, de la plus récente à la plus ancienne ou inversement.
- Les données du test initial sont conservées dans le stockage local, mais ne sont pas affichées dans la liste des notes.

## Utiliser les tâches

Dans **Tâches**, créer, ouvrir, modifier ou supprimer une tâche. Toucher la date ou l'heure dans le champ de début ou de fin pour ouvrir le sélecteur correspondant. Le titre est obligatoire ; la catégorie, les dates et la description sont facultatives. Les dates et heures correspondent à l'heure locale saisie ; pour chaque date renseignée, une heure est nécessaire, et la fin ne peut pas précéder le début. À la création, le début est fixé à l'heure locale courante et la fin deux jours après. Modifier le début remet automatiquement la fin deux jours plus tard, à la même heure ; elle peut ensuite être modifiée séparément. Le statut, la priorité et la progression sont modifiables indépendamment. Les modifications doivent être enregistrées et la suppression demande confirmation.

La recherche porte sur le titre et la description ; on peut filtrer par catégorie et trier par date de création ou de modification, dans les deux sens. **Masquer les tâches terminées** est activé à chaque ouverture de l'application : décocher pour les afficher. Ce filtre et les autres filtres s'appliquent à la liste comme au calendrier.

Le calendrier s'ouvre sur le mois en cours. Les pastilles indiquent les jours concernés par les tâches filtrées ; toucher un jour affiche les tâches correspondantes. Une tâche avec début et fin apparaît sur tous les jours compris entre ces dates ; si une seule date est renseignée, elle apparaît ce jour-là. Les tâches sans date restent visibles dans la liste.

Le bandeau en haut de l'application, visible aussi depuis les notes, affiche le **nombre de tâches en retard** et le **nombre de tâches prévues aujourd'hui**. Ces totaux portent sur toutes les tâches, quels que soient les filtres ; une tâche en retard qui commence aujourd'hui est comptée dans les deux.

Toucher un compteur différent de zéro affiche la liste des tâches concernées, en effaçant la recherche et le filtre de catégorie. **Tout afficher** (ou l'onglet **Tâches**) revient à la liste complète. Depuis un formulaire ouvert, il faut d'abord l'enregistrer ou le quitter.

Sur les cartes des tâches non terminées et non annulées, **En retard** apparaît lorsque la date et l'heure de fin sont dépassées ; **Aujourd'hui** apparaît lorsque la date de début est celle du jour local. Les deux peuvent apparaître ensemble. Ces signalements sont calculés localement, même hors connexion. Les signalements et les compteurs sont actualisés à l'ouverture, après chaque enregistrement ou suppression d'une tâche, au retour dans l'application et toutes les 30 secondes tant qu'elle est affichée.

L'application ne programme pas de notification Android quotidienne à 3 h : une application web ne peut pas garantir son exécution à cette heure lorsqu'elle est fermée et hors ligne. Les signalements sont visibles dans l'application, pas dans les notifications du téléphone.

## Photos et captures d'écran

Dans une note, **Choisir des photos** sélectionne des images et captures existantes. **Prendre une photo** ouvre un aperçu dans l'application, avec l'autorisation du navigateur ; toucher **Photographier**, puis **Enregistrer la photo** et choisir son emplacement sur le téléphone. Pour limiter l'utilisation de mémoire, la photo est enregistrée au format JPEG avec un maximum de 1 280 pixels sur son plus grand côté. Pour conserver une résolution supérieure, prendre la photo avec l'application du téléphone, puis la sélectionner avec **Choisir des photos**. La photo est enregistrée à l'emplacement choisi, pas dans la base de l'application. L'application conserve uniquement une référence. Selon l'appareil, le fichier enregistré peut ne pas apparaître immédiatement dans la galerie : vérifier l'emplacement choisi.

Il faut un navigateur compatible avec la sélection et l'enregistrement de fichiers (notamment Chrome Android 132 ou supérieur), et les règles de l'entreprise doivent l'autoriser. L'accès à un fichier peut devoir être autorisé à nouveau en touchant sa miniature. Une photo déplacée ou supprimée peut devenir inaccessible ; la sélectionner à nouveau si nécessaire. L'enregistrement de la note conserve les associations ; **Retirer** supprime uniquement l'association, jamais le fichier. En cas d'annulation après une prise de vue, une photo déjà enregistrée sur le téléphone reste à son emplacement.

On peut aussi ajouter un **lien HTTPS d'une image cloud**. Un lien direct vers une image permet généralement l'affichage en miniature et en plein écran ; certains liens de partage ou services avec authentification ne le permettent pas. Utiliser alors **Ouvrir le lien**. Ces images nécessitent une connexion ; un message s'affiche hors ligne ou si l'image ne peut pas être chargée. La consultation d'un lien contacte le service distant, qui peut recevoir des informations de connexion. Les liens, y compris leurs éventuels jetons d'accès, sont conservés dans le stockage local : ne pas les publier dans le dépôt. La disponibilité hors ligne d'un fichier local et les autorisations dépendent également du navigateur et du fournisseur de fichiers.

## Publier une mise à jour sur GitHub Pages

Vérifier que l'entreprise autorise l'accès à GitHub Pages et l'utilisation de cette page sur le téléphone. Le site et ses fichiers sont publics : ne placer dans ce dossier aucune information professionnelle, donnée personnelle ou secret.

1. Dans le dépôt GitHub personnel déjà utilisé pour le prototype, choisir **Add file → Upload files**.
2. Glisser les fichiers de ce répertoire dans le dépôt, notamment `db.js`, `app.js`, `signalements.js`, `taches.js`, `sw.js`, le manifeste et le dossier `icons`, puis valider avec **Commit changes**. Les fichiers doivent rester à la racine du dépôt.
3. Attendre la fin de la publication dans l'onglet **Actions**, puis accéder à la même adresse HTTPS qu'auparavant sur le téléphone.
4. Laisser l'appareil en ligne pour télécharger la mise à jour. Fermer complètement tous les onglets et l'application installée, puis la rouvrir ; si l'ancien écran reste affiché, renouveler l'opération après quelques instants. Le navigateur peut conserver l'ancienne version tant qu'un ancien onglet reste ouvert.
5. Attendre l'apparition de **Notes et tâches** et le message indiquant que l'application est disponible hors ligne avant de couper le réseau.

Ne pas supprimer les données du site ni désinstaller l'application pour forcer la mise à jour : cela pourrait effacer les données locales.

## Vérifier hors ligne

Créer et enregistrer une note non sensible. Fermer l'application, activer le mode avion et vérifier que le Wi-Fi est désactivé. Rouvrir l'application, retrouver et modifier la note, l'enregistrer, puis fermer et rouvrir encore en mode avion pour vérifier la persistance.

L'accès initial et le téléchargement d'une mise à jour nécessitent une connexion. Le message « En ligne » reflète seulement l'indication du navigateur, sans garantir l'accès à Internet. Les règles de l'entreprise peuvent bloquer le site, les applications web ou leur stockage : l'application ne les contourne pas.

## Limites de stockage

Le navigateur, le système ou la gestion de l'appareil peuvent effacer le stockage et le cache. Il n'y a pas encore de sauvegarde ni de synchronisation : une perte, réinitialisation ou suppression des données du navigateur peut donc supprimer les notes et les tâches. Ne pas utiliser l'application comme unique emplacement d'informations importantes. Un changement de navigateur, de profil ou d'adresse du site ne retrouve pas automatiquement les données locales. Le mode privé est déconseillé.

## Développement

En cas de modification des fichiers, changer la version du nom `CACHE` dans `sw.js` et inclure toute nouvelle ressource dans sa liste avant de republier. Un accès réseau sera nécessaire pour télécharger la nouvelle version.

Les tests du stockage se lancent en ouvrant `tests/notes-db.test.html` depuis un serveur web local. Ils utilisent une base temporaire distincte et vérifient la migration, les opérations sur les notes et les tâches et les conflits de modification.

Les tests des signalements se lancent en ouvrant `tests/signalements.test.html` depuis un serveur web local.
