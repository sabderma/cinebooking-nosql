import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getAvisFilm, getFilmsAvisables, getNoteMoyenne, modifierAvis, publierAvis, supprimerAvis } from '../api/avis'
import { useDonnees } from '../hooks/useDonnees'
import { useAction } from '../hooks/useAction'
import { useAuth } from '../context/AuthContext'
import { EnTetePage } from '../components/EnTetePage'
import { EtatChargement, EtatVide, RetourAction } from '../components/Etats'
import { Etoiles, SaisieEtoiles } from '../components/Etoiles'
import { BadgeStatut } from '../components/Badge'
import { formatDateCourte, genererId } from '../utils/format'

export default function MesAvis() {
  const { idClient } = useAuth()
  const [params] = useSearchParams()
  const filmDemande = params.get('film')
  // Pas de route « avis d'un client » : on lit les avis de chaque film avisable
  const donnees = useDonnees(async () => {
    const films = await getFilmsAvisables()
    return Promise.all(
      films.map(async (film) => {
        const [avis, note] = await Promise.all([getAvisFilm(film.id_film), getNoteMoyenne(film.id_film)])
        return { film, note, monAvis: avis.find((a) => a.id_client === idClient) ?? null }
      }),
    )
  }, [idClient])

  return (
    <div>
      <EnTetePage titre="Mes avis" sousTitre="Un avis par film, modifiable à tout moment · +5 points au premier avis sur un film" />
      <EtatChargement {...donnees}>
        {(liste) =>
          liste.length ? (
            <ul className="grid gap-4 md:grid-cols-2">
              {[...liste]
                .sort((a, b) => (b.film.id_film === filmDemande) - (a.film.id_film === filmDemande) || !!b.monAvis - !!a.monAvis)
                .map((element) => (
                  <CarteAvis
                    key={`${idClient}-${element.film.id_film}`}
                    {...element}
                    ouvertParDefaut={element.film.id_film === filmDemande}
                    onChange={donnees.rechargerApresEvenement}
                  />
                ))}
            </ul>
          ) : (
            <EtatVide titre="Aucun film à évaluer" />
          )
        }
      </EtatChargement>
    </div>
  )
}

function CarteAvis({ film, note, monAvis, ouvertParDefaut, onChange }) {
  const [edition, setEdition] = useState(ouvertParDefaut && !monAvis)
  const [confirmerSuppression, setConfirmerSuppression] = useState(false)
  const { idClient } = useAuth()
  const action = useAction()

  const supprimer = async () => {
    const ok = await action.executer(() => supprimerAvis(monAvis.id_avis, { id_client: idClient }), 'Avis supprimé.')
    if (ok) onChange()
  }

  return (
    <li className={`carte p-5 ${ouvertParDefaut ? 'border-or/60' : ''}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <Link to={`/films/${film.id_film}`} className="text-2xl font-titre hover:text-or">{film.titre}</Link>
          <p className="flex items-center gap-2 text-xs text-brume">
            {note.nombre_avis ? <><Etoiles note={note.note_moyenne} /> {note.note_moyenne.toFixed(1)} · {note.nombre_avis} avis</> : 'Pas encore noté'}
          </p>
        </div>
        {film.statut === 'retire' && <BadgeStatut statut="retire" />}
      </div>

      {edition ? (
        <FormulaireAvis
          film={film}
          avis={monAvis}
          onTermine={(modifie) => {
            setEdition(false)
            if (modifie) onChange()
          }}
        />
      ) : monAvis ? (
        <div className="mt-4 rounded-lg bg-salle p-4">
          <div className="flex items-center justify-between">
            <Etoiles note={monAvis.note} taille="text-xl" />
            <span className="text-xs text-brume">{formatDateCourte(monAvis.date_publication)}</span>
          </div>
          <p className="mt-2 text-sm">{monAvis.commentaire || <em className="text-brume">Sans commentaire</em>}</p>
          {confirmerSuppression ? (
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
              Supprimer cet avis ?
              <button className="btn-velours" onClick={supprimer} disabled={action.enCours}>Oui, supprimer</button>
              <button className="btn-discret" onClick={() => setConfirmerSuppression(false)}>Non</button>
            </div>
          ) : (
            <div className="mt-3 flex gap-2">
              <button className="btn-discret" onClick={() => setEdition(true)}>Modifier</button>
              <button className="btn-discret hover:!border-velours hover:!text-rose-300" onClick={() => setConfirmerSuppression(true)}>Supprimer</button>
            </div>
          )}
        </div>
      ) : (
        <button className="btn-or mt-4" onClick={() => setEdition(true)}>Donner mon avis</button>
      )}
      <div className="mt-3"><RetourAction erreur={action.erreur} succes={action.succes} /></div>
    </li>
  )
}

// Création ou modification d'un avis
function FormulaireAvis({ film, avis, onTermine }) {
  const { idClient } = useAuth()
  const [note, setNote] = useState(avis?.note ?? 0)
  const [commentaire, setCommentaire] = useState(avis?.commentaire ?? '')
  const action = useAction()

  const envoyer = async (e) => {
    e.preventDefault()
    const resultat = await action.executer(() =>
      avis
        ? modifierAvis(avis.id_avis, { id_client: idClient, note, commentaire })
        : publierAvis({ id_avis: genererId('AV'), id_client: idClient, id_film: film.id_film, note, commentaire }),
    )
    if (resultat) onTermine(true)
  }

  return (
    <form className="mt-4 space-y-3" onSubmit={envoyer}>
      <SaisieEtoiles valeur={note} onChange={setNote} />
      <textarea
        className="champ min-h-24"
        placeholder="Qu'avez-vous pensé du film ?"
        value={commentaire}
        maxLength={500}
        onChange={(e) => setCommentaire(e.target.value)}
      />
      <RetourAction erreur={action.erreur} />
      <div className="flex gap-2">
        <button className="btn-or" disabled={action.enCours || note < 1}>
          {action.enCours ? 'Envoi…' : avis ? 'Enregistrer' : 'Publier'}
        </button>
        <button type="button" className="btn-discret" onClick={() => onTermine(false)}>Annuler</button>
      </div>
    </form>
  )
}
