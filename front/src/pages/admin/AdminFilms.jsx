import { useState } from 'react'
import { creerFilm, getFilms, modifierFilm, retirerFilm } from '../../api/films'
import { useDonnees } from '../../hooks/useDonnees'
import { useAction } from '../../hooks/useAction'
import { EtatChargement, EtatVide, RetourAction } from '../../components/Etats'
import { BadgeStatut } from '../../components/Badge'
import { FormulaireFilm } from '../../components/FormulaireFilm'

export default function AdminFilms() {
  const films = useDonnees(() => getFilms())
  const [edition, setEdition] = useState(null) // null | 'nouveau' | film
  const action = useAction()

  const enregistrer = async (film, modifications) => {
    const resultat = await action.executer(
      () => (edition === 'nouveau' ? creerFilm(film) : modifierFilm(film.id_film, modifications)),
      edition === 'nouveau' ? `Film « ${film.titre} » ajouté.` : 'Film modifié.',
    )
    if (resultat) {
      setEdition(null)
      films.recharger(true)
    }
  }

  const retirer = async (film) => {
    const resultat = await action.executer(() => retirerFilm(film.id_film), `« ${film.titre} » est retiré de l'affiche.`)
    if (resultat) films.recharger(true)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-3xl">Films</h2>
        {!edition && <button className="btn-or" onClick={() => { action.reinitialiser(); setEdition('nouveau') }}>Ajouter un film</button>}
      </div>
      <RetourAction erreur={!edition && action.erreur} succes={action.succes} />

      {edition && (
        <FormulaireFilm
          key={edition === 'nouveau' ? 'nouveau' : edition.id_film}
          film={edition === 'nouveau' ? null : edition}
          enCours={action.enCours}
          erreur={action.erreur}
          onEnregistrer={enregistrer}
          onAnnuler={() => { action.reinitialiser(); setEdition(null) }}
        />
      )}

      <EtatChargement {...films}>
        {(liste) =>
          liste.length ? (
            <ul className="carte divide-y divide-salle-bord">
              {liste.map((f) => (
                <li key={f.id_film} className="flex flex-wrap items-center gap-4 p-4">
                  <img src={f.affiche_url} alt="" className="w-10 rounded" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{f.titre} <span className="text-xs text-brume">{f.id_film}</span></p>
                    <p className="text-xs text-brume">{f.realisateur} · {f.annee_sortie} · {f.versions_disponibles.join('/')}</p>
                  </div>
                  <BadgeStatut statut={f.statut} />
                  <div className="flex gap-2">
                    <button className="btn-discret" onClick={() => { action.reinitialiser(); setEdition(f) }}>Modifier</button>
                    <button className="btn-discret" disabled={f.statut === 'retire' || action.enCours} onClick={() => retirer(f)}>Retirer</button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EtatVide titre="Aucun film" />
          )
        }
      </EtatChargement>
    </div>
  )
}
