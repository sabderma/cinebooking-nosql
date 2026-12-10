import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { liensCompte, MenuCompte } from './MenuCompte'

function classeLien({ isActive }) {
  return `rounded-md px-3 py-2 text-sm font-medium transition ${isActive ? 'text-or' : 'text-ecran/80 hover:text-ecran'}`
}

export function Entete() {
  const { utilisateur, estAdmin, deconnexion } = useAuth()
  const [menuOuvert, setMenuOuvert] = useState(false)
  const navigate = useNavigate()
  const fermer = () => setMenuOuvert(false)

  // Fidélité reste visible des visiteurs (ils seront invités à se connecter), pas de l'admin
  const liens = [['/', 'Accueil'], ['/films', 'Films'], ['/classement', 'Classement'], ...(estAdmin ? [] : [['/fidelite', 'Fidélité']])]

  const seDeconnecter = async () => {
    fermer()
    await deconnexion()
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-30 border-b border-salle-bord bg-salle/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link to="/" className="flex items-center gap-2" onClick={fermer}>
          <img src="/favicon.svg" alt="" className="h-8 w-8" />
          <span className="font-titre text-2xl tracking-wider">Ciné<span className="text-or">Booking</span></span>
        </Link>

        <nav className="hidden items-center md:flex" aria-label="Navigation principale">
          {liens.map(([chemin, libelle]) => (
            <NavLink key={chemin} to={chemin} end={chemin === '/'} className={classeLien}>{libelle}</NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {utilisateur ? (
            <MenuCompte />
          ) : (
            <>
              <Link to="/connexion" className="btn-discret">Connexion</Link>
              <Link to="/inscription" className="btn-or">Créer un compte</Link>
            </>
          )}
        </div>

        <button className="btn-discret md:hidden" aria-expanded={menuOuvert} aria-label="Menu" onClick={() => setMenuOuvert(!menuOuvert)}>
          {menuOuvert ? '✕' : '☰'}
        </button>
      </div>

      {menuOuvert && (
        <nav className="flex flex-col border-t border-salle-bord px-4 py-3 md:hidden" aria-label="Navigation mobile">
          {liens.map(([chemin, libelle]) => (
            <NavLink key={chemin} to={chemin} end={chemin === '/'} className={classeLien} onClick={fermer}>{libelle}</NavLink>
          ))}
          <div className="mt-2 border-t border-salle-bord pt-2">
            {utilisateur ? (
              <>
                <p className="px-3 py-2 text-xs uppercase tracking-wider text-brume">{utilisateur.prenom} {utilisateur.nom}</p>
                {liensCompte(estAdmin).map(([chemin, libelle]) => (
                  <NavLink key={chemin} to={chemin} className={classeLien} onClick={fermer}>{libelle}</NavLink>
                ))}
                <button className="block px-3 py-2 text-sm text-rose-300" onClick={seDeconnecter}>Se déconnecter</button>
              </>
            ) : (
              <div className="flex gap-2 pt-1">
                <Link to="/connexion" className="btn-discret flex-1" onClick={fermer}>Connexion</Link>
                <Link to="/inscription" className="btn-or flex-1" onClick={fermer}>Créer un compte</Link>
              </div>
            )}
          </div>
        </nav>
      )}
    </header>
  )
}
