import { useCallback, useEffect, useRef, useState } from 'react'

// Délai après lequel on recharge une seconde fois : le vrai back propage
// certains changements entre services via Redis (≈ 1 s plus tard).
const DELAI_RAFRAICHISSEMENT = 1300

// Charge des données via une fonction de src/api/ et gère chargement / erreur.
// `recharger()` relance le chargement, `rechargerApresEvenement()` recharge tout de suite puis 1,3 s plus tard.
export function useDonnees(chargeur, dependances = []) {
  const [donnees, setDonnees] = useState(null)
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState(null)
  const chargeurRef = useRef(chargeur)
  chargeurRef.current = chargeur
  const minuteur = useRef(null)

  const recharger = useCallback(async (silencieux = false) => {
    if (!silencieux) setChargement(true)
    try {
      setDonnees(await chargeurRef.current())
      setErreur(null)
    } catch (e) {
      setErreur(e?.detail ?? 'Erreur inattendue')
    } finally {
      setChargement(false)
    }
  }, [])

  const rechargerApresEvenement = useCallback(() => {
    recharger(true)
    clearTimeout(minuteur.current)
    minuteur.current = setTimeout(() => recharger(true), DELAI_RAFRAICHISSEMENT)
  }, [recharger])

  // Nouvelles dépendances (ex. changement de client) : on repart de zéro
  useEffect(() => {
    setDonnees(null)
    recharger()
  }, dependances)

  useEffect(() => () => clearTimeout(minuteur.current), [])

  return { donnees, chargement, erreur, recharger, rechargerApresEvenement }
}
