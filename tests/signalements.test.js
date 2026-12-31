(() => {
    const resultat = document.getElementById("resultat");
    const maintenant = new Date(2026, 11, 31, 10, 30);
    const cas = [
        ["fin passée et début aujourd'hui", {debut: "2026-12-31T08:00", fin: "2026-12-31T10:29", statut: "a_faire"}, true, true],
        ["fin exactement égale", {debut: "2026-12-31T08:00", fin: "2026-12-31T10:30", statut: "en_cours"}, false, true],
        ["fin future", {debut: "2026-12-31T11:00", fin: "2026-12-31T12:00", statut: "en_cours"}, false, true],
        ["début hier", {debut: "2026-12-30T08:00", fin: "2026-12-31T09:00", statut: "a_faire"}, true, false],
        ["début demain", {debut: "2027-01-01T08:00", fin: "2027-01-01T09:00", statut: "a_faire"}, false, false],
        ["sans dates", {debut: "", fin: "", statut: "a_faire"}, false, false],
        ["date de fin absente", {debut: "2026-12-31T08:00", fin: "", statut: "a_faire"}, false, true],
        ["date de début absente", {debut: "", fin: "2026-12-31T09:00", statut: "a_faire"}, true, false],
        ["terminée", {debut: "2026-12-31T08:00", fin: "2026-12-31T09:00", statut: "terminee"}, false, false],
        ["annulée", {debut: "2026-12-31T08:00", fin: "2026-12-31T09:00", statut: "annulee"}, false, false]
    ];
    const erreurs = [];
    cas.forEach(([nom, tache, enRetard, aujourdhui]) => {
        const obtenu = SignalementsTaches.calculer(tache, maintenant);
        if (obtenu.enRetard !== enRetard || obtenu.aujourdhui !== aujourdhui) erreurs.push(nom);
    });
    const tache = {debut: "2026-12-31T23:59", fin: "2027-01-01T00:00", statut: "a_faire"};
    const apresMinuit = SignalementsTaches.calculer(tache, new Date(2027, 0, 1, 0, 0, 1));
    if (!apresMinuit.enRetard || apresMinuit.aujourdhui) erreurs.push("passage de minuit et de l'année");
    const total = SignalementsTaches.compter(cas.map(([, element]) => element), maintenant);
    if (total.enRetard !== 3 || total.aujourdhui !== 4) erreurs.push("compteurs globaux");
    resultat.textContent = erreurs.length ? `ÉCHEC : ${erreurs.join(", ")}` : `${cas.length + 2} tests réussis.`;
    if (erreurs.length) throw new Error(resultat.textContent);
})();
