import { Badge, BadgeStatut } from './Badge'
import { EtatVide } from './Etats'
import { estAVenir, formatDate, formatHeure, grouperPar } from '../utils/format'

// Liste des séances réservables groupées par jour. Une séance annulée n'est pas sélectionnable.
export function ChoixSeance({ seances, idSelection, onChoisir }) {
  const aVenir = seances
    .filter((s) => estAVenir(s.date, s.heure_debut))
    .sort((a, b) => `${a.date}${a.heure_debut}`.localeCompare(`${b.date}${b.heure_debut}`))
  if (!aVenir.length) return <EtatVide titre="Aucune séance réservable" />

  return (
    <div className="space-y-4">
      {Object.entries(grouperPar(aVenir, 'date')).map(([date, duJour]) => (
        <div key={date}>
          <p className="mb-2 text-sm font-semibold capitalize text-or">{formatDate(date)}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {duJour.map((s) => {
              const annulee = s.statut === 'annulee'
              const choisie = s.id_seance === idSelection
              return (
                <button
                  key={s.id_seance}
                  type="button"
                  disabled={annulee}
                  onClick={() => onChoisir(s.id_seance)}
                  aria-pressed={choisie}
                  className={`flex items-center gap-3 rounded-lg border px-3 py-2 text-left transition disabled:cursor-not-allowed disabled:opacity-50
                    ${choisie ? 'border-or bg-or/10' : 'border-salle-bord hover:border-or/60'}`}
                >
                  <span className="font-titre text-2xl text-or">{formatHeure(s.heure_debut)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{s.film.titre}</span>
                    <span className="block text-xs text-brume">{s.salle.nom}</span>
                  </span>
                  {annulee ? <BadgeStatut statut="annulee" /> : <Badge>{s.version} · {s.format}</Badge>}
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
