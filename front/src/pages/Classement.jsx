import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getFilmsMieuxNotes } from '../api/statistiques'
import { useDonnees } from '../hooks/useDonnees'
import { EnTetePage } from '../components/EnTetePage'
import { EtatChargement, EtatVide } from '../components/Etats'
import { Etoiles } from '../components/Etoiles'

const NOTES_MINIMALES = [1, 2, 3, 3.5, 4, 4.5]

export default function Classement() {
  const [noteMinimale, setNoteMinimale] = useState(4)
  const classement = useDonnees(() => getFilmsMieuxNotes({ note_minimale: noteMinimale, limite: 10 }), [noteMinimale])

  return (
    <div>
      <EnTetePage titre="Classement" sousTitre="Les films les mieux notés par les spectateurs">
        <div>
          <label className="etiquette" htmlFor="note-min">Note minimale</label>
          <select id="note-min" className="champ" value={noteMinimale} onChange={(e) => setNoteMinimale(Number(e.target.value))}>
            {NOTES_MINIMALES.map((n) => <option key={n} value={n}>{n} ★ et plus</option>)}
          </select>
        </div>
      </EnTetePage>

      <EtatChargement {...classement}>
        {(liste) =>
          liste.length ? (
            <ol className="space-y-3">
              {liste.map((e, i) => (
                <li key={e.id_film}>
                  <Link to={`/films/${e.id_film}`} className="carte flex items-center gap-5 p-4 transition hover:border-or">
                    <span className={`w-12 text-center font-titre text-5xl ${i < 3 ? 'text-or' : 'text-brume'}`}>{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-lg font-semibold">{e.titre}</p>
                      <p className="text-sm text-brume">{e.nombre_avis} avis · {e.somme_notes} points d'étoiles</p>
                    </div>
                    <div className="text-right">
                      <p className="font-titre text-4xl">{e.note_moyenne.toFixed(1)}</p>
                      <Etoiles note={e.note_moyenne} />
                    </div>
                  </Link>
                </li>
              ))}
            </ol>
          ) : (
            <EtatVide titre="Aucun film avec cette note">Essayez une note minimale plus basse.</EtatVide>
          )
        }
      </EtatChargement>
    </div>
  )
}
