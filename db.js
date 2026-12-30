window.NotesDB = {
    base: null,

    ouvrir(surBlocage, surFermeture) {
        return new Promise((resolve, reject) => {
            if (!("indexedDB" in window)) {
                reject(new Error("Le stockage local n’est pas disponible dans ce navigateur."));
                return;
            }
            const requete = indexedDB.open("mbn-pwa-prototype", 3);
            requete.onupgradeneeded = () => {
                const base = requete.result;
                if (!base.objectStoreNames.contains("test")) base.createObjectStore("test");
                if (!base.objectStoreNames.contains("notes")) base.createObjectStore("notes", {keyPath: "id", autoIncrement: true});
                if (!base.objectStoreNames.contains("taches")) base.createObjectStore("taches", {keyPath: "id", autoIncrement: true});
            };
            requete.onblocked = surBlocage;
            requete.onerror = () => reject(requete.error);
            requete.onsuccess = () => {
                this.base = requete.result;
                this.base.onversionchange = () => {
                    this.base.close();
                    this.base = null;
                    surFermeture();
                };
                resolve();
            };
        });
    },

    transaction(mode, action, nomMagasin = "notes") {
        return new Promise((resolve, reject) => {
            if (!this.base) {
                reject(new Error("Le stockage local est fermé. Rechargez l’application."));
                return;
            }
            let resultat;
            let erreurMetier;
            try {
                const transaction = this.base.transaction(nomMagasin, mode);
                const magasin = transaction.objectStore(nomMagasin);
                action(magasin, valeur => { resultat = valeur; }, erreur => {
                    erreurMetier = erreur;
                    transaction.abort();
                });
                transaction.oncomplete = () => resolve(resultat);
                transaction.onabort = () => reject(erreurMetier || transaction.error || new Error("Transaction interrompue."));
            } catch (erreur) {
                reject(erreur);
            }
        });
    },

    lister(nomMagasin = "notes") {
        return this.transaction("readonly", (magasin, terminer) => {
            const requete = magasin.getAll();
            requete.onsuccess = () => terminer(requete.result);
        }, nomMagasin);
    },

    enregistrer(donnees, originale, nomMagasin = "notes") {
        return this.transaction("readwrite", (magasin, terminer, refuser) => {
            const maintenant = Date.now();
            if (!originale) {
                const note = {...donnees, creeLe: maintenant, modifieLe: maintenant, revision: 1};
                const requete = magasin.add(note);
                requete.onsuccess = () => terminer({...note, id: requete.result});
                return;
            }
            const lecture = magasin.get(originale.id);
            lecture.onsuccess = () => {
                const actuelle = lecture.result;
                if (!actuelle || actuelle.revision !== originale.revision) {
                    const objet = nomMagasin === "taches" ? "tâche" : "note";
                    refuser(new Error(`Cette ${objet} a été modifiée ou supprimée dans un autre onglet. Votre saisie est conservée ; copiez-la avant de revenir à la liste.`));
                    return;
                }
                const note = {...actuelle, ...donnees, modifieLe: maintenant, revision: actuelle.revision + 1};
                const ecriture = magasin.put(note);
                ecriture.onsuccess = () => terminer(note);
            };
        }, nomMagasin);
    },

    supprimer(originale, nomMagasin = "notes") {
        return this.transaction("readwrite", (magasin, terminer, refuser) => {
            const lecture = magasin.get(originale.id);
            lecture.onsuccess = () => {
                const actuelle = lecture.result;
                if (!actuelle || actuelle.revision !== originale.revision) {
                    const objet = nomMagasin === "taches" ? "tâche" : "note";
                    refuser(new Error(`Cette ${objet} a été modifiée ou supprimée dans un autre onglet. Revenez à la liste pour l’actualiser.`));
                    return;
                }
                const suppression = magasin.delete(originale.id);
                suppression.onsuccess = () => terminer();
            };
        }, nomMagasin);
    }
};
