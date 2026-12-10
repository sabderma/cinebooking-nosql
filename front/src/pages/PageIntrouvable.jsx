import { Link } from 'react-router-dom'
import { EtatVide } from '../components/Etats'

export default function PageIntrouvable() {
  return (
    <EtatVide titre="Cette page n'est pas à l'affiche">
      <Link to="/" className="btn-or mt-3">Retour à l'accueil</Link>
    </EtatVide>
  )
}
