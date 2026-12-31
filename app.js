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
const enregistrerBas = document.getElementById("enregistrer-bas");
const supprimer = document.getElementById("supprimer");
const ajouterFichier = document.getElementById("ajouter-fichier");
const prendrePhoto = document.getElementById("prendre-photo");
const appareilPhoto = document.getElementById("appareil-photo");
const apercuCamera = document.getElementById("apercu-camera");
const declencherPhoto = document.getElementById("declencher-photo");
const fermerCamera = document.getElementById("fermer-camera");
const captureAttente = document.getElementById("capture-attente");
const sauverPhoto = document.getElementById("sauver-photo");
const abandonnerPhoto = document.getElementById("abandonner-photo");
const lienPhoto = document.getElementById("lien-photo");
const ajouterLien = document.getElementById("ajouter-lien");
const messagePhotos = document.getElementById("message-photos");
const listePhotos = document.getElementById("liste-photos");
const visionneuse = document.getElementById("visionneuse");
const photoPleinEcran = document.getElementById("photo-plein-ecran");
const fermerVisionneuse = document.getElementById("fermer-visionneuse");
const navigation = document.getElementById("navigation-principale");
const navNotes = document.getElementById("nav-notes");
const navTaches = document.getElementById("nav-taches");

let notes = [];
let originale = null;
let initial = null;
let descendant = true;
let operation = false;
let stockagePret = false;
let numeroChargement = 0;
let photos = [];
let photosModifiees = false;
let captureEnAttente = null;
let generationPhotos = 0;
let urlsPhotos = [];
let fluxCamera = null;
let generationCamera = 0;
let captureEnCours = false;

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
    reseauStatut.classList.toggle("hors-ligne", !navigator.onLine);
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
    return {titre: titre.value, categorie: categorie.value, contenu: contenu.value, photos: [...photos]};
}

function estModifie() {
    if (!initial) return false;
    const actuel = valeursFormulaire();
    return actuel.titre !== initial.titre || actuel.categorie !== initial.categorie || actuel.contenu !== initial.contenu || photosModifiees || captureEnCours || !!captureEnAttente || !!lienPhoto.value.trim();
}

function ouvrirEdition(note = null) {
    if (!stockagePret || operation || !vueEdition.hidden) return;
    originale = note;
    titre.value = note?.titre || "";
    categorie.value = note?.categorie || "";
    contenu.value = note?.contenu || "";
    photos = [...(note?.photos || [])];
    photosModifiees = false;
    captureEnAttente = null;
    captureAttente.hidden = true;
    lienPhoto.value = "";
    afficherMessagePhotos("");
    afficherPhotos();
    titre.setCustomValidity("");
    initial = valeursFormulaire();
    titreEdition.textContent = note ? "Modifier la note" : "Nouvelle note";
    supprimer.hidden = !note;
    datesNote.textContent = note ? `Créée le ${formaterDate(note.creeLe)} · Modifiée le ${formaterDate(note.modifieLe)}` : "";
    afficherMessage("");
    history.pushState({noteEdition: true}, "", location.href);
    vueListe.hidden = true;
    vueEdition.hidden = false;
    navigation.hidden = true;
    titre.focus();
}

function demanderRetour() {
    if (!vueEdition.hidden && !operation) history.back();
}

function retourListe() {
    arreterCamera();
    libererPhotos();
    photos = [];
    captureEnAttente = null;
    initial = null;
    originale = null;
    vueEdition.hidden = true;
    vueListe.hidden = false;
    navigation.hidden = false;
    chargerNotes();
    ajouter.focus();
}

function bloquerFormulaire(bloquer) {
    operation = bloquer;
    titre.disabled = categorie.disabled = contenu.disabled = retour.disabled = enregistrer.disabled = enregistrerBas.disabled = supprimer.disabled = bloquer;
    ajouterFichier.disabled = prendrePhoto.disabled = sauverPhoto.disabled = abandonnerPhoto.disabled = lienPhoto.disabled = ajouterLien.disabled = bloquer;
    declencherPhoto.disabled = fermerCamera.disabled = bloquer;
    listePhotos.querySelectorAll("button, a").forEach(element => {
        if (element.tagName === "BUTTON") element.disabled = bloquer;
        else element.setAttribute("aria-disabled", String(bloquer));
    });
}

