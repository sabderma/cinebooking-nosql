// Service AvisEtFidelite — http://localhost:8002
import { simuler, appeler, BRANCHE } from './config'
import { donnees, jour } from '../mocks/donnees'
import {
  crediterAvis, erreur, evenementAvisModifie, POINTS_RECOMPENSE, REDUCTION_RECOMPENSE, trouver,
  VALIDITE_RECOMPENSE_JOURS,
} from '../mocks/regles'

function verifierNote(note) {
  if (!Number.isInteger(note) || note < 1 || note > 5) throw erreur(400, 'La note doit être un entier entre 1 et 5')
}

function avisPublie(id_avis) {
  const avis = trouver('avis', 'id_avis', id_avis, 'Avis introuvable')
  if (avis.statut !== 'publie') throw erreur(404, 'Avis introuvable')
  return avis
}

// POST /avis (body : id_avis, id_client, id_film, note 1-5, commentaire)
export async function publierAvis({ id_avis, id_client, id_film, note, commentaire }) {
  if (BRANCHE.avis) return appeler('avis', '/avis', { methode: 'POST', corps: { id_avis, id_client, id_film, note, commentaire } })
  return simuler(() => {
    if (!id_avis) throw erreur(400, "L'identifiant de l'avis est obligatoire")
    if (donnees.avis.some((a) => a.id_avis === id_avis)) throw erreur(400, 'Un avis avec cet identifiant existe déjà')
    trouver('clients', 'id_client', id_client, 'Client introuvable')
    trouver('films', 'id_film', id_film, 'Film introuvable')
    verifierNote(note)
    const doublon = donnees.avis.some((a) => a.id_client === id_client && a.id_film === id_film && a.statut === 'publie')
    if (doublon) throw erreur(400, 'Vous avez déjà publié un avis sur ce film')
    const avis = { id_avis, id_client, id_film, note, commentaire: commentaire ?? '', date_publication: jour(0), statut: 'publie' }
    donnees.avis.push(avis)
    crediterAvis(avis)
    evenementAvisModifie(id_film)
    return avis
  })
}

// POST /avis/{id_avis}/modifier (body {id_client, note?, commentaire?})
export async function modifierAvis(id_avis, { id_client, note, commentaire }) {
  if (BRANCHE.avis) return appeler('avis', `/avis/${id_avis}/modifier`, { methode: 'POST', corps: { id_client, note, commentaire } })
  return simuler(() => {
    const avis = avisPublie(id_avis)
    if (avis.id_client !== id_client) throw erreur(403, "Seul l'auteur peut modifier cet avis")
    if (note === undefined && commentaire === undefined) throw erreur(400, 'Aucun champ à modifier')
    if (note !== undefined) {
      verifierNote(note)
      avis.note = note
    }
    if (commentaire !== undefined) avis.commentaire = commentaire
    evenementAvisModifie(avis.id_film)
    return avis
  })
}

// POST /avis/{id_avis}/supprimer (body {id_client})
export async function supprimerAvis(id_avis, { id_client }) {
  if (BRANCHE.avis) return appeler('avis', `/avis/${id_avis}/supprimer`, { methode: 'POST', corps: { id_client } })
  return simuler(() => {
    const avis = avisPublie(id_avis)
    if (avis.id_client !== id_client) throw erreur(403, "Seul l'auteur peut supprimer cet avis")
    avis.statut = 'supprime'
    evenementAvisModifie(avis.id_film)
    return { id_avis, statut: 'supprime' }
  })
}

// GET /films/{id_film}/avis
export async function getAvisFilm(id_film) {
  if (BRANCHE.avis) return appeler('avis', `/films/${id_film}/avis`)
  return simuler(() => donnees.avis.filter((a) => a.id_film === id_film && a.statut === 'publie'))
}

// GET /films/{id_film}/note-moyenne
export async function getNoteMoyenne(id_film) {
  if (BRANCHE.avis) return appeler('avis', `/films/${id_film}/note-moyenne`)
  return simuler(() => {
    const notes = donnees.avis.filter((a) => a.id_film === id_film && a.statut === 'publie').map((a) => a.note)
    const somme = notes.reduce((s, n) => s + n, 0)
    return { id_film, nombre_avis: notes.length, note_moyenne: notes.length ? Math.round((somme / notes.length) * 100) / 100 : 0 }
  })
}

// GET /films-avisables
export async function getFilmsAvisables() {
  if (BRANCHE.avis) return appeler('avis', '/films-avisables')
  return simuler(() => donnees.films.map(({ id_film, titre, statut }) => ({ id_film, titre, statut })))
}

// GET /fidelite/{id_client}
export async function getFidelite(id_client) {
  // Un client qui n'a encore rien gagne n'a pas de compte cote back (404) : on affiche un compte vide
  if (BRANCHE.avis) return appeler('avis', `/fidelite/${id_client}`).catch((e) => (e.status === 404
    ? { id_client, solde_points: 0, nombre_films_visionnes: 0, nombre_avis_publies: 0, historique_points: [] }
    : Promise.reject(e)))
  return simuler(() => trouver('comptesFidelite', 'id_client', id_client, 'Compte fidélité introuvable'))
}

// POST /recompenses (body {id_client, points_a_echanger:100, cle_idempotence})
export async function echangerPoints({ id_client, points_a_echanger, cle_idempotence }) {
  if (BRANCHE.avis) return appeler('avis', '/recompenses', { methode: 'POST', corps: { id_client, points_a_echanger, cle_idempotence } })
  return simuler(() => {
    const compte = trouver('comptesFidelite', 'id_client', id_client, 'Compte fidélité introuvable')
    if (points_a_echanger !== POINTS_RECOMPENSE) throw erreur(400, `Il faut échanger exactement ${POINTS_RECOMPENSE} points`)
    if (compte.solde_points < POINTS_RECOMPENSE) throw erreur(400, 'Solde de points insuffisant')
    // id_recompense est le seul identifiant créé par le back
    const numero = String(donnees.recompenses.length + 1).padStart(3, '0')
    const recompense = {
      id_recompense: `RCP${numero}`,
      id_client,
      type: 'reduction_5_euros',
      reduction_euros: REDUCTION_RECOMPENSE,
      points_utilises: POINTS_RECOMPENSE,
      date_creation: jour(0),
      date_expiration: jour(VALIDITE_RECOMPENSE_JOURS),
      statut: 'disponible',
    }
    compte.solde_points -= POINTS_RECOMPENSE
    compte.historique_points.push({ type: 'recompense_echangee', points: -POINTS_RECOMPENSE, id_recompense: recompense.id_recompense })
    donnees.recompenses.push(recompense)
    return recompense
  })
}

// GET /recompenses?id_client=
export async function getRecompenses(id_client) {
  if (BRANCHE.avis) return appeler('avis', '/recompenses', { query: { id_client } })
  return simuler(() => donnees.recompenses.filter((r) => r.id_client === id_client))
}

// POST /recompenses/{id}/desactiver (body {motif})
export async function desactiverRecompense(id_recompense, { motif }) {
  if (BRANCHE.avis) return appeler('avis', `/recompenses/${id_recompense}/desactiver`, { methode: 'POST', corps: { motif } })
  return simuler(() => {
    const recompense = trouver('recompenses', 'id_recompense', id_recompense, 'Récompense introuvable')
    if (!motif?.trim()) throw erreur(400, 'Le motif est obligatoire')
    if (recompense.statut !== 'disponible') throw erreur(400, "Seule une récompense disponible peut être désactivée")
    recompense.statut = 'desactivee'
    return recompense
  })
}
