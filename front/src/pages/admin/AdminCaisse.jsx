import { useState } from 'react'
import { getFilms, getSeances } from '../../api/films'
import { getReservations, validerPresence } from '../../api/reservations'
import { useDonnees } from '../../hooks/useDonnees'
import { useAction } from '../../hooks/useAction'
import { EtatChargement, EtatVide, RetourAction } from '../../components/Etats'
import { Badge, BadgeStatut } from '../../components/Badge'
import { RechercheClient } from '../../components/RechercheClient'
import { formatDate, formatHeure } from '../../utils/format'

// Caisse : à l'entrée de la salle, on valide la présence (le client gagne alors ses points)
export default function AdminCaisse() {
  const [idRecherche, setIdRecherche] = useState('')
  const donnees = useDonnees(() => (idRecherche ? Promise.all([getReservations(idRecherche), getSeances(), getFilms()]) : Promise.resolve(null)), [idRecherche])
  const action = useAction()

  const valider = async (id_reservation) => {
    const resultat = await action.executer(
      () => validerPresence(id_reservation),
      `Présence validée pour ${id_reservation}. Les points fidélité arrivent dans un instant.`,
    )
    if (resultat) donnees.rechargerApresEvenement()
  }

  return (
    <div className="space-y-6">
      <RechercheClient onRechercher={setIdRecherche} />
      {!idRecherche && <p className="text-sm text-brume">Saisissez l'identifiant du client (indiqué sur son profil ou son billet).</p>}
      <RetourAction erreur={action.erreur} succes={action.succes} />
      <EtatChargement {...donnees}>
        {([reservations, seances, films]) => {
          const confirmees = reservations
            .filter((r) => r.statut === 'confirmee')
            .map((r) => ({ ...r, seance: seances.find((s) => s.id_seance === r.id_seance) }))
            .sort((a, b) => Number(a.presence_validee) - Number(b.presence_validee) || b.seance.date.localeCompare(a.seance.date))
          if (!confirmees.length) return <EtatVide titre={`Aucune réservation confirmée pour ${idRecherche}`} />
          return (
            <ul className="carte divide-y divide-salle-bord">
              {confirmees.map((r) => (
                <li key={r.id_reservation} className="flex flex-wrap items-center gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      {films.find((f) => f.id_film === r.seance.id_film)?.titre} <span className="text-xs text-brume">{r.id_reservation}</span>
                    </p>
                    <p className="text-sm capitalize text-brume">
                      {formatDate(r.seance.date)} · {formatHeure(r.seance.heure_debut)} · places {r.places.join(', ')}
                    </p>
                  </div>
                  {r.seance.statut === 'annulee' && <BadgeStatut statut="annulee" />}
                  {r.presence_validee ? (
                    <Badge couleur="bleu">Présence validée</Badge>
                  ) : (
                    <button className="btn-or" disabled={action.enCours} onClick={() => valider(r.id_reservation)}>Valider la présence</button>
                  )}
                </li>
              ))}
            </ul>
          )
        }}
      </EtatChargement>
    </div>
  )
}
