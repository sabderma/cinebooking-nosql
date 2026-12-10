// Service FilmsEtSeances — http://localhost:8001
import { simuler, appeler, BRANCHE } from './config'
import { donnees } from '../mocks/donnees'
import { erreur, trouver } from '../mocks/regles'

const CHAMPS_FILM = [
  'id_film', 'titre', 'description', 'realisateur', 'pays', 'annee_sortie', 'genres', 'duree_minutes',
  'langue_originale', 'versions_disponibles', 'acteurs', 'age_minimum', 'affiche_url',
]

// GET /films?statut=a_l_affiche (statut facultatif)
export async function getFilms(statut) {
  if (BRANCHE.films) return appeler('films', '/films', { query: { statut } })
  return simuler(() => donnees.films.filter((f) => !statut || f.statut === statut))
}

// GET /films/{id_film}
export async function getFilm(id_film) {
  if (BRANCHE.films) return appeler('films', `/films/${id_film}`)
  return simuler(() => trouver('films', 'id_film', id_film, 'Film introuvable'))
}

// POST /films (body Film)
export async function creerFilm(film) {
  if (BRANCHE.films) return appeler('films', '/films', { methode: 'POST', corps: film })
  return simuler(() => {
    if (!film.id_film || !film.titre) throw erreur(400, "L'identifiant et le titre sont obligatoires")
    if (donnees.films.some((f) => f.id_film === film.id_film)) throw erreur(400, 'Un film avec cet identifiant existe déjà')
    const nouveau = { statut: 'a_l_affiche' }
    CHAMPS_FILM.forEach((c) => (nouveau[c] = film[c]))
    if (film.statut) nouveau.statut = film.statut
    donnees.films.push(nouveau)
    return nouveau
  })
}

// POST /films/{id_film}/modifier (body : seulement les champs à changer)
export async function modifierFilm(id_film, modifications) {
  if (BRANCHE.films) return appeler('films', `/films/${id_film}/modifier`, { methode: 'POST', corps: modifications })
  return simuler(() => {
    const film = trouver('films', 'id_film', id_film, 'Film introuvable')
    const champs = Object.keys(modifications)
    if (!champs.length) throw erreur(400, 'Aucun champ à modifier')
    if (champs.includes('id_film')) throw erreur(400, "L'identifiant d'un film ne peut pas être modifié")
    Object.assign(film, modifications)
    return film
  })
}

// POST /films/{id_film}/retirer
export async function retirerFilm(id_film) {
  if (BRANCHE.films) return appeler('films', `/films/${id_film}/retirer`, { methode: 'POST' })
  return simuler(() => {
    const film = trouver('films', 'id_film', id_film, 'Film introuvable')
    if (film.statut === 'retire') throw erreur(400, 'Ce film est déjà retiré')
    film.statut = 'retire'
    return { id_film, statut: 'retire' }
  })
}

// GET /salles
export async function getSalles() {
  if (BRANCHE.films) return appeler('films', '/salles')
  return simuler(() => donnees.salles)
}

// POST /salles (body Salle)
export async function creerSalle(salle) {
  if (BRANCHE.films) return appeler('films', '/salles', { methode: 'POST', corps: salle })
  return simuler(() => {
    if (!salle.id_salle || !salle.nom) throw erreur(400, "L'identifiant et le nom sont obligatoires")
    if (donnees.salles.some((s) => s.id_salle === salle.id_salle)) throw erreur(400, 'Une salle avec cet identifiant existe déjà')
    if (salle.nombre_rangees < 1 || salle.nombre_rangees > 26 || salle.places_par_rangee < 1) {
      throw erreur(400, 'Dimensions invalides (1 à 26 rangées, au moins 1 place par rangée)')
    }
    if (salle.nombre_places !== salle.nombre_rangees * salle.places_par_rangee) {
      throw erreur(400, 'nombre_places doit être égal à nombre_rangees × places_par_rangee')
    }
    donnees.salles.push({ ...salle })
    return salle
  })
}

// GET /seances?id_film=&date=&version= (filtres facultatifs)
export async function getSeances({ id_film, date, version } = {}) {
  if (BRANCHE.films) return appeler('films', '/seances', { query: { id_film, date, version } })
  return simuler(() =>
    donnees.seances.filter(
      (s) => (!id_film || s.id_film === id_film) && (!date || s.date === date) && (!version || s.version === version),
    ),
  )
}

// POST /seances (body : id_seance, id_film, id_salle, date, heure_debut, version, format)
export async function creerSeance(seance) {
  if (BRANCHE.films) return appeler('films', '/seances', { methode: 'POST', corps: seance })
  return simuler(() => {
    const { id_seance, id_film, id_salle, date, heure_debut, version, format } = seance
    if (!id_seance || !date || !heure_debut) throw erreur(400, "L'identifiant, la date et l'heure sont obligatoires")
    if (donnees.seances.some((s) => s.id_seance === id_seance)) throw erreur(400, 'Une séance avec cet identifiant existe déjà')
    const film = trouver('films', 'id_film', id_film, 'Film introuvable')
    trouver('salles', 'id_salle', id_salle, 'Salle introuvable')
    if (film.statut !== 'a_l_affiche') throw erreur(400, "Ce film n'est plus à l'affiche")
    if (!film.versions_disponibles.includes(version)) throw erreur(400, `La version ${version} n'est pas disponible pour ce film`)
    const conflit = donnees.seances.some(
      (s) => s.id_salle === id_salle && s.date === date && s.heure_debut === heure_debut && s.statut === 'programmee',
    )
    if (conflit) throw erreur(400, 'Cette salle a déjà une séance à cette date et à cette heure')
    const nouvelle = { id_seance, id_film, id_salle, date, heure_debut, version, format, statut: 'programmee' }
    donnees.seances.push(nouvelle)
    return nouvelle
  })
}

// POST /seances/{id_seance}/modifier (body {date?, heure_debut?})
export async function modifierSeance(id_seance, { date, heure_debut }) {
  if (BRANCHE.films) return appeler('films', `/seances/${id_seance}/modifier`, { methode: 'POST', corps: { date, heure_debut } })
  return simuler(() => {
    const seance = trouver('seances', 'id_seance', id_seance, 'Séance introuvable')
    if (seance.statut === 'annulee') throw erreur(400, 'Une séance annulée ne peut pas être modifiée')
    if (!date && !heure_debut) throw erreur(400, 'Aucun champ à modifier')
    if (date) seance.date = date
    if (heure_debut) seance.heure_debut = heure_debut
    return seance
  })
}

// POST /seances/{id_seance}/annuler (body {motif})
export async function annulerSeance(id_seance, { motif }) {
  if (BRANCHE.films) return appeler('films', `/seances/${id_seance}/annuler`, { methode: 'POST', corps: { motif } })
  return simuler(() => {
    const seance = trouver('seances', 'id_seance', id_seance, 'Séance introuvable')
    if (!motif?.trim()) throw erreur(400, 'Le motif est obligatoire')
    if (seance.statut === 'annulee') throw erreur(400, 'Cette séance est déjà annulée')
    seance.statut = 'annulee'
    return { id_seance, statut: 'annulee', motif }
  })
}
