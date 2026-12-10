// Service ClientsEtReservations — http://localhost:8003
import { simuler, appeler, BRANCHE } from './config'
import { donnees, jour } from '../mocks/donnees'
import {
  arrondi, categoriesAutorisees, EMAIL_VALIDE, emailUtilise, erreur, evenementPresenceValidee,
  evenementRecompenseUtilisee, placesPrises, recompenseUtilisable, REDUCTION_RECOMPENSE, trouver, verifierPlaces,
} from '../mocks/regles'

const CATEGORIES = ['normal', 'moins_26_ans', 'etudiant', 'moins_14_ans']

// POST /clients/{id_client}/modifier (body {prenom?, nom?, email?, statut_etudiant?})
export async function modifierClient(id_client, modifications) {
  if (BRANCHE.reservations) return appeler('reservations', `/clients/${id_client}/modifier`, { methode: 'POST', corps: modifications })
  return simuler(() => {
    const client = trouver('clients', 'id_client', id_client, 'Client introuvable')
    const autorises = ['prenom', 'nom', 'email', 'statut_etudiant']
    const champs = Object.keys(modifications).filter((c) => autorises.includes(c))
    if (!champs.length) throw erreur(400, 'Aucun champ à modifier')
    if ('email' in modifications) {
      if (!EMAIL_VALIDE.test(modifications.email)) throw erreur(400, 'Adresse e-mail invalide')
      if (emailUtilise(modifications.email, id_client)) throw erreur(400, 'Cette adresse e-mail est déjà utilisée')
    }
    champs.forEach((c) => (client[c] = modifications[c]))
    return client
  })
}

// GET /clients/{id_client}
export async function getClient(id_client) {
  if (BRANCHE.reservations) return appeler('reservations', `/clients/${id_client}`)
  return simuler(() => trouver('clients', 'id_client', id_client, 'Client introuvable'))
}

// POST /tarifs (body {id_seance, tarifs:{normal, moins_26_ans, etudiant, moins_14_ans}})
export async function definirTarifs({ id_seance, tarifs }) {
  if (BRANCHE.reservations) return appeler('reservations', '/tarifs', { methode: 'POST', corps: { id_seance, tarifs } })
  return simuler(() => {
    trouver('seances', 'id_seance', id_seance, 'Séance introuvable')
    CATEGORIES.forEach((c) => {
      if (typeof tarifs?.[c] !== 'number' || tarifs[c] < 0) throw erreur(400, `Tarif « ${c} » invalide`)
    })
    donnees.tarifs[id_seance] = { ...tarifs }
    return { id_seance, tarifs: donnees.tarifs[id_seance] }
  })
}

// GET /seances-reservables
export async function getSeancesReservables() {
  if (BRANCHE.reservations) return appeler('reservations', '/seances-reservables').then((liste) => liste.filter((s) => s.date >= jour(0)))
  return simuler(() =>
    donnees.seances
      .filter((s) => s.date >= jour(0))
      .map((s) => {
        const film = donnees.films.find((f) => f.id_film === s.id_film)
        const salle = donnees.salles.find((x) => x.id_salle === s.id_salle)
        return {
          id_seance: s.id_seance,
          film: { id_film: film.id_film, titre: film.titre },
          salle: { id_salle: salle.id_salle, nom: salle.nom, nombre_places: salle.nombre_places },
          date: s.date,
          heure_debut: s.heure_debut,
          version: s.version,
          format: s.format,
          statut: s.statut,
        }
      }),
  )
}

// GET /seances/{id_seance}/places-disponibles
export async function getPlacesDisponibles(id_seance) {
  if (BRANCHE.reservations) return appeler('reservations', `/seances/${id_seance}/places-disponibles`)
  return simuler(() => {
    const seance = trouver('seances', 'id_seance', id_seance, 'Séance introuvable')
    const salle = trouver('salles', 'id_salle', seance.id_salle, 'Salle introuvable')
    const prises = placesPrises(id_seance)
    return {
      id_seance,
      nombre_places: salle.nombre_places,
      places_prises: prises,
      places_disponibles: salle.nombre_places - prises.length,
    }
  })
}

// Vérifications communes au calcul du prix et à la réservation
function preparerPrix(id_client, id_seance, places, categorie_tarif) {
  const client = trouver('clients', 'id_client', id_client, 'Client introuvable')
  const seance = trouver('seances', 'id_seance', id_seance, 'Séance introuvable')
  if (seance.statut === 'annulee') throw erreur(400, "Cette séance est annulée, elle n'est pas réservable")
  const salle = trouver('salles', 'id_salle', seance.id_salle, 'Salle introuvable')
  verifierPlaces(places, salle)
  const prises = placesPrises(id_seance)
  const dejaPrises = places.filter((p) => prises.includes(p))
  if (dejaPrises.length) throw erreur(400, `Place(s) déjà prise(s) : ${dejaPrises.join(', ')}`)
  const grille = donnees.tarifs[id_seance]
  if (!grille) throw erreur(404, "Les tarifs de cette séance ne sont pas encore définis")
  const autorisees = categoriesAutorisees(client)
  let categorie = categorie_tarif
  if (!categorie) {
    // Sans catégorie demandée : la moins chère à laquelle le client a droit
    categorie = autorisees.reduce((meilleure, c) => (grille[c] < grille[meilleure] ? c : meilleure), 'normal')
  }
  if (!CATEGORIES.includes(categorie)) throw erreur(400, 'Catégorie de tarif inconnue')
  if (!autorisees.includes(categorie)) throw erreur(400, `Le tarif « ${categorie} » n'est pas autorisé pour ce client`)
  const prix_unitaire = grille[categorie]
  return { categorie_tarif: categorie, prix_unitaire, nombre_places: places.length, prix_total: arrondi(prix_unitaire * places.length) }
}

