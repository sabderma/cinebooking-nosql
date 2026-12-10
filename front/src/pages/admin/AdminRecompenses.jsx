import { useState } from 'react'
import { desactiverRecompense, getRecompenses } from '../../api/avis'
import { useDonnees } from '../../hooks/useDonnees'
import { useAction } from '../../hooks/useAction'
import { EtatChargement, EtatVide, RetourAction } from '../../components/Etats'
import { BadgeStatut } from '../../components/Badge'
import { FormulaireMotif } from '../../components/FormulaireMotif'
import { RechercheClient } from '../../components/RechercheClient'
import { formatDateCourte, formatPrix } from '../../utils/format'

export default function AdminRecompenses() {
  const [idRecherche, setIdRecherche] = useState('')
  const recompenses = useDonnees(() => (idRecherche ? getRecompenses(idRecherche) : Promise.resolve(null)), [idRecherche])

  return (
    <div className="space-y-6">
      <RechercheClient onRechercher={setIdRecherche} />
      {!idRecherche && <p className="text-sm text-brume">Saisissez l'identifiant du client (indiqué sur son profil ou son billet).</p>}
      <EtatChargement {...recompenses}>
        {(liste) =>
          liste.length ? (
            <ul className="space-y-3">
              {liste.map((r) => <LigneRecompense key={r.id_recompense} recompense={r} onChange={() => recompenses.recharger(true)} />)}
            </ul>
          ) : (
            <EtatVide titre={`Aucune récompense pour ${idRecherche}`} />
          )
        }
      </EtatChargement>
    </div>
  )
}

function LigneRecompense({ recompense: r, onChange }) {
  const [desactivation, setDesactivation] = useState(false)
  const action = useAction()

  const desactiver = async (motif) => {
    const resultat = await action.executer(() => desactiverRecompense(r.id_recompense, { motif }), 'Récompense désactivée.')
    if (resultat) {
      setDesactivation(false)
      onChange()
    }
  }

  return (
    <li className="carte p-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-semibold">-{formatPrix(r.reduction_euros)} <span className="text-xs text-brume">{r.id_recompense}</span></p>
          <p className="text-xs text-brume">
            {r.points_utilises} points · créée le {formatDateCourte(r.date_creation)} · expire le {formatDateCourte(r.date_expiration)}
          </p>
        </div>
        <BadgeStatut statut={r.statut} />
        {r.statut === 'disponible' && !desactivation && (
          <button className="btn-discret" onClick={() => setDesactivation(true)}>Désactiver</button>
        )}
      </div>
      {desactivation && (
        <FormulaireMotif
          libelle="Désactiver"
          placeholder="Motif (ex. fraude, geste commercial annulé)"
          enCours={action.enCours}
          onConfirmer={desactiver}
          onAnnuler={() => setDesactivation(false)}
        />
      )}
      {(action.erreur || action.succes) && <div className="mt-3"><RetourAction erreur={action.erreur} succes={action.succes} /></div>}
    </li>
  )
}
