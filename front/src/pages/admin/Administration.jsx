import { NavLink, Outlet } from 'react-router-dom'
import { EnTetePage } from '../../components/EnTetePage'

const ONGLETS = [
  ['', 'Films'],
  ['salles', 'Salles'],
  ['seances', 'Séances'],
  ['tarifs', 'Tarifs'],
  ['caisse', 'Caisse'],
  ['recompenses', 'Récompenses'],
]

// Mise en page de l'espace Administration : onglets + écran choisi
export default function Administration() {
  return (
    <div>
      <EnTetePage titre="Administration" sousTitre="Programmation, salles, tarifs et caisse" />
      <nav className="mb-8 flex gap-1 overflow-x-auto border-b border-salle-bord" aria-label="Administration">
        {ONGLETS.map(([chemin, libelle]) => (
          <NavLink
            key={chemin}
            to={`/admin${chemin ? `/${chemin}` : ''}`}
            end
            className={({ isActive }) =>
              `whitespace-nowrap border-b-2 px-4 py-2 text-sm font-medium transition ${
                isActive ? 'border-or text-or' : 'border-transparent text-brume hover:text-ecran'
              }`
            }
          >
            {libelle}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </div>
  )
}
