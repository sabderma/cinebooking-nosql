import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// Liens du menu selon le rôle : l'admin n'a ni réservations ni fidélité
export function liensCompte(estAdmin) {
  return estAdmin
    ? [['/admin', 'Administration']]
    : [
        ['/compte', 'Mon profil'],
        ['/reservations', 'Mes réservations'],
        ['/fidelite', 'Ma fidélité'],
        ['/avis', 'Mes avis'],
      ]
}

// Menu déroulant « Mon compte » de l'en-tête (ordinateur)
export function MenuCompte() {
  const { utilisateur, estAdmin, deconnexion } = useAuth()
  const [ouvert, setOuvert] = useState(false)
  const navigate = useNavigate()
  const conteneur = useRef(null)

  // Fermeture au clic extérieur ou avec Échap
  useEffect(() => {
    if (!ouvert) return
    const clic = (e) => !conteneur.current?.contains(e.target) && setOuvert(false)
    const touche = (e) => e.key === 'Escape' && setOuvert(false)
    document.addEventListener('mousedown', clic)
    document.addEventListener('keydown', touche)
    return () => {
      document.removeEventListener('mousedown', clic)
      document.removeEventListener('keydown', touche)
    }
  }, [ouvert])

  const seDeconnecter = async () => {
    setOuvert(false)
    await deconnexion()
    navigate('/')
  }

  return (
    <div className="relative" ref={conteneur}>
      <button
        className="flex items-center gap-2 rounded-full border border-salle-bord py-1 pl-1 pr-3 text-sm hover:border-or"
        aria-haspopup="menu"
        aria-expanded={ouvert}
        onClick={() => setOuvert(!ouvert)}
      >
        <span aria-hidden="true" className="flex h-7 w-7 items-center justify-center rounded-full bg-velours text-xs font-bold">
          {utilisateur.prenom[0]}
        </span>
        {estAdmin ? 'Administration' : 'Mon compte'}
        <span aria-hidden="true" className="text-xs text-brume">▾</span>
      </button>
      {ouvert && (
        <div role="menu" className="carte absolute right-0 mt-2 w-60 overflow-hidden py-1 shadow-2xl shadow-black">
          <div className="border-b border-salle-bord px-4 py-3">
            <p className="font-semibold">{utilisateur.prenom} {utilisateur.nom}</p>
            <p className="truncate text-xs text-brume">{utilisateur.email}</p>
          </div>
          {liensCompte(estAdmin).map(([chemin, libelle]) => (
            <Link key={chemin} role="menuitem" to={chemin} className="block px-4 py-2 text-sm hover:bg-white/5 hover:text-or" onClick={() => setOuvert(false)}>
              {libelle}
            </Link>
          ))}
          <button role="menuitem" className="block w-full border-t border-salle-bord px-4 py-2 text-left text-sm text-rose-300 hover:bg-white/5" onClick={seDeconnecter}>
            Se déconnecter
          </button>
        </div>
      )}
    </div>
  )
}
