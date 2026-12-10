import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { connecter, deconnecter, getMoi, inscrire } from '../api/auth'
import { getClient } from '../api/reservations'

// Session de l'utilisateur connecté. Le jeton est gardé dans localStorage
// pour rester connecté après un rafraîchissement ; il est effacé à la déconnexion.
const AuthContext = createContext(null)
const CLE_SESSION = 'cinebooking.jeton'

function lireJeton() {
  try {
    return localStorage.getItem(CLE_SESSION)
  } catch {
    return null
  }
}

function ecrireJeton(jeton) {
  try {
    if (jeton) localStorage.setItem(CLE_SESSION, jeton)
    else localStorage.removeItem(CLE_SESSION)
  } catch {
    // Stockage indisponible (navigation privée) : la session durera le temps de l'onglet
  }
}

export function AuthProvider({ children }) {
  const [jeton, setJeton] = useState(lireJeton)
  const [utilisateur, setUtilisateur] = useState(null)
  const [client, setClient] = useState(null)
  const [pret, setPret] = useState(!lireJeton())

  const ouvrirSession = useCallback((nouveauJeton, nouvelUtilisateur) => {
    ecrireJeton(nouveauJeton)
    setJeton(nouveauJeton)
    setUtilisateur(nouvelUtilisateur)
  }, [])

  const fermerSession = useCallback(() => {
    ecrireJeton(null)
    setJeton(null)
    setUtilisateur(null)
    setClient(null)
  }, [])

  // Au démarrage : on vérifie le jeton enregistré
  useEffect(() => {
    const enregistre = lireJeton()
    if (!enregistre) return
    getMoi(enregistre)
      .then(setUtilisateur)
      .catch(fermerSession)
      .finally(() => setPret(true))
  }, [fermerSession])

  // Fiche Client complète (date de naissance, statut étudiant…) pour un client connecté
  const idClient = utilisateur?.id_client ?? null
  const rechargerClient = useCallback(async () => {
    if (!idClient) return
    try {
      const fiche = await getClient(idClient)
      setClient(fiche)
      setUtilisateur((u) => u && { ...u, prenom: fiche.prenom, nom: fiche.nom, email: fiche.email })
    } catch {
      setClient(null)
    }
  }, [idClient])

  useEffect(() => {
    rechargerClient()
  }, [rechargerClient])

  const connexion = useCallback(
    async (identifiants) => {
      const { utilisateur: u, jeton: j } = await connecter(identifiants)
      ouvrirSession(j, u)
      return u
    },
    [ouvrirSession],
  )

  const inscription = useCallback(
    async (formulaire) => {
      const { client: c, jeton: j } = await inscrire(formulaire)
      ouvrirSession(j, { id_client: c.id_client, email: c.email, role: 'client', prenom: c.prenom, nom: c.nom })
      setClient(c)
      return c
    },
    [ouvrirSession],
  )

  const deconnexion = useCallback(async () => {
    try {
      await deconnecter(jeton)
    } finally {
      fermerSession()
    }
  }, [jeton, fermerSession])

  const valeur = {
    pret,
    utilisateur,
    client,
    idClient,
    estClient: utilisateur?.role === 'client',
    estAdmin: utilisateur?.role === 'admin',
    connexion,
    inscription,
    deconnexion,
    rechargerClient,
  }
  return <AuthContext.Provider value={valeur}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
