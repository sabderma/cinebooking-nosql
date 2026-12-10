import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getFilms, getSeances } from '../api/films'
import { annulerReservation, getReservations } from '../api/reservations'
import { useDonnees } from '../hooks/useDonnees'
import { useAction } from '../hooks/useAction'
import { useAuth } from '../context/AuthContext'
import { EnTetePage } from '../components/EnTetePage'
import { EtatChargement, EtatVide, RetourAction } from '../components/Etats'
import { Badge, BadgeStatut } from '../components/Badge'
import { FormulaireMotif } from '../components/FormulaireMotif'
import { estAVenir, formatDate, formatHeure, formatPrix, LIBELLES_TARIF } from '../utils/format'

const ONGLETS = [
  ['a_venir', 'À venir'],
  ['passees', 'Passées'],
  ['annulees', 'Annulées'],
]

export default function MesReservations() {
  const { idClient } = useAuth()
  const [onglet, setOnglet] = useState('a_venir')
  const donnees = useDonnees(() => Promise.all([getReservations(idClient), getSeances(), getFilms()]), [idClient])

  return (
    <div>
      <EnTetePage titre="Mes réservations" sousTitre="Retrouvez vos billets, à présenter à l'entrée de la salle">
        <div className="flex rounded-lg border border-salle-bord p-1" role="tablist">
          {ONGLETS.map(([cle, libelle]) => (
            <button
              key={cle}
              role="tab"
              aria-selected={onglet === cle}
              className={`rounded-md px-3 py-1.5 text-sm ${onglet === cle ? 'bg-or text-salle' : 'text-brume hover:text-ecran'}`}
              onClick={() => setOnglet(cle)}
            >
              {libelle}
            </button>
          ))}
        </div>
      </EnTetePage>
      <EtatChargement {...donnees}>
        {([reservations, seances, films]) => {
          const enrichies = reservations
            .map((r) => {
              const seance = seances.find((s) => s.id_seance === r.id_seance)
              return { ...r, seance, film: films.find((f) => f.id_film === seance.id_film) }
            })
            .sort((a, b) => `${b.seance.date}${b.seance.heure_debut}`.localeCompare(`${a.seance.date}${a.seance.heure_debut}`))
          const filtres = {
            a_venir: (r) => r.statut === 'confirmee' && estAVenir(r.seance.date, r.seance.heure_debut),
            passees: (r) => r.statut === 'confirmee' && !estAVenir(r.seance.date, r.seance.heure_debut),
            annulees: (r) => r.statut === 'annulee',
          }
          const liste = enrichies.filter(filtres[onglet])
          if (onglet === 'a_venir') liste.reverse()
          if (!liste.length) {
            return (
              <EtatVide titre="Aucune réservation ici">
                {onglet === 'a_venir' && <Link to="/films" className="btn-or mt-3">Réserver une séance</Link>}
              </EtatVide>
            )
          }
          return (
            <ul className="space-y-3">
              {liste.map((r) => (
                <CarteReservation key={r.id_reservation} reservation={r} annulable={onglet === 'a_venir'} onChange={donnees.rechargerApresEvenement} />
              ))}
            </ul>
          )
        }}
      </EtatChargement>
    </div>
  )
}

function CarteReservation({ reservation: r, annulable, onChange }) {
  const { idClient } = useAuth()
  const [annulation, setAnnulation] = useState(false)
  const action = useAction()

  const annuler = async (motif) => {
    const resultat = await action.executer(() => annulerReservation(r.id_reservation, { id_client: idClient, motif }))
    if (resultat) onChange()
  }

  return (
    <li className="carte p-4">
      <div className="flex gap-4">
        <img src={r.film.affiche_url} alt="" className="hidden w-14 rounded sm:block" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link to={`/films/${r.film.id_film}`} className="font-semibold hover:text-or">{r.film.titre}</Link>
            <BadgeStatut statut={r.statut} />
            {r.seance.statut === 'annulee' && <Badge couleur="rouge">Séance annulée</Badge>}
            {r.presence_validee && <Badge couleur="bleu">Présence validée</Badge>}
            {r.recompense_utilisee && <Badge couleur="or">Récompense {r.recompense_utilisee}</Badge>}
          </div>
          <p className="mt-1 text-sm capitalize text-brume">
            {formatDate(r.seance.date)} · {formatHeure(r.seance.heure_debut)} · {r.seance.version}
          </p>
          <p className="text-sm text-brume">
            Places {r.places.join(', ')} · {LIBELLES_TARIF[r.categorie_tarif]} · <span className="text-ecran">{formatPrix(r.prix_total)}</span>
          </p>
        </div>
        {annulable && !annulation && (
          <button className="btn-discret h-fit shrink-0" onClick={() => setAnnulation(true)}>Annuler</button>
        )}
      </div>
      {annulation && (
        <FormulaireMotif
          libelle="Confirmer l'annulation"
          placeholder="Motif de l'annulation (ex. empêchement)"
          enCours={action.enCours}
          onConfirmer={annuler}
          onAnnuler={() => setAnnulation(false)}
        />
      )}
      {action.erreur && <div className="mt-3"><RetourAction erreur={action.erreur} /></div>}
    </li>
  )
}
