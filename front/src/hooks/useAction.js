import { useCallback, useState } from 'react'

// Exécute une action (appel à src/api/) en gérant : en cours, erreur (detail du back), succès.
export function useAction() {
  const [enCours, setEnCours] = useState(false)
  const [erreur, setErreur] = useState(null)
  const [succes, setSucces] = useState(null)

  const executer = useCallback(async (action, messageSucces) => {
    setEnCours(true)
    setErreur(null)
    setSucces(null)
    try {
      const resultat = await action()
      if (messageSucces) setSucces(typeof messageSucces === 'function' ? messageSucces(resultat) : messageSucces)
      return resultat
    } catch (e) {
      setErreur(e?.detail ?? 'Erreur inattendue')
      return undefined
    } finally {
      setEnCours(false)
    }
  }, [])

  const reinitialiser = useCallback(() => {
    setErreur(null)
    setSucces(null)
  }, [])

  return { executer, enCours, erreur, succes, reinitialiser }
}
