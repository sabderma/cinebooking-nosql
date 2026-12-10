import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useAction } from '../hooks/useAction'
import { EnTetePage } from '../components/EnTetePage'
import { RetourAction } from '../components/Etats'
import { Champ } from '../components/Champ'

// Page demandée avant la redirection vers la connexion (sinon page d'accueil du rôle)
export function destinationApresConnexion(depuis, role) {
  if (depuis?.pathname) return `${depuis.pathname}${depuis.search ?? ''}`
  return role === 'admin' ? '/admin' : '/'
}

export default function Connexion() {
  const { utilisateur, connexion } = useAuth()
  const { state } = useLocation()
  const navigate = useNavigate()
  const action = useAction()
  const [email, setEmail] = useState('')
  const [motDePasse, setMotDePasse] = useState('')

  // Déjà connecté en arrivant sur la page : rien à faire ici
  const [dejaConnecte] = useState(!!utilisateur)
  if (dejaConnecte) return <Navigate to="/" replace />

  const envoyer = async (e) => {
    e.preventDefault()
    const u = await action.executer(() => connexion({ email, mot_de_passe: motDePasse }))
    if (u) navigate(destinationApresConnexion(state?.depuis, u.role), { replace: true })
  }

  return (
    <div className="mx-auto max-w-md">
      <EnTetePage titre="Connexion" sousTitre={state?.depuis ? 'Connectez-vous pour continuer' : 'Heureux de vous revoir'} />
      <form className="carte space-y-4 p-6" onSubmit={envoyer}>
        <Champ libelle="Adresse e-mail" id="c-email">
          <input id="c-email" type="email" autoComplete="email" className="champ" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
        </Champ>
        <Champ libelle="Mot de passe" id="c-mdp">
          <input id="c-mdp" type="password" autoComplete="current-password" className="champ" value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} required />
        </Champ>
        <RetourAction erreur={action.erreur} />
        <button className="btn-or w-full" disabled={action.enCours}>{action.enCours ? 'Connexion…' : 'Se connecter'}</button>
        <p className="text-center text-sm text-brume">
          Pas encore de compte ?{' '}
          <Link to="/inscription" state={state} className="text-or hover:underline">Créer un compte</Link>
        </p>
      </form>
    </div>
  )
}