// GET /reservations/calculer-prix?id_client=&id_seance=&places=B5&places=B6&categorie_tarif=
export async function calculerPrix({ id_client, id_seance, places, categorie_tarif }) {
  if (BRANCHE.reservations) return appeler('reservations', '/reservations/calculer-prix', { query: { id_client, id_seance, places, categorie_tarif } })
  return simuler(() => preparerPrix(id_client, id_seance, places, categorie_tarif))
}

// POST /reservations (body : id_reservation, id_client, id_seance, places[], categorie_tarif)
export async function creerReservation({ id_reservation, id_client, id_seance, places, categorie_tarif }) {
  if (BRANCHE.reservations) return appeler('reservations', '/reservations', { methode: 'POST', corps: { id_reservation, id_client, id_seance, places, categorie_tarif } })
  return simuler(() => {
    if (!id_reservation) throw erreur(400, "L'identifiant de réservation est obligatoire")
    if (donnees.reservations.some((r) => r.id_reservation === id_reservation)) {
      throw erreur(400, 'Une réservation avec cet identifiant existe déjà')
    }
    const prix = preparerPrix(id_client, id_seance, places, categorie_tarif)
    const reservation = {
      id_reservation, id_client, id_seance, places: [...places], ...prix, date_reservation: jour(0),
      recompense_utilisee: null, statut: 'confirmee', presence_validee: false,
    }
    donnees.reservations.push(reservation)
    return reservation
  })
}

// GET /reservations?id_client=
export async function getReservations(id_client) {
  if (BRANCHE.reservations) return appeler('reservations', '/reservations', { query: { id_client } })
  return simuler(() => {
    trouver('clients', 'id_client', id_client, 'Client introuvable')
    return donnees.reservations.filter((r) => r.id_client === id_client)
  })
}

// POST /reservations/{id}/annuler (body {id_client, motif})
export async function annulerReservation(id_reservation, { id_client, motif }) {
  if (BRANCHE.reservations) return appeler('reservations', `/reservations/${id_reservation}/annuler`, { methode: 'POST', corps: { id_client, motif } })
  return simuler(() => {
    const reservation = trouver('reservations', 'id_reservation', id_reservation, 'Réservation introuvable')
    if (reservation.id_client !== id_client) throw erreur(403, "Cette réservation n'appartient pas à ce client")
    if (!motif?.trim()) throw erreur(400, 'Le motif est obligatoire')
    if (reservation.statut === 'annulee') throw erreur(400, 'Cette réservation est déjà annulée')
    if (reservation.presence_validee) throw erreur(400, 'La présence a déjà été validée, annulation impossible')
    reservation.statut = 'annulee'
    return reservation
  })
}

// POST /reservations/{id}/valider-presence
export async function validerPresence(id_reservation) {
  if (BRANCHE.reservations) return appeler('reservations', `/reservations/${id_reservation}/valider-presence`, { methode: 'POST' })
  return simuler(() => {
    const reservation = trouver('reservations', 'id_reservation', id_reservation, 'Réservation introuvable')
    if (reservation.statut === 'annulee') throw erreur(400, 'Cette réservation est annulée')
    if (reservation.presence_validee) throw erreur(400, 'La présence est déjà validée')
    reservation.presence_validee = true
    evenementPresenceValidee(reservation)
    return { id_reservation, presence_validee: true }
  })
}

// POST /reservations/{id}/appliquer-recompense (body {id_client, id_recompense})
export async function appliquerRecompense(id_reservation, { id_client, id_recompense }) {
  if (BRANCHE.reservations) return appeler('reservations', `/reservations/${id_reservation}/appliquer-recompense`, { methode: 'POST', corps: { id_client, id_recompense } })
  return simuler(() => {
    const reservation = trouver('reservations', 'id_reservation', id_reservation, 'Réservation introuvable')
    if (reservation.id_client !== id_client) throw erreur(403, "Cette réservation n'appartient pas à ce client")
    if (reservation.statut !== 'confirmee') throw erreur(400, 'Cette réservation est annulée')
    if (reservation.categorie_tarif !== 'normal') throw erreur(400, 'Une récompense ne s\'applique qu\'au tarif normal')
    if (reservation.recompense_utilisee) throw erreur(400, 'Une récompense est déjà appliquée à cette réservation')
    const recompense = trouver('recompenses', 'id_recompense', id_recompense, 'Récompense introuvable')
    if (recompense.id_client !== id_client) throw erreur(403, "Cette récompense n'appartient pas à ce client")
    if (!recompenseUtilisable(recompense)) throw erreur(400, "Cette récompense n'est plus utilisable")
    reservation.prix_total = arrondi(Math.max(0, reservation.prix_total - REDUCTION_RECOMPENSE))
    reservation.recompense_utilisee = id_recompense
    evenementRecompenseUtilisee(id_recompense)
    return reservation
  })
}

// GET /recompenses-utilisables?id_client=
export async function getRecompensesUtilisables(id_client) {
  if (BRANCHE.reservations) return appeler('reservations', '/recompenses-utilisables', { query: { id_client } })
  return simuler(() => {
    const dejaAppliquees = donnees.reservations.map((r) => r.recompense_utilisee).filter(Boolean)
    return donnees.recompenses
      .filter((r) => r.id_client === id_client && recompenseUtilisable(r) && !dejaAppliquees.includes(r.id_recompense))
      .map(({ id_recompense, reduction_euros, date_expiration, statut }) => ({
        id_recompense, id_client, reduction_euros, date_expiration, statut,
      }))
  })
}
