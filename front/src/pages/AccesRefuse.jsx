import { Link } from 'react-router-dom'
import { EtatVide } from '../components/Etats'

export default function AccesRefuse() {
  return (
    <EtatVide titre="Accès refusé">
      <p>Votre compte ne permet pas d'accéder à cette page.</p>
      <Link to="/" className="btn-or mt-4">Retour à l'accueil</Link>
    </EtatVide>
  )
}
