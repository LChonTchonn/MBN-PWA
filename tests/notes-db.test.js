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
    const supprimerBase = () => new Promise((resolve, reject) => {
        const requete = indexedDB.deleteDatabase(nomBase);
        requete.onsuccess = () => resolve();
        requete.onerror = () => reject(requete.error);
        requete.onblocked = () => reject(new Error("La base de test est encore ouverte."));
    });

    try {
        await creerAncienneBase();
        indexedDB.open = (nom, version) => ouvrir(nomBase, version);
        await NotesDB.ouvrir(
            () => { throw new Error("Migration bloquée."); },
            () => { throw new Error("Base fermée de manière inattendue."); }
        );
        verifier(await lireAncienTexte() === "ancien texte", "La migration a perdu le texte du prototype.");
        verifier((await NotesDB.lister()).length === 0, "La liste initiale devrait être vide.");
        const photos = [{type: "lien", nom: "Photo cloud", url: "https://example.test/photo.jpg"}];
        const premiere = await NotesDB.enregistrer({titre: "Première", categorie: "Travail", contenu: "Texte", photos}, null);
        const seconde = await NotesDB.enregistrer({titre: "Seconde", categorie: "", contenu: ""}, null);
        verifier(premiere.id !== seconde.id && (await NotesDB.lister()).length === 2, "La création des notes a échoué.");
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
        verifier((await NotesDB.lister()).length === 1, "La suppression de la note a échoué.");
        conflit = false;
        try {
            await NotesDB.enregistrer({titre: "Ressuscitée", categorie: "", contenu: ""}, modifiee);
        } catch (erreur) {
            conflit = /autre onglet/.test(erreur.message);
        }
        verifier(conflit, "Une note supprimée ne doit pas être recréée par une ancienne édition.");
        NotesDB.base.close();
        NotesDB.base = null;
        await supprimerBase();
        resultat.textContent = "Tests réussis : migration, création, modification, suppression et conflits.";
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
