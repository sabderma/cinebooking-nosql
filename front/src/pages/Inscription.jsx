import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useAction } from '../hooks/useAction'
import { EnTetePage } from '../components/EnTetePage'
import { RetourAction } from '../components/Etats'
import { Champ } from '../components/Champ'
import { aujourdhui } from '../utils/format'
import { destinationApresConnexion } from './Connexion'

const LONGUEUR_MIN = 8
const VIDE = { prenom: '', nom: '', email: '', date_naissance: '', statut_etudiant: false, mot_de_passe: '', confirmation: '' }

export default function Inscription() {
  const { utilisateur, inscription } = useAuth()
  const { state } = useLocation()
  const navigate = useNavigate()
  const action = useAction()
  const [f, setF] = useState(VIDE)
  const [erreurLocale, setErreurLocale] = useState(null)
  const changer = (cle) => (e) => setF({ ...f, [cle]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  // Déjà connecté en arrivant sur la page : rien à faire ici
  const [dejaConnecte] = useState(!!utilisateur)
  if (dejaConnecte) return <Navigate to="/" replace />

  const envoyer = async (e) => {
    e.preventDefault()
    // Vérifications immédiates ; le back refait les siennes (e-mail déjà utilisé, longueur…)
    if (f.mot_de_passe.length < LONGUEUR_MIN) return setErreurLocale(`Le mot de passe doit contenir au moins ${LONGUEUR_MIN} caractères`)
    if (f.mot_de_passe !== f.confirmation) return setErreurLocale('Les deux mots de passe ne correspondent pas')
    setErreurLocale(null)
    const { confirmation: _, ...corps } = f
    const client = await action.executer(() => inscription(corps))
    if (client) navigate(state?.depuis ? destinationApresConnexion(state.depuis, 'client') : '/compte', { replace: true })
  }

  return (
    <div className="mx-auto max-w-lg">
      <EnTetePage titre="Créer un compte" sousTitre="Réservez plus vite et cumulez des points à chaque séance" />
      <form className="carte space-y-4 p-6" onSubmit={envoyer}>
        <div className="grid grid-cols-2 gap-3">
          <Champ libelle="Prénom" id="i-prenom">
            <input id="i-prenom" autoComplete="given-name" className="champ" value={f.prenom} onChange={changer('prenom')} required />
          </Champ>
          <Champ libelle="Nom" id="i-nom">
            <input id="i-nom" autoComplete="family-name" className="champ" value={f.nom} onChange={changer('nom')} required />
          </Champ>
        </div>
        <Champ libelle="Adresse e-mail" id="i-email">
          <input id="i-email" type="email" autoComplete="email" className="champ" value={f.email} onChange={changer('email')} required />
        </Champ>
        <Champ libelle="Date de naissance" id="i-naissance">
          <input id="i-naissance" type="date" max={aujourdhui()} className="champ" value={f.date_naissance} onChange={changer('date_naissance')} required />
        </Champ>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="h-4 w-4 accent-[var(--color-or)]" checked={f.statut_etudiant} onChange={changer('statut_etudiant')} />
          Je suis étudiant·e (tarif étudiant sur présentation de la carte)
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <Champ libelle="Mot de passe" id="i-mdp">
            <input id="i-mdp" type="password" autoComplete="new-password" className="champ" value={f.mot_de_passe} onChange={changer('mot_de_passe')} required />
          </Champ>
          <Champ libelle="Confirmation" id="i-confirmation">
            <input id="i-confirmation" type="password" autoComplete="new-password" className="champ" value={f.confirmation} onChange={changer('confirmation')} required />
          </Champ>
        </div>
        <p className={`text-xs ${f.mot_de_passe && f.mot_de_passe.length < LONGUEUR_MIN ? 'text-rose-300' : 'text-brume'}`}>
          Au moins {LONGUEUR_MIN} caractères.
        </p>
        <RetourAction erreur={erreurLocale ?? action.erreur} />
        <button className="btn-or w-full" disabled={action.enCours}>{action.enCours ? 'Création…' : 'Créer mon compte'}</button>
        <p className="text-center text-sm text-brume">
          Déjà inscrit·e ? <Link to="/connexion" state={state} className="text-or hover:underline">Se connecter</Link>
        </p>
      </form>
    </div>
  )
}
