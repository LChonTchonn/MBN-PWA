const cacheStatut = document.getElementById("cache-statut");
const reseauStatut = document.getElementById("reseau-statut");
const stockageStatut = document.getElementById("stockage-statut");
const texte = document.getElementById("texte-test");
const enregistrer = document.getElementById("enregistrer");
const supprimer = document.getElementById("supprimer");
let base;

function afficherReseau() {
    reseauStatut.textContent = navigator.onLine
        ? "Le navigateur indique être en ligne (cela ne garantit pas l’accès à Internet)."
        : "Le navigateur indique être hors ligne.";
}

async function preparerHorsLigne() {
    if (!("serviceWorker" in navigator) || !window.isSecureContext) {
        cacheStatut.textContent = "Préparation impossible : un navigateur compatible et une adresse HTTPS sont nécessaires.";
        return;
    }
    try {
        const inscription = await navigator.serviceWorker.register("./sw.js");
        const afficher = () => {
            if (navigator.serviceWorker.controller) {
                cacheStatut.textContent = "Prêt pour le test hors ligne : les fichiers de l’application sont enregistrés.";
            } else if (inscription.installing) {
                cacheStatut.textContent = "Préparation hors ligne en cours…";
            } else {
                cacheStatut.textContent = "Préparation en cours. Si ce message persiste, rechargez la page en ligne.";
            }
        };
        navigator.serviceWorker.addEventListener("controllerchange", afficher);
        if (inscription.installing) {
            inscription.installing.addEventListener("statechange", evenement => {
                if (evenement.target.state === "redundant" && !navigator.serviceWorker.controller) {
                    cacheStatut.textContent = "Préparation hors ligne impossible. Vérifiez l’accès aux fichiers puis rechargez la page en ligne.";
                } else {
                    afficher();
                }
            });
        }
        afficher();
    } catch (erreur) {
        console.error("Préparation hors ligne impossible :", erreur);
        cacheStatut.textContent = "Préparation hors ligne impossible. Vérifiez l’accès au site et les règles du navigateur.";
    }
}

function ouvrirBase() {
    if (!("indexedDB" in window)) {
        stockageStatut.textContent = "Stockage local indisponible dans ce navigateur.";
        return;
    }
    const requete = indexedDB.open("mbn-pwa-prototype", 1);
    requete.onupgradeneeded = () => requete.result.createObjectStore("test");
    requete.onerror = () => {
        console.error("Ouverture du stockage impossible :", requete.error);
        stockageStatut.textContent = "Impossible d’ouvrir le stockage local.";
    };
    requete.onblocked = () => {
        stockageStatut.textContent = "Stockage bloqué : fermez les autres onglets de ce prototype et rechargez.";
    };
    requete.onsuccess = () => {
        base = requete.result;
        base.onversionchange = () => {
            base.close();
            texte.disabled = enregistrer.disabled = supprimer.disabled = true;
            stockageStatut.textContent = "Le stockage a changé dans un autre onglet. Rechargez la page.";
        };
        const lecture = base.transaction("test", "readonly").objectStore("test").get("texte");
        lecture.onsuccess = () => {
            texte.value = lecture.result ?? "";
            texte.disabled = enregistrer.disabled = supprimer.disabled = false;
            stockageStatut.textContent = lecture.result === undefined
                ? "Stockage local prêt. Aucun texte enregistré."
                : "Texte enregistré sur ce téléphone chargé.";
        };
        lecture.onerror = () => {
            console.error("Lecture impossible :", lecture.error);
            stockageStatut.textContent = "Impossible de lire le texte enregistré.";
        };
    };
}

function modifierStockage(effacer) {
    try {
        const transaction = base.transaction("test", "readwrite");
        const magasin = transaction.objectStore("test");
        if (effacer) magasin.delete("texte");
        else magasin.put(texte.value, "texte");
        texte.disabled = enregistrer.disabled = supprimer.disabled = true;
        transaction.oncomplete = () => {
            if (effacer) texte.value = "";
            texte.disabled = enregistrer.disabled = supprimer.disabled = false;
            stockageStatut.textContent = effacer ? "Texte de test effacé." : "Texte enregistré sur ce téléphone.";
        };
        transaction.onabort = () => {
            console.error("Écriture impossible :", transaction.error);
            texte.disabled = enregistrer.disabled = supprimer.disabled = false;
            stockageStatut.textContent = "Échec de l’opération locale. Le texte existant n’a pas été modifié.";
        };
    } catch (erreur) {
        console.error("Écriture impossible :", erreur);
        stockageStatut.textContent = "Échec de l’opération locale. Le texte existant n’a pas été modifié.";
    }
}

enregistrer.addEventListener("click", () => modifierStockage(false));
supprimer.addEventListener("click", () => modifierStockage(true));
window.addEventListener("online", afficherReseau);
window.addEventListener("offline", afficherReseau);
afficherReseau();
ouvrirBase();
preparerHorsLigne();
