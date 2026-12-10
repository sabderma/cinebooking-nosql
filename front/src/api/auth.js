// Authentification — routes À CRÉER côté back (voir CLAUDE.md, « Routes à créer côté back »).
// Prévues dans le service ClientsEtReservations : http://localhost:8003
// Les mots de passe ne sont jamais renvoyés.
import { simuler, appeler, BRANCHE } from './config'
import { donnees, jour } from '../mocks/donnees'
import {
  EMAIL_VALIDE, emailUtilise, empreinte, erreur, evenementClientCree, LONGUEUR_MIN_MOT_DE_PASSE, memoriserInscription,
} from '../mocks/regles'

const IDENTIFIANTS_INCORRECTS = 'Adresse e-mail ou mot de passe incorrect'
const SESSION_INVALIDE = 'Session expirée, veuillez vous reconnecter'

// Compte interne → utilisateur renvoyé au front (sans empreinte du mot de passe)
function versUtilisateur(compte) {
  if (compte.role === 'admin') {
    return { id_client: null, email: compte.email, role: 'admin', prenom: compte.prenom, nom: compte.nom }
  }
  const client = donnees.clients.find((c) => c.id_client === compte.id_client)
  return { id_client: client.id_client, email: client.email, role: 'client', prenom: client.prenom, nom: client.nom }
}

// Jeton simulé : contient l'identifiant du compte (le vrai back utilisera un JWT signé)
function creerJeton(compte) {
  return `cb.${btoa(compte.id_compte)}.${Math.random().toString(36).slice(2)}`
}

function compteDuJeton(jeton) {
  if (!jeton || donnees.jetonsRevoques.includes(jeton)) throw erreur(401, SESSION_INVALIDE)
  let id_compte
  try {
    id_compte = atob(jeton.split('.')[1] ?? '')
  } catch {
    throw erreur(401, SESSION_INVALIDE)
  }
  const compte = donnees.comptes.find((c) => c.id_compte === id_compte)
  if (!compte) throw erreur(401, SESSION_INVALIDE)
  return compte
}

// POST /auth/inscription
// body {prenom, nom, email, date_naissance, statut_etudiant, mot_de_passe} → {client, jeton}
export async function inscrire({ prenom, nom, email, date_naissance, statut_etudiant, mot_de_passe }) {
  if (BRANCHE.auth) return appeler('reservations', '/auth/inscription', { methode: 'POST', corps: { prenom, nom, email, date_naissance, statut_etudiant, mot_de_passe } })  
  return simuler(() => {
    if (!prenom?.trim() || !nom?.trim() || !date_naissance) throw erreur(400, 'Tous les champs sont obligatoires')
    if (!EMAIL_VALIDE.test(email ?? '')) throw erreur(400, 'Adresse e-mail invalide')
    if (date_naissance > jour(0)) throw erreur(400, 'Date de naissance invalide')
    if ((mot_de_passe ?? '').length < LONGUEUR_MIN_MOT_DE_PASSE) {
      throw erreur(400, `Le mot de passe doit contenir au moins ${LONGUEUR_MIN_MOT_DE_PASSE} caractères`)
    }
    if (emailUtilise(email)) throw erreur(400, 'Un compte existe déjà avec cette adresse e-mail')

    // id_client est créé par le back lors de l'inscription
    const numero = String(donnees.clients.length + 1).padStart(3, '0')
    const client = {
      id_client: `CLI${numero}`, prenom: prenom.trim(), nom: nom.trim(), email: email.trim().toLowerCase(),
      date_naissance, statut_etudiant: !!statut_etudiant, date_creation: jour(0),
    }
    const compte = {
      id_compte: `CPT${numero}`, role: 'client', id_client: client.id_client, empreinte_mot_de_passe: empreinte(mot_de_passe),
    }
    donnees.clients.push(client)
    donnees.comptes.push(compte)
    memoriserInscription(client, compte)
    evenementClientCree(client.id_client)
    return { client, jeton: creerJeton(compte) }
  })
}

// POST /auth/connexion  body {email, mot_de_passe} → {utilisateur, jeton}
export async function connecter({ email, mot_de_passe }) {
  if (BRANCHE.auth) return appeler('reservations', '/auth/connexion', { methode: 'POST', corps: { email, mot_de_passe } })
  return simuler(() => {
    const e = (email ?? '').trim().toLowerCase()
    const compte = donnees.comptes.find((c) => versUtilisateur(c).email.toLowerCase() === e)
    if (!compte || compte.empreinte_mot_de_passe !== empreinte(mot_de_passe ?? '')) throw erreur(401, IDENTIFIANTS_INCORRECTS)
    return { utilisateur: versUtilisateur(compte), jeton: creerJeton(compte) }
  })
}

// POST /auth/deconnexion  (en-tête Authorization: Bearer <jeton>) → {ok:true}
export async function deconnecter(jeton) {
  if (BRANCHE.auth) return appeler('reservations', '/auth/deconnexion', { methode: 'POST', jeton })
  return simuler(() => {
    compteDuJeton(jeton)
    donnees.jetonsRevoques.push(jeton)
    return { ok: true }
  })
}

// GET /auth/moi  (en-tête Authorization: Bearer <jeton>) → utilisateur
export async function getMoi(jeton) {
  if (BRANCHE.auth) return appeler('reservations', '/auth/moi', { jeton })
  return simuler(() => versUtilisateur(compteDuJeton(jeton)))
}
