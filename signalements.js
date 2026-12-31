window.SignalementsTaches = {
    dateLocale(date) {
        const partie = valeur => String(valeur).padStart(2, "0");
        return `${date.getFullYear()}-${partie(date.getMonth() + 1)}-${partie(date.getDate())}`;
    },

    calculer(tache, maintenant) {
        const active = tache.statut !== "terminee" && tache.statut !== "annulee";
        const echeance = tache.fin ? new Date(tache.fin).getTime() : NaN;
        return {
            enRetard: active && echeance < maintenant.getTime(),
            aujourdhui: active && !!tache.debut && tache.debut.slice(0, 10) === this.dateLocale(maintenant)
        };
    }
};
