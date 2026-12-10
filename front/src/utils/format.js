// Fonctions d'affichage (aucun calcul de prix ici : les prix viennent toujours de l'API)

export function formatPrix(montant) {
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(montant)
}

export function formatDate(date, options = { weekday: 'long', day: 'numeric', month: 'long' }) {
  return new Date(`${date}T00:00:00`).toLocaleDateString('fr-FR', options)
}

export function formatDateCourte(date) {
  return formatDate(date, { day: '2-digit', month: '2-digit', year: 'numeric' })
}

export function formatHeure(heure) {
  return heure.replace(':', 'h')
}

export function formatDuree(minutes) {
  return `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, '0')}`
}

// Date locale au format AAAA-MM-JJ, décalée de n jours
export function jourDecale(decalage) {
  const d = new Date()
  d.setDate(d.getDate() + decalage)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function aujourdhui() {
  return jourDecale(0)
}

// Vrai si la séance n'a pas encore commencé
export function estAVenir(date, heure_debut) {
  return new Date(`${date}T${heure_debut}`) > new Date()
}

// Identifiant fourni par le front (ex. RES-LX3K9A)
export function genererId(prefixe) {
  return `${prefixe}-${Date.now().toString(36).toUpperCase()}`
}

// Regroupe une liste par une clé, en gardant l'ordre
export function grouperPar(liste, cle) {
  return liste.reduce((groupes, element) => {
    const k = element[cle]
    ;(groupes[k] ??= []).push(element)
    return groupes
  }, {})
}

export const LIBELLES_TARIF = {
  normal: 'Normal',
  moins_26_ans: 'Moins de 26 ans',
  etudiant: 'Étudiant',
  moins_14_ans: 'Moins de 14 ans',
}

export const LIBELLES_POINTS = {
  film_visionne: 'Film vu',
  avis_publie: 'Avis publié',
  bonus_5_films: 'Bonus 5 films',
  recompense_echangee: 'Récompense échangée',
}