formulaire.addEventListener("submit", async evenement => {
    evenement.preventDefault();
    if (operation || !stockagePret) return;
    if (captureEnAttente) {
        afficherMessagePhotos("Enregistrez ou abandonnez la photo prise avant d’enregistrer la note.", true);
        sauverPhoto.focus();
        return;
    }
    if (captureEnCours) {
        afficherMessagePhotos("La photo est en cours de préparation. Patientez avant d’enregistrer la note.", true);
        return;
    }
    if (lienPhoto.value.trim()) {
        afficherMessagePhotos("Ajoutez le lien saisi ou effacez-le avant d’enregistrer la note.", true);
        lienPhoto.focus();
        return;
    }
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

function afficherMessagePhotos(texte, erreur = false) {
    messagePhotos.textContent = texte;
    messagePhotos.classList.toggle("erreur", erreur);
    messagePhotos.hidden = !texte;
}

function libererPhotos() {
    generationPhotos++;
    if (visionneuse.open) visionneuse.close();
    photoPleinEcran.removeAttribute("src");
    urlsPhotos.forEach(url => URL.revokeObjectURL(url));
    urlsPhotos = [];
    listePhotos.replaceChildren();
}

function afficherPhotos() {
    libererPhotos();
    const generation = generationPhotos;
    photos.forEach((photo, index) => {
        const carte = document.createElement("div");
        carte.className = "photo-carte";
        const apercu = document.createElement("button");
        apercu.type = "button";
        apercu.className = "photo-apercu";
        apercu.setAttribute("aria-label", `Afficher ${photo.nom}`);
        const nom = document.createElement("p");
        nom.className = "photo-nom";
        nom.textContent = photo.nom;
        const retirer = document.createElement("button");
        retirer.type = "button";
        retirer.className = "bouton-secondaire photo-action";
        retirer.textContent = "Retirer";
        retirer.setAttribute("aria-label", `Retirer ${photo.nom} de la note`);
        retirer.addEventListener("click", () => {
            if (operation) return;
            photos.splice(index, 1);
            photosModifiees = true;
            afficherPhotos();
        });
        carte.append(apercu, nom);
        if (photo.type === "lien") {
            const ouvrir = document.createElement("a");
            ouvrir.href = photo.url;
            ouvrir.target = "_blank";
            ouvrir.rel = "noopener noreferrer";
            ouvrir.referrerPolicy = "no-referrer";
            ouvrir.textContent = "Ouvrir le lien";
            ouvrir.addEventListener("click", evenement => {
                if (operation || !navigator.onLine) {
                    evenement.preventDefault();
                    if (!navigator.onLine) afficherMessagePhotos("Photo cloud inaccessible hors ligne. Reconnectez-vous pour ouvrir le lien.", true);
                }
            });
            carte.appendChild(ouvrir);
        }
        carte.appendChild(retirer);
        listePhotos.appendChild(carte);

        let source = "";
        const afficherErreur = texte => {
            if (generation !== generationPhotos) return;
            source = "";
            apercu.textContent = texte;
        };
        const montrerImage = url => {
            if (generation !== generationPhotos) return;
            source = url;
            const image = document.createElement("img");
            image.alt = "";
            image.referrerPolicy = "no-referrer";
            image.onerror = () => afficherErreur(photo.type === "lien" ? "Image inaccessible. Ouvrez le lien." : "Image impossible à afficher.");
            image.src = url;
            apercu.replaceChildren(image);
        };
        const chargerFichier = async () => {
            try {
                const permission = await photo.fichier.queryPermission({mode: "read"});
                if (permission !== "granted") {
                    afficherErreur("Toucher pour autoriser l’accès");
                    return;
                }
                const fichier = await photo.fichier.getFile();
                if (generation !== generationPhotos) return;
                const url = URL.createObjectURL(fichier);
                urlsPhotos.push(url);
                montrerImage(url);
            } catch (erreur) {
                console.error("Lecture de la photo impossible :", erreur);
                afficherErreur("Fichier inaccessible. Toucher pour réessayer.");
            }
        };
        apercu.addEventListener("click", async () => {
            if (operation) return;
            if (photo.type === "lien" && !navigator.onLine) {
                afficherMessagePhotos("Photo cloud inaccessible hors ligne. Reconnectez-vous pour la consulter.", true);
                return;
            }
            if (!source && photo.type === "fichier") {
                try {
                    const permission = await photo.fichier.requestPermission({mode: "read"});
                    if (permission !== "granted") {
                        afficherMessagePhotos("L’accès à cette photo n’a pas été autorisé.", true);
                        return;
                    }
                    await chargerFichier();
                } catch (erreur) {
                    console.error("Autorisation de la photo impossible :", erreur);
                    afficherMessagePhotos("Impossible d’accéder à la photo. Vérifiez qu’elle existe toujours et autorisez son accès.", true);
                    return;
                }
            }
            if (generation !== generationPhotos) return;
            if (!source) {
                afficherMessagePhotos("Cette image ne peut pas être affichée. Pour un lien cloud, ouvrez le lien ou utilisez un lien direct vers l’image.", true);
                return;
            }
            photoPleinEcran.src = source;
            photoPleinEcran.alt = photo.nom;
            visionneuse.showModal();
        });
        if (photo.type === "lien") {
            if (navigator.onLine) montrerImage(photo.url);
            else afficherErreur("Photo cloud indisponible hors ligne");
        } else {
            apercu.textContent = "Chargement…";
            chargerFichier();
        }
    });
}

function ajouterPhotosFichiers(fichiers) {
    fichiers.forEach(fichier => photos.push({type: "fichier", nom: fichier.name, fichier}));
    if (fichiers.length) {
        photosModifiees = true;
        afficherMessagePhotos("Photos ajoutées. Enregistrez la note pour conserver les associations.");
        afficherPhotos();
    }
}

ajouterFichier.addEventListener("click", async () => {
    if (operation) return;
    if (!window.showOpenFilePicker) {
        afficherMessagePhotos("La sélection de fichiers sans copie n’est pas disponible dans ce navigateur. Utilisez un navigateur compatible ou ajoutez un lien cloud.", true);
        return;
    }
    try {
        bloquerFormulaire(true);
        const fichiers = await window.showOpenFilePicker({
            multiple: true,
            types: [{description: "Images", accept: {"image/*": [".jpg", ".jpeg", ".png", ".webp", ".gif", ".heic", ".heif"]}}]
        });
        ajouterPhotosFichiers(fichiers);
    } catch (erreur) {
        if (erreur.name !== "AbortError") {
            console.error("Sélection de photos impossible :", erreur);
            afficherMessagePhotos("Impossible de sélectionner les photos. Vérifiez les autorisations du navigateur.", true);
        }
    } finally {
        bloquerFormulaire(false);
    }
});

function arreterCamera() {
    generationCamera++;
    captureEnCours = false;
    if (fluxCamera) fluxCamera.getTracks().forEach(piste => piste.stop());
    fluxCamera = null;
    apercuCamera.srcObject = null;
    appareilPhoto.hidden = true;
    prendrePhoto.disabled = operation;
}

prendrePhoto.addEventListener("click", async () => {
    if (operation) return;
    if (!window.showSaveFilePicker) {
        afficherMessagePhotos("L’enregistrement d’une photo sans copie dans l’application n’est pas disponible dans ce navigateur.", true);
        return;
    }
    if (captureEnAttente) {
        afficherMessagePhotos("Enregistrez ou abandonnez d’abord la photo déjà prise.", true);
        return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
        afficherMessagePhotos("L’appareil photo n’est pas disponible dans ce navigateur. Prenez la photo avec l’application du téléphone, puis choisissez-la ici.", true);
        return;
    }
    if (fluxCamera) return;
    const generation = ++generationCamera;
    prendrePhoto.disabled = true;
    afficherMessagePhotos("Ouverture de l’appareil photo. Autorisez son utilisation si nécessaire.");
    try {
        const flux = await navigator.mediaDevices.getUserMedia({
            video: {facingMode: {ideal: "environment"}, width: {ideal: 1280}, height: {ideal: 720}},
            audio: false
        });
        if (generation !== generationCamera || vueEdition.hidden) {
            flux.getTracks().forEach(piste => piste.stop());
            return;
        }
        fluxCamera = flux;
        flux.getVideoTracks().forEach(piste => piste.addEventListener("ended", () => {
            if (generation !== generationCamera) return;
            arreterCamera();
            afficherMessagePhotos("L’appareil photo s’est arrêté. Réessayez ou prenez la photo avec l’application du téléphone.", true);
        }));
        apercuCamera.srcObject = flux;
        appareilPhoto.hidden = false;
        await apercuCamera.play();
        if (generation === generationCamera) afficherMessagePhotos("");
    } catch (erreur) {
        if (generation !== generationCamera) return;
        console.error("Ouverture de l’appareil photo impossible :", erreur);
        arreterCamera();
        afficherMessagePhotos("Impossible d’ouvrir l’appareil photo. Vérifiez son autorisation ou prenez la photo avec l’application du téléphone, puis choisissez-la ici.", true);
    }
});

declencherPhoto.addEventListener("click", () => {
    if (operation || !fluxCamera || captureEnCours) return;
    const largeur = apercuCamera.videoWidth;
    const hauteur = apercuCamera.videoHeight;
    if (!largeur || !hauteur) {
        afficherMessagePhotos("L’appareil photo n’est pas encore prêt. Réessayez dans un instant.", true);
        return;
    }
    const generation = generationCamera;
    const echelle = Math.min(1, 1280 / Math.max(largeur, hauteur));
    try {
        const canevas = document.createElement("canvas");
        canevas.width = Math.max(1, Math.round(largeur * echelle));
        canevas.height = Math.max(1, Math.round(hauteur * echelle));
        const contexte = canevas.getContext("2d");
        if (!contexte) throw new Error("Contexte graphique indisponible.");
        contexte.drawImage(apercuCamera, 0, 0, canevas.width, canevas.height);
        captureEnCours = true;
        declencherPhoto.disabled = true;
        canevas.toBlob(blob => {
            if (generation !== generationCamera) return;
            captureEnCours = false;
            declencherPhoto.disabled = operation;
            if (!blob) {
                afficherMessagePhotos("Impossible de créer la photo. Réessayez.", true);
                return;
            }
            captureEnAttente = new File([blob], `photo-${Date.now()}.jpg`, {type: "image/jpeg"});
            captureAttente.hidden = false;
            arreterCamera();
            afficherMessagePhotos("Choisissez où enregistrer cette photo avant d’enregistrer la note.");
        }, "image/jpeg", 0.9);
    } catch (erreur) {
        console.error("Prise de photo impossible :", erreur);
        captureEnCours = false;
        declencherPhoto.disabled = operation;
        afficherMessagePhotos("Impossible de prendre la photo. Réessayez ou utilisez l’application photo du téléphone.", true);
    }
});

fermerCamera.addEventListener("click", arreterCamera);
document.addEventListener("visibilitychange", () => {
    if (document.hidden && fluxCamera) {
        arreterCamera();
        afficherMessagePhotos("L’appareil photo a été fermé lorsque l’application est passée en arrière-plan.");
    }
});

sauverPhoto.addEventListener("click", async () => {
    if (operation || !captureEnAttente) return;
    let fichier;
    bloquerFormulaire(true);
    try {
        fichier = await window.showSaveFilePicker({suggestedName: captureEnAttente.name || `photo-${Date.now()}.jpg`, startIn: "pictures"});
    } catch (erreur) {
        bloquerFormulaire(false);
        if (erreur.name !== "AbortError") {
            console.error("Choix de l’emplacement impossible :", erreur);
            afficherMessagePhotos("Impossible de choisir l’emplacement de la photo. Vérifiez les autorisations du navigateur.", true);
        }
        return;
    }
    try {
        const destination = await fichier.createWritable();
        await destination.write(captureEnAttente);
        await destination.close();
        captureEnAttente = null;
        captureAttente.hidden = true;
        ajouterPhotosFichiers([fichier]);
    } catch (erreur) {
        console.error("Enregistrement de la photo impossible :", erreur);
        afficherMessagePhotos("Impossible d’enregistrer la photo. Choisissez un emplacement autorisé et réessayez ; vérifiez le fichier de destination si nécessaire.", true);
    } finally {
        bloquerFormulaire(false);
    }
});

abandonnerPhoto.addEventListener("click", () => {
    if (!captureEnAttente || !window.confirm("Abandonner la photo prise et non enregistrée ?")) return;
    captureEnAttente = null;
    captureAttente.hidden = true;
    afficherMessagePhotos("Photo abandonnée.");
});

ajouterLien.addEventListener("click", () => {
    if (operation) return;
    let url;
    try {
        url = new URL(lienPhoto.value.trim());
    } catch (erreur) {
        afficherMessagePhotos("Saisissez une adresse HTTPS valide pour la photo.", true);
        return;
    }
    if (url.protocol !== "https:" || url.username || url.password) {
        afficherMessagePhotos("Utilisez une adresse HTTPS sans identifiant ni mot de passe.", true);
        return;
    }
    photos.push({type: "lien", nom: `Photo cloud ${photos.length + 1}`, url: url.href});
    photosModifiees = true;
    lienPhoto.value = "";
    afficherMessagePhotos("Lien ajouté. Enregistrez la note pour conserver l’association.");
    afficherPhotos();
});

fermerVisionneuse.addEventListener("click", () => visionneuse.close());
visionneuse.addEventListener("close", () => photoPleinEcran.removeAttribute("src"));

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
function actualiserReseau() {
    afficherReseau();
    if (!vueEdition.hidden) afficherPhotos();
}
window.addEventListener("online", actualiserReseau);
window.addEventListener("offline", actualiserReseau);
window.addEventListener("focus", () => {
    if (stockagePret && vueEdition.hidden) chargerNotes();
});

navNotes.addEventListener("click", () => {
    if (!vueEdition.hidden || Taches.estEdition()) return;
    Taches.masquer();
    vueListe.hidden = false;
    navNotes.setAttribute("aria-current", "page");
    navTaches.removeAttribute("aria-current");
    afficherMessage("");
    if (stockagePret) chargerNotes();
});
function ouvrirTaches(alerte = "") {
    if (!vueEdition.hidden || Taches.estEdition() || !stockagePret) return;
    vueListe.hidden = true;
    navNotes.removeAttribute("aria-current");
    navTaches.setAttribute("aria-current", "page");
    afficherMessage("");
    Taches.afficher(alerte);
}
navTaches.addEventListener("click", () => ouvrirTaches());
[["indicateur-retard", "enRetard"], ["indicateur-aujourdhui", "aujourdhui"]].forEach(([id, alerte]) => {
    document.getElementById(id).addEventListener("click", () => {
        if (!vueEdition.hidden || Taches.estEdition()) {
            window.alert("Enregistrez ou quittez le formulaire avant d’afficher ces tâches.");
            return;
        }
        ouvrirTaches(alerte);
        window.scrollTo(0, 0);
    });
});

afficherReseau();
preparerHorsLigne();
NotesDB.ouvrir(
    () => afficherMessage("Stockage bloqué : fermez les autres onglets de l’application.", true),
    () => {
        stockagePret = false;
        ajouter.disabled = true;
        navTaches.disabled = true;
        Taches.invaliderStockage();
        afficherMessage("Le stockage a changé dans un autre onglet. Copiez votre saisie si nécessaire, puis rechargez.", true);
    }
).then(async () => {
    stockagePret = true;
    ajouter.disabled = false;
    navTaches.disabled = false;
    Taches.demarrer();
    afficherMessage("");
    await chargerNotes();
}).catch(signalerErreur);
