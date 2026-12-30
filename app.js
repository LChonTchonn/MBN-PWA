const vueListe = document.getElementById("vue-liste");
const vueEdition = document.getElementById("vue-edition");
const message = document.getElementById("message");
const cacheStatut = document.getElementById("cache-statut");
const reseauStatut = document.getElementById("reseau-statut");
const liste = document.getElementById("liste-notes");
const compteur = document.getElementById("compteur");
const recherche = document.getElementById("recherche");
const filtreCategorie = document.getElementById("filtre-categorie");
const tri = document.getElementById("tri");
const ordre = document.getElementById("ordre");
const ajouter = document.getElementById("ajouter");
const formulaire = document.getElementById("formulaire");
const titreEdition = document.getElementById("titre-edition");
const titre = document.getElementById("titre");
const categorie = document.getElementById("categorie");
const contenu = document.getElementById("contenu");
const categories = document.getElementById("categories");
const datesNote = document.getElementById("dates-note");
const retour = document.getElementById("retour");
const enregistrer = document.getElementById("enregistrer");
const supprimer = document.getElementById("supprimer");

let notes = [];
let originale = null;
let initial = null;
let descendant = true;
let operation = false;
let stockagePret = false;
let numeroChargement = 0;

function afficherMessage(texte, erreur = false) {
    message.textContent = texte;
    message.classList.toggle("erreur", erreur);
    message.hidden = !texte;
}

function signalerErreur(erreur) {
    console.error(erreur);
    afficherMessage(erreur.message || "Une erreur de stockage est survenue.", true);
}

function afficherReseau() {
    reseauStatut.textContent = navigator.onLine ? "En ligne*" : "Hors ligne";
    reseauStatut.title = navigator.onLine
        ? "Le navigateur indique être en ligne, sans garantie d’accès à Internet."
        : "Le navigateur indique être hors ligne.";
}

async function preparerHorsLigne() {
    if (!("serviceWorker" in navigator) || !window.isSecureContext) {
        cacheStatut.textContent = "Mode hors ligne indisponible : une adresse HTTPS et un navigateur compatible sont nécessaires.";
        return;
    }
    try {
        const inscription = await navigator.serviceWorker.register("./sw.js");
        const afficher = () => {
            if (inscription.waiting) {
                cacheStatut.textContent = "Une mise à jour est prête. Fermez tous les onglets et l’application, puis rouvrez-la en ligne.";
            } else if (navigator.serviceWorker.controller) {
                cacheStatut.textContent = "Application disponible hors ligne après chargement complet.";
            } else {
                cacheStatut.textContent = "Préparation hors ligne en cours. Si nécessaire, rechargez la page en ligne.";
            }
        };
        const suivreInstallation = () => {
            const installation = inscription.installing;
            if (!installation) return;
            installation.addEventListener("statechange", () => {
                if (installation.state === "redundant" && !navigator.serviceWorker.controller) {
                    cacheStatut.textContent = "Préparation hors ligne impossible. Vérifiez la connexion et rechargez la page.";
                } else {
                    afficher();
                }
            });
        };
        navigator.serviceWorker.addEventListener("controllerchange", afficher);
        inscription.addEventListener("updatefound", suivreInstallation);
        suivreInstallation();
        afficher();
    } catch (erreur) {
        console.error("Préparation hors ligne impossible :", erreur);
        cacheStatut.textContent = "Préparation hors ligne impossible. Vérifiez l’accès au site et les règles du navigateur.";
    }
}

