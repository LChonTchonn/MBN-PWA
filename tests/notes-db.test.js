(async () => {
    const resultat = document.getElementById("resultat");
    const nomBase = `mbn-notes-tests-${Date.now()}-${Math.random()}`;
    const ouvrir = indexedDB.open.bind(indexedDB);
    const verifier = (condition, message) => {
        if (!condition) throw new Error(message);
    };
    const creerAncienneBase = () => new Promise((resolve, reject) => {
        const requete = ouvrir(nomBase, 1);
        requete.onupgradeneeded = () => requete.result.createObjectStore("test");
        requete.onerror = () => reject(requete.error);
        requete.onsuccess = () => {
            const base = requete.result;
            const transaction = base.transaction("test", "readwrite");
            transaction.objectStore("test").put("ancien texte", "texte");
            transaction.oncomplete = () => { base.close(); resolve(); };
            transaction.onabort = () => { base.close(); reject(transaction.error); };
        };
    });
    const lireAncienTexte = () => new Promise((resolve, reject) => {
        const requete = NotesDB.base.transaction("test").objectStore("test").get("texte");
        requete.onsuccess = () => resolve(requete.result);
        requete.onerror = () => reject(requete.error);
    });
    const creerVersion2 = () => new Promise((resolve, reject) => {
        const requete = ouvrir(nomBase, 2);
        requete.onupgradeneeded = () => {
            const magasin = requete.result.createObjectStore("notes", {keyPath: "id", autoIncrement: true});
            magasin.add({titre: "Note existante", categorie: "", contenu: "Conservé", creeLe: 1, modifieLe: 1, revision: 1,
                photos: [{type: "lien", nom: "Photo", url: "https://example.test/ancien.jpg"}]});
        };
        requete.onerror = () => reject(requete.error);
        requete.onsuccess = () => { requete.result.close(); resolve(); };
    });
    const supprimerBase = () => new Promise((resolve, reject) => {
        const requete = indexedDB.deleteDatabase(nomBase);
        requete.onsuccess = () => resolve();
        requete.onerror = () => reject(requete.error);
        requete.onblocked = () => reject(new Error("La base de test est encore ouverte."));
    });

    try {
        await creerAncienneBase();
        await creerVersion2();
        indexedDB.open = (nom, version) => ouvrir(nomBase, version);
        await NotesDB.ouvrir(
            () => { throw new Error("Migration bloquée."); },
            () => { throw new Error("Base fermée de manière inattendue."); }
        );
        verifier(await lireAncienTexte() === "ancien texte", "La migration a perdu le texte du prototype.");
        const anciennesNotes = await NotesDB.lister();
        verifier(anciennesNotes.length === 1 && anciennesNotes[0].contenu === "Conservé" &&
            anciennesNotes[0].photos[0].url === "https://example.test/ancien.jpg", "La migration a perdu une note ou sa photo.");
        verifier((await NotesDB.lister("taches")).length === 0, "La liste initiale des tâches devrait être vide.");
        const photos = [{type: "lien", nom: "Photo cloud", url: "https://example.test/photo.jpg"}];
        const premiere = await NotesDB.enregistrer({titre: "Première", categorie: "Travail", contenu: "Texte", photos}, null);
        const seconde = await NotesDB.enregistrer({titre: "Seconde", categorie: "", contenu: ""}, null);
        verifier(premiere.id !== seconde.id && (await NotesDB.lister()).length === 3, "La création des notes a échoué.");
        const modifiee = await NotesDB.enregistrer({titre: "Modifiée", categorie: "Projet", contenu: "Suite"}, premiere);
        verifier(modifiee.creeLe === premiere.creeLe && modifiee.revision === 2, "La modification a changé la date de création ou la révision.");
        verifier(modifiee.photos[0].url === photos[0].url, "La modification a perdu l’association de photo existante.");
        const relue = (await NotesDB.lister()).find(note => note.id === premiere.id);
        verifier(relue.photos[0].url === photos[0].url, "L’association de photo n’a pas été conservée.");
        let conflit = false;
        try {
            await NotesDB.enregistrer({titre: "Périmée", categorie: "", contenu: ""}, premiere);
        } catch (erreur) {
            conflit = /autre onglet/.test(erreur.message);
        }
        verifier(conflit, "Une modification périmée ne doit pas écraser la note.");
        await NotesDB.supprimer(modifiee);
        verifier((await NotesDB.lister()).length === 2, "La suppression de la note a échoué.");
        conflit = false;
        try {
            await NotesDB.enregistrer({titre: "Ressuscitée", categorie: "", contenu: ""}, modifiee);
        } catch (erreur) {
            conflit = /autre onglet/.test(erreur.message);
        }
        verifier(conflit, "Une note supprimée ne doit pas être recréée par une ancienne édition.");
        const tache = await NotesDB.enregistrer({titre: "Tâche", categorie: "Projet", debut: "2026-12-30T10:00",
            fin: "2027-01-02T11:00", statut: "a_faire", priorite: "haute", progression: 25, description: "À faire"}, null, "taches");
        const tacheModifiee = await NotesDB.enregistrer({...tache, statut: "terminee", progression: 100}, tache, "taches");
        verifier((await NotesDB.lister("taches"))[0].statut === "terminee" && tacheModifiee.revision === 2,
            "La tâche ou sa modification n’a pas été conservée.");
        conflit = false;
        try {
            await NotesDB.enregistrer({...tache, titre: "Périmée"}, tache, "taches");
        } catch (erreur) {
            conflit = /tâche.*autre onglet/.test(erreur.message);
        }
        verifier(conflit, "Une tâche périmée ne doit pas écraser une modification.");
        await NotesDB.supprimer(tacheModifiee, "taches");
        verifier((await NotesDB.lister("taches")).length === 0 && (await NotesDB.lister()).length === 2,
            "La suppression de la tâche a échoué ou a touché les notes.");
        NotesDB.base.close();
        NotesDB.base = null;
        await supprimerBase();
        resultat.textContent = "Tests réussis : migration, notes, tâches et conflits.";
        document.documentElement.dataset.tests = "ok";
    } catch (erreur) {
        console.error(erreur);
        if (NotesDB.base) NotesDB.base.close();
        try {
            await supprimerBase();
            resultat.textContent = `Échec : ${erreur.message}`;
        } catch (nettoyage) {
            console.error(nettoyage);
            resultat.textContent = `Échec : ${erreur.message} ; nettoyage : ${nettoyage.message}`;
        }
        document.documentElement.dataset.tests = "echec";
    } finally {
        indexedDB.open = ouvrir;
    }
})();
