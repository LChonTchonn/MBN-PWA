window.Taches = (() => {
    const element = id => document.getElementById(id);
    const vue = element("vue-taches");
    const edition = element("edition-tache");
    const liste = element("liste-taches");
    const compteur = element("compteur-taches");
    const ajouter = element("ajouter-tache");
    const recherche = element("recherche-taches");
    const filtreCategorie = element("filtre-categorie-taches");
    const tri = element("tri-taches");
    const ordre = element("ordre-taches");
    const masquerTerminees = element("masquer-terminees");
    const boutonListe = element("taches-liste");
    const boutonCalendrier = element("taches-calendrier");
    const calendrier = element("calendrier-taches");
    const moisCalendrier = element("mois-calendrier");
    const joursCalendrier = element("jours-calendrier");
    const jourSelectionne = element("jour-selectionne");
    const formulaire = element("formulaire-tache");
    const titreEdition = element("titre-edition-tache");
    const titre = element("titre-tache");
    const categorie = element("categorie-tache");
    const categories = element("categories-taches");
    const debut = element("debut-tache");
    const fin = element("fin-tache");
    const heureDebut = element("heure-debut-tache");
    const heureFin = element("heure-fin-tache");
    const debutAffiche = element("debut-affiche");
    const finAffiche = element("fin-affiche");
    const heureDebutAffiche = element("heure-debut-affiche");
    const heureFinAffiche = element("heure-fin-affiche");
    const statut = element("statut-tache");
    const priorite = element("priorite-tache");
    const progression = element("progression-tache");
    const description = element("description-tache");
    const dates = element("dates-tache");
    const retour = element("retour-tache");
    const supprimer = element("supprimer-tache");
    const statuts = {a_faire: "À faire", en_cours: "En cours", terminee: "Terminée", annulee: "Annulée"};
    const priorites = {basse: "Basse", normale: "Normale", haute: "Haute"};

    let taches = [];
    let originale = null;
    let initial = null;
    let pret = false;
    let operation = false;
    let descendant = true;
    let vueCalendrier = false;
    let numeroChargement = 0;
    let cartesAffichees = [];
    let alerte = "";
    let selectionAffichee = "";
    const libellesAlertes = {enRetard: "en retard", aujourdhui: "prévues aujourd’hui"};
    const dateLocale = SignalementsTaches.dateLocale;
    const maintenant = new Date();
    let mois = new Date(maintenant.getFullYear(), maintenant.getMonth(), 1);
    let jour = dateLocale(maintenant);

    function formaterJour(date) {
        return new Intl.DateTimeFormat("fr-FR", {weekday: "long", day: "numeric", month: "long", year: "numeric"}).format(date);
    }

    function formaterDateTache(texte) {
        const [date, heure] = texte.split("T");
        const [annee, moisLocal, jourLocal] = date.split("-");
        return `${jourLocal}/${moisLocal}/${annee} ${heure.slice(0, 5)}`;
    }

    function afficherDatesFormulaire() {
        const format = valeur => valeur ? valeur.split("-").reverse().join("/") : "JJ/MM/AAAA";
        debutAffiche.textContent = format(debut.value);
        finAffiche.textContent = format(fin.value);
        heureDebutAffiche.textContent = heureDebut.value || "--:--";
        heureFinAffiche.textContent = heureFin.value || "--:--";
    }

    function effacerErreursDates() {
        [debut, heureDebut, fin, heureFin].forEach(champ => champ.setCustomValidity(""));
    }

    function datePlusDeuxJours(valeur) {
        const date = new Date(`${valeur}T12:00:00Z`);
        if (Number.isNaN(date.getTime())) return "";
        date.setUTCDate(date.getUTCDate() + 2);
        const resultat = date.toISOString();
        return /^\d{4}-/.test(resultat) ? resultat.slice(0, 10) : "";
    }

    function mettreAJourFin() {
        effacerErreursDates();
        if (debut.value) {
            const nouvelleDate = datePlusDeuxJours(debut.value);
            if (nouvelleDate) {
                fin.value = nouvelleDate;
                heureFin.value = heureDebut.value;
            } else {
                debut.setCustomValidity("La date de début est trop éloignée pour calculer la fin.");
            }
        }
        afficherDatesFormulaire();
    }

    function dateDuJour(texte) {
        const [annee, moisLocal, jourLocal] = texte.split("-").map(Number);
        return new Date(annee, moisLocal - 1, jourLocal);
    }

    function actualiserCategories() {
        const selection = filtreCategorie.value;
        const valeurs = [...new Set(taches.map(tache => tache.categorie).filter(Boolean))]
            .sort((a, b) => a.localeCompare(b, "fr", {sensitivity: "base"}));
        filtreCategorie.replaceChildren(new Option("Toutes", ""));
        if (taches.some(tache => !tache.categorie)) filtreCategorie.add(new Option("Sans catégorie", "sans"));
        categories.replaceChildren();
        valeurs.forEach(valeur => {
            filtreCategorie.add(new Option(valeur, `cat:${valeur}`));
            categories.appendChild(new Option(valeur, valeur));
        });
        if ([...filtreCategorie.options].some(option => option.value === selection)) filtreCategorie.value = selection;
    }

    function tachesFiltrees() {
        const terme = normaliser(recherche.value.trim());
        const filtre = filtreCategorie.value;
        return taches.filter(tache => {
            const categorieCorrespond = !filtre || (filtre === "sans" ? !tache.categorie : tache.categorie === filtre.slice(4));
            const texteCorrespond = !terme || normaliser(tache.titre).includes(terme) || normaliser(tache.description).includes(terme);
            const alerteCorrespond = !alerte || SignalementsTaches.calculer(tache, new Date())[alerte];
            return categorieCorrespond && texteCorrespond && alerteCorrespond &&
                (!masquerTerminees.checked || tache.statut !== "terminee");
        }).sort((a, b) => {
            const difference = a[tri.value] - b[tri.value] || a.id - b.id;
            return descendant ? -difference : difference;
        });
    }

    function concerneJour(tache, date) {
        const premier = (tache.debut || tache.fin || "").slice(0, 10);
        const dernier = (tache.fin || tache.debut || "").slice(0, 10);
        return !!premier && premier <= date && date <= dernier;
    }

    function afficherCalendrier(resultat) {
        moisCalendrier.textContent = new Intl.DateTimeFormat("fr-FR", {month: "long", year: "numeric"}).format(mois);
        joursCalendrier.replaceChildren();
        const decalage = (mois.getDay() + 6) % 7;
        for (let i = 0; i < decalage; i++) joursCalendrier.appendChild(document.createElement("span"));
        const nombreJours = new Date(mois.getFullYear(), mois.getMonth() + 1, 0).getDate();
        for (let i = 1; i <= nombreJours; i++) {
            const date = new Date(mois.getFullYear(), mois.getMonth(), i);
            const cle = dateLocale(date);
            const nombre = resultat.filter(tache => concerneJour(tache, cle)).length;
            const bouton = document.createElement("button");
            bouton.type = "button";
            bouton.className = "jour-calendrier";
            bouton.dataset.date = cle;
            bouton.classList.toggle("avec-taches", nombre > 0);
            bouton.classList.toggle("aujourdhui", cle === dateLocale(new Date()));
            bouton.setAttribute("aria-pressed", String(cle === jour));
            bouton.setAttribute("aria-label", `${formaterJour(date)} : ${nombre} tâche${nombre > 1 ? "s" : ""}`);
            bouton.textContent = String(i);
            bouton.addEventListener("click", () => {
                jour = cle;
                afficher();
            });
            joursCalendrier.appendChild(bouton);
        }
        jourSelectionne.textContent = formaterJour(dateDuJour(jour));
    }

    function creerCarte(tache) {
        const carte = document.createElement("button");
        carte.type = "button";
        carte.className = "note";
        const nom = document.createElement("div");
        nom.className = "note-titre";
        nom.textContent = tache.titre;
        const meta = document.createElement("div");
        meta.className = "tache-meta";
        const etiquette = document.createElement("span");
        etiquette.className = `statut-tache ${tache.statut}`;
        etiquette.textContent = statuts[tache.statut];
        const retard = document.createElement("span");
        retard.className = "signalement-tache signalement-retard";
        retard.textContent = "En retard";
        const aujourdhui = document.createElement("span");
        aujourdhui.className = "signalement-tache signalement-aujourdhui";
        aujourdhui.textContent = "Aujourd’hui";
        const importance = document.createElement("span");
        importance.className = tache.priorite === "haute" ? "priorite-haute" : "";
        importance.textContent = `Priorité ${priorites[tache.priorite].toLocaleLowerCase("fr")}`;
        const avancement = document.createElement("span");
        avancement.textContent = `${tache.progression} %`;
        meta.append(etiquette, retard, aujourdhui, importance, avancement);
        cartesAffichees.push({tache, retard, aujourdhui});
        const bas = document.createElement("div");
        bas.className = "note-bas";
        const cat = document.createElement("span");
        cat.className = tache.categorie ? "categorie" : "";
        cat.textContent = tache.categorie || "Sans catégorie";
        const date = document.createElement("span");
        date.textContent = `${tri.value === "creeLe" ? "Créée" : "Modifiée"} le ${formaterDate(tache[tri.value])}`;
        bas.append(cat, date);
        carte.append(nom, meta);
        if (tache.debut || tache.fin) {
            const periode = document.createElement("div");
            periode.className = "tache-periode";
            const debutFormate = tache.debut ? formaterDateTache(tache.debut) : "";
            const finFormatee = tache.fin ? formaterDateTache(tache.fin) : "";
            periode.textContent = tache.debut && tache.fin ? `Du ${debutFormate} au ${finFormatee}` : tache.debut ? `Début : ${debutFormate}` : `Fin : ${finFormatee}`;
            carte.appendChild(periode);
        }
        carte.appendChild(bas);
        carte.addEventListener("click", () => ouvrirEdition(tache));
        return carte;
    }

    function afficher() {
        cartesAffichees = [];
        const resultat = tachesFiltrees();
        selectionAffichee = resultat.map(tache => tache.id).join();
        element("bandeau-alerte").hidden = !alerte;
        element("texte-alerte").textContent = alerte ? `Tâches ${libellesAlertes[alerte]}` : "";
        compteur.textContent = `(${resultat.length}${resultat.length !== taches.length ? ` / ${taches.length}` : ""})`;
        boutonListe.setAttribute("aria-pressed", String(!vueCalendrier));
        boutonCalendrier.setAttribute("aria-pressed", String(vueCalendrier));
        calendrier.hidden = !vueCalendrier;
        if (vueCalendrier) afficherCalendrier(resultat);
        const visibles = vueCalendrier ? resultat.filter(tache => concerneJour(tache, jour)) : resultat;
        liste.replaceChildren();
        if (!visibles.length) {
            const vide = document.createElement("p");
            vide.className = "vide";
            vide.textContent = vueCalendrier ? "Aucune tâche pour ce jour avec les filtres actuels." :
                alerte && !recherche.value.trim() && !filtreCategorie.value ? `Aucune tâche ${libellesAlertes[alerte]}.` :
                taches.length ? "Aucune tâche ne correspond aux filtres." : "Aucune tâche pour le moment. Créez votre première tâche.";
            liste.appendChild(vide);
        }
        visibles.forEach(tache => liste.appendChild(creerCarte(tache)));
        actualiserSignalements();
    }

    // Les compteurs portent sur toutes les tâches, quels que soient les filtres de la liste.
    function actualiserCompteurs(maintenant) {
        const total = SignalementsTaches.compter(taches, maintenant);
        const remplir = (id, nombre, libelle) => {
            const indicateur = element(id);
            indicateur.textContent = `${nombre} tâche${nombre > 1 ? "s" : ""} ${libelle}`;
            indicateur.classList.toggle("nul", nombre === 0);
            indicateur.disabled = nombre === 0;
        };
        remplir("indicateur-retard", total.enRetard, "en retard");
        remplir("indicateur-aujourdhui", total.aujourdhui, "aujourd’hui");
        element("indicateur-retard").setAttribute("aria-pressed", String(!vue.hidden && alerte === "enRetard"));
        element("indicateur-aujourdhui").setAttribute("aria-pressed", String(!vue.hidden && alerte === "aujourdhui"));
        element("indicateurs-taches").hidden = false;
    }

    function actualiserSignalements() {
        const maintenant = new Date();
        actualiserCompteurs(maintenant);
        // Une échéance ou un changement de jour peut modifier la liste filtrée par alerte.
        if (alerte && tachesFiltrees().map(tache => tache.id).join() !== selectionAffichee) {
            afficher();
            return;
        }
        cartesAffichees.forEach(({tache, retard, aujourdhui}) => {
            const signalements = SignalementsTaches.calculer(tache, maintenant);
            retard.hidden = !signalements.enRetard;
            aujourdhui.hidden = !signalements.aujourdhui;
        });
        if (vueCalendrier) {
            const date = dateLocale(maintenant);
            joursCalendrier.querySelectorAll("button").forEach(bouton => {
                bouton.classList.toggle("aujourdhui", bouton.dataset.date === date);
            });
        }
    }

    async function charger() {
        const numero = ++numeroChargement;
        try {
            const resultat = await NotesDB.lister("taches");
            if (numero !== numeroChargement) return;
            taches = resultat;
            actualiserCategories();
            afficher();
        } catch (erreur) {
            if (numero === numeroChargement) signalerErreur(erreur);
        }
    }

    function valeurs() {
        return {
            titre: titre.value, categorie: categorie.value, debut: debut.value, heureDebut: heureDebut.value,
            fin: fin.value, heureFin: heureFin.value,
            statut: statut.value, priorite: priorite.value, progression: progression.value, description: description.value
        };
    }

    function estModifiee() {
        return initial !== null && JSON.stringify(valeurs()) !== JSON.stringify(initial);
    }

    function ouvrirEdition(tache = null) {
        if (!pret || operation || !edition.hidden) return;
        originale = tache;
        titre.value = tache?.titre || "";
        categorie.value = tache?.categorie || "";
        if (tache) {
            [debut.value, heureDebut.value] = tache.debut ? tache.debut.split("T") : ["", ""];
            [fin.value, heureFin.value] = tache.fin ? tache.fin.split("T") : ["", ""];
        } else {
            const maintenant = new Date();
            debut.value = dateLocale(maintenant);
            heureDebut.value = `${String(maintenant.getHours()).padStart(2, "0")}:${String(maintenant.getMinutes()).padStart(2, "0")}`;
            fin.value = datePlusDeuxJours(debut.value);
            heureFin.value = heureDebut.value;
        }
        afficherDatesFormulaire();
        statut.value = tache?.statut || "a_faire";
        priorite.value = tache?.priorite || "normale";
        progression.value = tache ? String(tache.progression) : "0";
        description.value = tache?.description || "";
        titre.setCustomValidity("");
        effacerErreursDates();
        initial = valeurs();
        titreEdition.textContent = tache ? "Modifier la tâche" : "Nouvelle tâche";
        supprimer.hidden = !tache;
        dates.textContent = tache ? `Créée le ${formaterDate(tache.creeLe)} · Modifiée le ${formaterDate(tache.modifieLe)}` : "";
        afficherMessage("");
        history.pushState({tacheEdition: true}, "", location.href);
        vue.hidden = true;
        edition.hidden = false;
        navigation.hidden = true;
        titre.focus();
    }

    function retourListe() {
        initial = null;
        originale = null;
        edition.hidden = true;
        vue.hidden = false;
        navigation.hidden = false;
        if (pret) charger();
        ajouter.focus();
    }

    function bloquer(bloquer) {
        operation = bloquer;
        formulaire.querySelectorAll("input, select, textarea, button").forEach(champ => { champ.disabled = bloquer; });
        if (!pret) formulaire.querySelectorAll('button[type="submit"], #supprimer-tache').forEach(bouton => { bouton.disabled = true; });
    }

    formulaire.addEventListener("submit", async evenement => {
        evenement.preventDefault();
        if (operation || !pret) return;
        const donnees = valeurs();
        donnees.titre = donnees.titre.trim();
        donnees.categorie = donnees.categorie.trim();
        titre.setCustomValidity(donnees.titre ? "" : "Indiquez un titre pour la tâche.");
        effacerErreursDates();
        if (donnees.debut && !datePlusDeuxJours(donnees.debut)) debut.setCustomValidity("La date de début est trop éloignée pour calculer la fin.");
        if (donnees.debut && !donnees.heureDebut) heureDebut.setCustomValidity("Indiquez l’heure de début ou effacez la date.");
        if (!donnees.debut && donnees.heureDebut) debut.setCustomValidity("Indiquez la date de début ou effacez l’heure.");
        if (donnees.fin && !donnees.heureFin) heureFin.setCustomValidity("Indiquez l’heure de fin ou effacez la date.");
        if (!donnees.fin && donnees.heureFin) fin.setCustomValidity("Indiquez la date de fin ou effacez l’heure.");
        const debutComplet = donnees.debut && donnees.heureDebut ? `${donnees.debut}T${donnees.heureDebut}` : "";
        const finComplete = donnees.fin && donnees.heureFin ? `${donnees.fin}T${donnees.heureFin}` : "";
        if (debutComplet && finComplete && finComplete < debutComplet) {
            fin.setCustomValidity("La fin doit être postérieure ou égale au début.");
        }
        if (!formulaire.reportValidity()) return;
        donnees.debut = debutComplet;
        donnees.fin = finComplete;
        delete donnees.heureDebut;
        delete donnees.heureFin;
        donnees.progression = Number(donnees.progression);
        bloquer(true);
        try {
            await NotesDB.enregistrer(donnees, originale, "taches");
            initial = null;
            afficherMessage(donnees.statut === "terminee" && masquerTerminees.checked
                ? "Tâche enregistrée. Elle est masquée par le filtre des tâches terminées."
                : "Tâche enregistrée sur cet appareil.");
            bloquer(false);
            history.back();
        } catch (erreur) {
            signalerErreur(erreur);
            message.scrollIntoView({block: "center"});
            bloquer(false);
        }
    });

    supprimer.addEventListener("click", async () => {
        if (!originale || operation || !pret || !window.confirm("Supprimer définitivement cette tâche ?")) return;
        bloquer(true);
        try {
            await NotesDB.supprimer(originale, "taches");
            initial = null;
            afficherMessage("Tâche supprimée.");
            bloquer(false);
            history.back();
        } catch (erreur) {
            signalerErreur(erreur);
            message.scrollIntoView({block: "center"});
            bloquer(false);
        }
    });

    titre.addEventListener("input", () => titre.setCustomValidity(""));
    debut.addEventListener("input", () => {
        mettreAJourFin();
    });
    debut.addEventListener("change", () => {
        if (!debut.value) {
            heureDebut.value = "";
            effacerErreursDates();
            afficherDatesFormulaire();
        }
    });
    heureDebut.addEventListener("input", mettreAJourFin);
    fin.addEventListener("input", () => {
        effacerErreursDates();
        afficherDatesFormulaire();
    });
    fin.addEventListener("change", () => {
        if (!fin.value) {
            heureFin.value = "";
            effacerErreursDates();
            afficherDatesFormulaire();
        }
    });
    heureFin.addEventListener("input", () => {
        effacerErreursDates();
        afficherDatesFormulaire();
    });
    [debut, heureDebut, fin, heureFin].forEach(champ => {
        champ.addEventListener("click", evenement => {
            if (typeof champ.showPicker !== "function") return;
            try {
                champ.showPicker();
                evenement.preventDefault();
            } catch (erreur) {
                console.error("Ouverture du sélecteur impossible :", erreur);
                afficherMessage("Impossible d’ouvrir le sélecteur de date ou d’heure. Réessayez.", true);
            }
        });
    });
    ajouter.addEventListener("click", () => ouvrirEdition());
    element("effacer-alerte").addEventListener("click", () => { alerte = ""; afficher(); });
    retour.addEventListener("click", () => { if (!edition.hidden && !operation) history.back(); });
    recherche.addEventListener("input", afficher);
    filtreCategorie.addEventListener("change", afficher);
    tri.addEventListener("change", afficher);
    masquerTerminees.addEventListener("change", afficher);
    ordre.addEventListener("click", () => {
        descendant = !descendant;
        ordre.textContent = descendant ? "↓" : "↑";
        const libelle = descendant ? "Plus récentes d’abord" : "Plus anciennes d’abord";
        ordre.setAttribute("aria-label", `Ordre : ${libelle.toLocaleLowerCase("fr")}`);
        ordre.title = libelle;
        afficher();
    });
    boutonListe.addEventListener("click", () => { vueCalendrier = false; afficher(); });
    boutonCalendrier.addEventListener("click", () => { vueCalendrier = true; afficher(); });
    function changerMois(delta) {
        mois = new Date(mois.getFullYear(), mois.getMonth() + delta, 1);
        jour = dateLocale(mois);
        afficher();
    }
    element("mois-precedent").addEventListener("click", () => changerMois(-1));
    element("mois-suivant").addEventListener("click", () => changerMois(1));
    window.addEventListener("popstate", () => {
        if (edition.hidden) return;
        if (operation || (estModifiee() && !window.confirm("Abandonner les modifications non enregistrées ?"))) {
            history.pushState({tacheEdition: true}, "", location.href);
            return;
        }
        retourListe();
    });
    window.addEventListener("beforeunload", evenement => {
        if (estModifiee()) {
            evenement.preventDefault();
            evenement.returnValue = "";
        }
    });
    window.addEventListener("focus", () => {
        if (pret) charger();
    });
    document.addEventListener("visibilitychange", () => {
        if (!document.hidden && pret) charger();
    });
    window.setInterval(() => {
        if (!document.hidden && pret) actualiserSignalements();
    }, 30000);

    return {
        demarrer() { pret = true; ajouter.disabled = false; charger(); },
        invaliderStockage() {
            pret = false;
            ajouter.disabled = true;
            element("indicateurs-taches").hidden = true;
            if (!edition.hidden) bloquer(false);
        },
        afficher(nouvelleAlerte = "") {
            vue.hidden = false;
            alerte = nouvelleAlerte;
            if (alerte) {
                recherche.value = "";
                filtreCategorie.value = "";
                vueCalendrier = false;
            }
            if (pret) charger();
        },
        masquer() {
            vue.hidden = true;
            alerte = "";
            if (pret) afficher();
        },
        estEdition() { return !edition.hidden; }
    };
})();