function normaliser(texte) {
    return String(texte || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr");
}

function formaterDate(timestamp) {
    return new Intl.DateTimeFormat("fr-FR", {
        day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit"
    }).format(new Date(timestamp));
}

function mettreAJourCategories() {
    const selection = filtreCategorie.value;
    const valeurs = [...new Set(notes.map(note => note.categorie).filter(Boolean))]
        .sort((a, b) => a.localeCompare(b, "fr", {sensitivity: "base"}));
    filtreCategorie.replaceChildren(new Option("Toutes", ""));
    if (notes.some(note => !note.categorie)) filtreCategorie.add(new Option("Sans catégorie", "sans"));
    categories.replaceChildren();
    valeurs.forEach(valeur => {
        filtreCategorie.add(new Option(valeur, `cat:${valeur}`));
        categories.appendChild(new Option(valeur, valeur));
    });
    if ([...filtreCategorie.options].some(option => option.value === selection)) filtreCategorie.value = selection;
}

function afficherListe() {
    const terme = normaliser(recherche.value.trim());
    const filtre = filtreCategorie.value;
    const champ = tri.value;
    const resultat = notes.filter(note => {
        const categorieCorrespond = !filtre || (filtre === "sans" ? !note.categorie : note.categorie === filtre.slice(4));
        return categorieCorrespond && (!terme || normaliser(note.titre).includes(terme) || normaliser(note.contenu).includes(terme));
    }).sort((a, b) => {
        const difference = a[champ] - b[champ] || a.id - b.id;
        return descendant ? -difference : difference;
    });
    compteur.textContent = `(${resultat.length}${resultat.length !== notes.length ? ` / ${notes.length}` : ""})`;
    liste.replaceChildren();
    if (!resultat.length) {
        const vide = document.createElement("p");
        vide.className = "vide";
        vide.textContent = notes.length ? "Aucune note ne correspond à la recherche ou au filtre." : "Aucune note pour le moment. Créez votre première note.";
        liste.appendChild(vide);
        return;
    }
    resultat.forEach(note => {
        const carte = document.createElement("button");
        carte.type = "button";
        carte.className = "note";
        const nom = document.createElement("div");
        nom.className = "note-titre";
        nom.textContent = note.titre;
        carte.appendChild(nom);
        if (note.contenu) {
            const apercu = document.createElement("div");
            apercu.className = "note-apercu";
            apercu.textContent = note.contenu;
            carte.appendChild(apercu);
        }
        const bas = document.createElement("div");
        bas.className = "note-bas";
        const etiquette = document.createElement("span");
        etiquette.className = note.categorie ? "categorie" : "";
        etiquette.textContent = note.categorie || "Sans catégorie";
        const date = document.createElement("span");
        date.textContent = `${champ === "creeLe" ? "Créée" : "Modifiée"} le ${formaterDate(note[champ])}`;
        bas.append(etiquette, date);
        carte.appendChild(bas);
        carte.addEventListener("click", () => ouvrirEdition(note));
        liste.appendChild(carte);
    });
}

async function chargerNotes() {
    const numero = ++numeroChargement;
    try {
        const resultat = await NotesDB.lister();
        if (numero !== numeroChargement) return;
        notes = resultat;
        mettreAJourCategories();
        afficherListe();
    } catch (erreur) {
        if (numero === numeroChargement) signalerErreur(erreur);
    }
}

function valeursFormulaire() {
    return {titre: titre.value, categorie: categorie.value, contenu: contenu.value};
}

function estModifie() {
    if (!initial) return false;
    const actuel = valeursFormulaire();
    return actuel.titre !== initial.titre || actuel.categorie !== initial.categorie || actuel.contenu !== initial.contenu;
}

function ouvrirEdition(note = null) {
    if (!stockagePret || operation || !vueEdition.hidden) return;
    originale = note;
    titre.value = note?.titre || "";
    categorie.value = note?.categorie || "";
    contenu.value = note?.contenu || "";
    titre.setCustomValidity("");
    initial = valeursFormulaire();
    titreEdition.textContent = note ? "Modifier la note" : "Nouvelle note";
    supprimer.hidden = !note;
    datesNote.textContent = note ? `Créée le ${formaterDate(note.creeLe)} · Modifiée le ${formaterDate(note.modifieLe)}` : "";
    afficherMessage("");
    history.pushState({noteEdition: true}, "", location.href);
    vueListe.hidden = true;
    vueEdition.hidden = false;
    titre.focus();
}

function demanderRetour() {
    if (!vueEdition.hidden && !operation) history.back();
}

function retourListe() {
    initial = null;
    originale = null;
    vueEdition.hidden = true;
    vueListe.hidden = false;
    chargerNotes();
    ajouter.focus();
}

function bloquerFormulaire(bloquer) {
    operation = bloquer;
    titre.disabled = categorie.disabled = contenu.disabled = retour.disabled = enregistrer.disabled = supprimer.disabled = bloquer;
}

formulaire.addEventListener("submit", async evenement => {
    evenement.preventDefault();
    if (operation || !stockagePret) return;
    const valeurs = valeursFormulaire();
    valeurs.titre = valeurs.titre.trim();
    valeurs.categorie = valeurs.categorie.trim();
    titre.setCustomValidity(valeurs.titre ? "" : "Indiquez un titre pour la note.");
    if (!formulaire.reportValidity()) return;
    bloquerFormulaire(true);
    try {
        await NotesDB.enregistrer(valeurs, originale);
        initial = null;
        afficherMessage("Note enregistrée sur cet appareil.");
        bloquerFormulaire(false);
        history.back();
    } catch (erreur) {
        signalerErreur(erreur);
        bloquerFormulaire(false);
    }
});

supprimer.addEventListener("click", async () => {
    if (!originale || operation || !stockagePret) return;
    if (!window.confirm("Supprimer définitivement cette note ?")) return;
    bloquerFormulaire(true);
    try {
        await NotesDB.supprimer(originale);
        initial = null;
        afficherMessage("Note supprimée.");
        bloquerFormulaire(false);
        history.back();
    } catch (erreur) {
        signalerErreur(erreur);
        bloquerFormulaire(false);
    }
});

titre.addEventListener("input", () => titre.setCustomValidity(""));
ajouter.addEventListener("click", () => ouvrirEdition());
retour.addEventListener("click", demanderRetour);
recherche.addEventListener("input", afficherListe);
filtreCategorie.addEventListener("change", afficherListe);
tri.addEventListener("change", afficherListe);
ordre.addEventListener("click", () => {
    descendant = !descendant;
    ordre.textContent = descendant ? "↓" : "↑";
    const libelle = descendant ? "Plus récentes d’abord" : "Plus anciennes d’abord";
    ordre.setAttribute("aria-label", `Ordre : ${libelle.toLocaleLowerCase("fr")}`);
    ordre.title = libelle;
    afficherListe();
});
window.addEventListener("popstate", () => {
    if (vueEdition.hidden) return;
    if (operation || (estModifie() && !window.confirm("Abandonner les modifications non enregistrées ?"))) {
        history.pushState({noteEdition: true}, "", location.href);
        return;
    }
    retourListe();
});
window.addEventListener("beforeunload", evenement => {
    if (estModifie()) {
        evenement.preventDefault();
        evenement.returnValue = "";
    }
});
window.addEventListener("online", afficherReseau);
window.addEventListener("offline", afficherReseau);
window.addEventListener("focus", () => {
    if (stockagePret && vueEdition.hidden) chargerNotes();
});

afficherReseau();
preparerHorsLigne();
NotesDB.ouvrir(
    () => afficherMessage("Stockage bloqué : fermez les autres onglets de l’application.", true),
    () => {
        stockagePret = false;
        ajouter.disabled = true;
        afficherMessage("Le stockage a changé dans un autre onglet. Copiez votre saisie si nécessaire, puis rechargez.", true);
    }
).then(async () => {
    stockagePret = true;
    ajouter.disabled = false;
    afficherMessage("");
    await chargerNotes();
}).catch(signalerErreur);
