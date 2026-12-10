// Règles métier du faux back et simulation des événements Redis entre services.
import { CLE_INSCRIPTIONS, donnees, jour } from './donnees'

export const POINTS_FILM_VU = 20
export const POINTS_BONUS_5_FILMS = 30
export const POINTS_AVIS = 5
export const POINTS_RECOMPENSE = 100
export const REDUCTION_RECOMPENSE = 5
export const VALIDITE_RECOMPENSE_JOURS = 90

// Délai des événements entre services (le vrai back met à jour l'autre service ~1 s plus tard)
const DELAI_EVENEMENT = 1000

export function plusTard(action) {
  setTimeout(action, DELAI_EVENEMENT)
}

export function erreur(status, detail) {
  return { status, detail }
}

export function arrondi(prix) {
  return Math.round(prix * 100) / 100
}

export function age(date_naissance) {
  const naissance = new Date(date_naissance)
  const aujourdhui = new Date()
  let a = aujourdhui.getFullYear() - naissance.getFullYear()
  const anniversairePasse =
    aujourdhui.getMonth() > naissance.getMonth() ||
    (aujourdhui.getMonth() === naissance.getMonth() && aujourdhui.getDate() >= naissance.getDate())
  return anniversairePasse ? a : a - 1
}

// Catégories de tarif auxquelles le client a droit
export function categoriesAutorisees(client) {
  const a = age(client.date_naissance)
  const categories = ['normal']
  if (a < 26) categories.push('moins_26_ans')
  if (client.statut_etudiant) categories.push('etudiant')
  if (a < 14) categories.push('moins_14_ans')
  return categories
}

export function trouver(collection, champ, valeur, detail) {
  const element = donnees[collection].find((e) => e[champ] === valeur)
  if (!element) throw erreur(404, detail)
  return element
}

export function placesPrises(id_seance) {
  return donnees.reservations
    .filter((r) => r.id_seance === id_seance && r.statut === 'confirmee')
    .flatMap((r) => r.places)
}

// Vérifie le format des places (A1, B12...) par rapport au plan de la salle
export function verifierPlaces(places, salle) {
  if (!Array.isArray(places) || places.length === 0) throw erreur(400, 'Aucune place sélectionnée')
  if (new Set(places).size !== places.length) throw erreur(400, 'Une place est demandée deux fois')
  places.forEach((p) => {
    const rangee = p.charCodeAt(0) - 64
    const numero = Number(p.slice(1))
    if (!/^[A-Z]\d+$/.test(p) || rangee > salle.nombre_rangees || numero < 1 || numero > salle.places_par_rangee) {
      throw erreur(400, `La place ${p} n'existe pas dans cette salle`)
    }
  })
}

export function recompenseUtilisable(r) {
  return r.statut === 'disponible' && r.date_expiration >= jour(0)
}

// --- Événements asynchrones vers le service AvisEtFidelite ---

function compte(id_client) {
  return donnees.comptesFidelite.find((c) => c.id_client === id_client)
}

export function evenementClientCree(id_client) {
  plusTard(() => {
    if (compte(id_client)) return
    donnees.comptesFidelite.push({
      id_client, solde_points: 0, nombre_films_visionnes: 0, nombre_avis_publies: 0, historique_points: [],
    })
  })
}

// +20 points par film vu, +30 tous les 5 films
export function evenementPresenceValidee(reservation) {
  plusTard(() => {
    const c = compte(reservation.id_client)
    if (!c) return
    const seance = donnees.seances.find((s) => s.id_seance === reservation.id_seance)
    c.solde_points += POINTS_FILM_VU
    c.nombre_films_visionnes += 1
    c.historique_points.push({
      type: 'film_visionne', points: POINTS_FILM_VU, id_reservation: reservation.id_reservation, id_film: seance?.id_film,
    })
    if (c.nombre_films_visionnes % 5 === 0) {
      c.solde_points += POINTS_BONUS_5_FILMS
      c.historique_points.push({ type: 'bonus_5_films', points: POINTS_BONUS_5_FILMS })
    }
  })
}

// +5 points par avis, une seule fois par film
export function crediterAvis(avis) {
  const c = compte(avis.id_client)
  if (!c) return
  const dejaCredite = c.historique_points.some((h) => h.type === 'avis_publie' && h.id_film === avis.id_film)
  if (dejaCredite) return
  c.solde_points += POINTS_AVIS
  c.nombre_avis_publies += 1
  c.historique_points.push({ type: 'avis_publie', points: POINTS_AVIS, id_avis: avis.id_avis, id_film: avis.id_film })
}

export function evenementRecompenseUtilisee(id_recompense) {
  plusTard(() => {
    const r = donnees.recompenses.find((x) => x.id_recompense === id_recompense)
    if (r) r.statut = 'utilisee'
  })
}

// --- Événement vers le service StatistiquesFilms ---

export function evenementAvisModifie(id_film) {
  plusTard(() => {
    const film = donnees.films.find((f) => f.id_film === id_film)
    const notes = donnees.avis.filter((a) => a.id_film === id_film && a.statut === 'publie').map((a) => a.note)
    donnees.evaluations = donnees.evaluations.filter((e) => e.id_film !== id_film)
    if (!notes.length || !film) return
    const somme_notes = notes.reduce((s, n) => s + n, 0)
    donnees.evaluations.push({
      id_film, titre: film.titre, somme_notes, nombre_avis: notes.length, note_moyenne: arrondi(somme_notes / notes.length),
    })
  })
}

// --- Authentification ---

export const EMAIL_VALIDE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const LONGUEUR_MIN_MOT_DE_PASSE = 8

// Empreinte simplifiée du mot de passe (le vrai back devra utiliser bcrypt ou argon2)
export function empreinte(motDePasse) {
  let h = 0x811c9dc5
  for (const c of `cinebooking:${motDePasse}`) {
    h ^= c.codePointAt(0)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(16).padStart(8, '0')
}

// Adresse e-mail déjà prise par un client ou par un compte admin
export function emailUtilise(email, sauf_id_client = null) {
  const e = email.trim().toLowerCase()
  return (
    donnees.clients.some((c) => c.email.toLowerCase() === e && c.id_client !== sauf_id_client) ||
    donnees.comptes.some((c) => c.email?.toLowerCase() === e)
  )
}

export function memoriserInscription(client, compte) {
  try {
    const liste = JSON.parse(localStorage.getItem(CLE_INSCRIPTIONS) ?? '[]')
    localStorage.setItem(CLE_INSCRIPTIONS, JSON.stringify([...liste, { client, compte }]))
  } catch {
    // Stockage indisponible : le compte ne durera que le temps de la visite
  }
}
