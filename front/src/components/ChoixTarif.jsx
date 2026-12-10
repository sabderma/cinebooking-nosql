import { useEffect, useState } from 'react'
import { calculerPrix } from '../api/reservations'
import { Chargement, MessageErreur } from './Etats'
import { formatPrix, LIBELLES_TARIF } from '../utils/format'

const CATEGORIES = ['normal', 'moins_26_ans', 'etudiant', 'moins_14_ans']

// Interroge calculer-prix pour chaque catégorie : seules celles acceptées par le back
// (donc autorisées pour ce client) sont proposées, avec le prix renvoyé par le back.
export function ChoixTarif({ id_client, id_seance, places, categorie, onChoisir, onPrix }) {
  const [etat, setEtat] = useState({ chargement: true, options: [], erreur: null })
  const clePlaces = places.join(',')

  useEffect(() => {
    let actif = true
    setEtat((e) => ({ ...e, chargement: true }))
    Promise.allSettled(
      CATEGORIES.map((c) => calculerPrix({ id_client, id_seance, places, categorie_tarif: c })),
    ).then((resultats) => {
      if (!actif) return
      const options = resultats.filter((r) => r.status === 'fulfilled').map((r) => r.value)
      const premierRefus = resultats.find((r) => r.status === 'rejected')?.reason
      setEtat({ chargement: false, options, erreur: options.length ? null : premierRefus?.detail ?? 'Aucun tarif disponible' })
    })
    return () => {
      actif = false
    }
  }, [id_client, id_seance, clePlaces])

  // Garde une catégorie valide sélectionnée et remonte le prix calculé par le back
  const choix = etat.options.find((o) => o.categorie_tarif === categorie) ?? etat.options[0]
  useEffect(() => {
    if (etat.chargement) return
    if (choix && choix.categorie_tarif !== categorie) onChoisir(choix.categorie_tarif)
    onPrix(choix ?? null)
  }, [etat, categorie])

  if (etat.chargement && !etat.options.length) return <Chargement texte="Calcul des tarifs…" />
  if (etat.erreur) return <MessageErreur detail={etat.erreur} />

  return (
    <fieldset className={`grid gap-2 sm:grid-cols-2 ${etat.chargement ? 'opacity-60' : ''}`}>
      <legend className="sr-only">Tarif</legend>
      {etat.options.map((o) => (
        <label
          key={o.categorie_tarif}
          className={`flex cursor-pointer items-center justify-between rounded-lg border px-4 py-3 transition
            ${choix?.categorie_tarif === o.categorie_tarif ? 'border-or bg-or/10' : 'border-salle-bord hover:border-or/60'}`}
        >
          <span className="flex items-center gap-3">
            <input
              type="radio"
              name="tarif"
              className="accent-[var(--color-or)]"
              checked={choix?.categorie_tarif === o.categorie_tarif}
              onChange={() => onChoisir(o.categorie_tarif)}
            />
            {LIBELLES_TARIF[o.categorie_tarif]}
          </span>
          <span className="font-semibold">{formatPrix(o.prix_unitaire)}</span>
        </label>
      ))}
    </fieldset>
  )
}
