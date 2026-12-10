import { useState } from 'react'
import { getFilms, getSeances } from '../../api/films'
import { definirTarifs } from '../../api/reservations'
import { useDonnees } from '../../hooks/useDonnees'
import { useAction } from '../../hooks/useAction'
import { EtatChargement, EtatVide, RetourAction } from '../../components/Etats'
import { Champ } from '../../components/Champ'
import { aujourdhui, formatDateCourte, formatHeure, LIBELLES_TARIF } from '../../utils/format'

const TARIFS_PAR_DEFAUT = { normal: '11.5', moins_26_ans: '9', etudiant: '8', moins_14_ans: '6.5' }

export default function AdminTarifs() {
  const donnees = useDonnees(() => Promise.all([getSeances(), getFilms()]))
  const [idSeance, setIdSeance] = useState('')
  const [tarifs, setTarifs] = useState(TARIFS_PAR_DEFAUT)
  const action = useAction()

  const enregistrer = (e) => {
    e.preventDefault()
    const enNombres = Object.fromEntries(Object.entries(tarifs).map(([c, v]) => [c, Number(v)]))
    action.executer(() => definirTarifs({ id_seance: idSeance, tarifs: enNombres }), `Tarifs de la séance ${idSeance} enregistrés.`)
  }

  return (
    <EtatChargement {...donnees}>
      {([seances, films]) => {
        const futures = seances
          .filter((s) => s.date >= aujourdhui())
          .sort((a, b) => `${a.date}${a.heure_debut}`.localeCompare(`${b.date}${b.heure_debut}`))
        if (!futures.length) return <EtatVide titre="Aucune séance à venir" />
        return (
          <form className="carte mx-auto max-w-xl space-y-4 p-5" onSubmit={enregistrer}>
            <h2 className="text-2xl">Définir les tarifs d'une séance</h2>
            <Champ libelle="Séance" id="t-seance">
              <select id="t-seance" className="champ" value={idSeance} onChange={(e) => { setIdSeance(e.target.value); action.reinitialiser() }} required>
                <option value="">Choisir une séance…</option>
                {futures.map((s) => (
                  <option key={s.id_seance} value={s.id_seance}>
                    {s.id_seance} — {films.find((f) => f.id_film === s.id_film)?.titre} — {formatDateCourte(s.date)} {formatHeure(s.heure_debut)} ({s.format})
                  </option>
                ))}
              </select>
            </Champ>
            <div className="grid grid-cols-2 gap-3">
              {Object.keys(TARIFS_PAR_DEFAUT).map((c) => (
                <Champ key={c} libelle={`${LIBELLES_TARIF[c]} (€)`} id={`t-${c}`}>
                  <input id={`t-${c}`} type="number" min="0" step="0.5" className="champ" value={tarifs[c]} onChange={(e) => setTarifs({ ...tarifs, [c]: e.target.value })} required />
                </Champ>
              ))}
            </div>
            <RetourAction erreur={action.erreur} succes={action.succes} />
            <button className="btn-or w-full" disabled={action.enCours || !idSeance}>{action.enCours ? 'Enregistrement…' : 'Enregistrer les tarifs'}</button>
          </form>
        )
      }}
    </EtatChargement>
  )
}
