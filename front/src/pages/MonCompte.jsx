import { useState } from 'react'
import { Link } from 'react-router-dom'
import { modifierClient } from '../api/reservations'
import { useAction } from '../hooks/useAction'
import { useAuth } from '../context/AuthContext'
import { EnTetePage } from '../components/EnTetePage'
import { Chargement, RetourAction } from '../components/Etats'
import { formatDateCourte } from '../utils/format'

export default function MonCompte() {
  const { client } = useAuth()
  return (
    <div className="mx-auto max-w-xl">
      <EnTetePage titre="Mon profil" sousTitre={client ? `Client depuis le ${formatDateCourte(client.date_creation)}` : ''}>
        <Link to="/reservations" className="btn-discret">Mes réservations</Link>
      </EnTetePage>
      {client ? <Profil key={client.id_client} client={client} /> : <Chargement />}
    </div>
  )
}

function Profil({ client }) {
  const { rechargerClient } = useAuth()
  const [formulaire, setFormulaire] = useState({
    prenom: client.prenom, nom: client.nom, email: client.email, statut_etudiant: client.statut_etudiant,
  })
  const action = useAction()
  // On n'envoie que les champs modifiés
  const modifications = Object.fromEntries(Object.entries(formulaire).filter(([cle, valeur]) => valeur !== client[cle]))
  const changer = (cle) => (e) => setFormulaire({ ...formulaire, [cle]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  const enregistrer = async (e) => {
    e.preventDefault()
    const resultat = await action.executer(() => modifierClient(client.id_client, modifications), 'Profil mis à jour.')
    if (resultat) rechargerClient()
  }

  return (
    <form className="carte space-y-4 p-5" onSubmit={enregistrer}>
      {/* Identifiant client : a donner a la caisse pour valider la presence */}
      <div className="rounded-md border border-salle-bord p-3">
        <span className="etiquette">Mon identifiant client</span>
        <p className="font-mono text-lg font-semibold">{client.id_client}</p>
        <p className="text-xs text-brume">À donner à la caisse pour valider votre présence et gagner vos points.</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="etiquette" htmlFor="prenom">Prénom</label>
          <input id="prenom" className="champ" value={formulaire.prenom} onChange={changer('prenom')} required />
        </div>
        <div>
          <label className="etiquette" htmlFor="nom">Nom</label>
          <input id="nom" className="champ" value={formulaire.nom} onChange={changer('nom')} required />
        </div>
      </div>
      <div>
        <label className="etiquette" htmlFor="email">E-mail</label>
        <input id="email" type="email" className="champ" value={formulaire.email} onChange={changer('email')} required />
      </div>
      <div>
        <span className="etiquette">Date de naissance</span>
        <p className="text-sm">{formatDateCourte(client.date_naissance)} <span className="text-brume">(non modifiable)</span></p>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="h-4 w-4 accent-[var(--color-or)]" checked={formulaire.statut_etudiant} onChange={changer('statut_etudiant')} />
        Je suis étudiant·e
      </label>
      <RetourAction erreur={action.erreur} succes={action.succes} />
      <button className="btn-or w-full" disabled={action.enCours || !Object.keys(modifications).length}>
        {action.enCours ? 'Enregistrement…' : 'Enregistrer'}
      </button>
    </form>
  )
}
