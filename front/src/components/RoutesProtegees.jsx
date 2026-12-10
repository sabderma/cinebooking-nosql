import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Chargement } from './Etats'
import AccesRefuse from '../pages/AccesRefuse'

// Garde de route : visiteur → Connexion (puis retour à la page demandée), mauvais rôle → Accès refusé
function Garde({ role }) {
  const { pret, utilisateur } = useAuth()
  const location = useLocation()
  if (!pret) return <Chargement />
  if (!utilisateur) return <Navigate to="/connexion" replace state={{ depuis: location }} />
  if (utilisateur.role !== role) return <AccesRefuse />
  return <Outlet />
}

export function RouteClient() {
  return <Garde role="client" />
}

export function RouteAdmin() {
  return <Garde role="admin" />
}
