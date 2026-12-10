import { useState } from 'react'
import { getFilms, getSeances } from '../api/films'
import { useDonnees } from '../hooks/useDonnees'
import { CarteFilm } from '../components/CarteFilm'
import { Chargement, EtatChargement, EtatVide, MessageErreur } from '../components/Etats'
import { EnTetePage } from '../components/EnTetePage'
import { aujourdhui, formatDate, jourDecale } from '../utils/format'

const PROCHAINS_JOURS = Array.from({ length: 7 }, (_, i) => jourDecale(i))

export default function Films() {
  const [recherche, setRecherche] = useState('')
  const [genre, setGenre] = useState('')
  const [version, setVersion] = useState('')
  const [date, setDate] = useState('')

  const films = useDonnees(() => getFilms('a_l_affiche'))
  // Le filtrage par date et version passe par les filtres de GET /seances
  const filtreSeances = date || version
  const seances = useDonnees(
    () => (filtreSeances ? getSeances({ date: date || undefined, version: version || undefined }) : Promise.resolve(null)),
    [date, version],
  )

  const genres = [...new Set((films.donnees ?? []).flatMap((f) => f.genres))].sort()
  const reinitialiser = () => {
    setRecherche('')
    setGenre('')
    setVersion('')
    setDate('')
  }

  return (
    <div>
      <EnTetePage titre="Films" sousTitre="Tous les films actuellement à l'affiche" />

      <div className="carte mb-8 grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto] lg:items-end">
        <div>
          <label className="etiquette" htmlFor="recherche">Recherche</label>
          <input id="recherche" className="champ" placeholder="Titre, réalisateur, acteur…" value={recherche} onChange={(e) => setRecherche(e.target.value)} />
        </div>
        <div>
          <label className="etiquette" htmlFor="genre">Genre</label>
          <select id="genre" className="champ" value={genre} onChange={(e) => setGenre(e.target.value)}>
            <option value="">Tous</option>
            {genres.map((g) => <option key={g}>{g}</option>)}
          </select>
        </div>
        <div>
          <label className="etiquette" htmlFor="version">Version</label>
          <select id="version" className="champ" value={version} onChange={(e) => setVersion(e.target.value)}>
            <option value="">Toutes</option>
            <option value="VF">VF</option>
            <option value="VOST">VOST</option>
          </select>
        </div>
        <div>
          <label className="etiquette" htmlFor="date">Date</label>
          <select id="date" className="champ capitalize" value={date} onChange={(e) => setDate(e.target.value)}>
            <option value="">Toutes</option>
            {PROCHAINS_JOURS.map((j) => (
              <option key={j} value={j}>{j === aujourdhui() ? "Aujourd'hui" : formatDate(j)}</option>
            ))}
          </select>
        </div>
        <button className="btn-discret" onClick={reinitialiser}>Effacer</button>
      </div>

      <EtatChargement {...films}>
        {(liste) => {
          if (filtreSeances && seances.erreur) return <MessageErreur detail={seances.erreur} onReessayer={seances.recharger} />
          if (filtreSeances && !seances.donnees) return <Chargement />
          const terme = recherche.trim().toLowerCase()
          const idsAvecSeance = seances.donnees
            ? new Set(seances.donnees.filter((s) => s.statut === 'programmee').map((s) => s.id_film))
            : null
          const resultat = liste.filter(
            (f) =>
              (!terme || [f.titre, f.realisateur, ...f.acteurs].some((t) => t.toLowerCase().includes(terme))) &&
              (!genre || f.genres.includes(genre)) &&
              (!idsAvecSeance || idsAvecSeance.has(f.id_film)),
          )
          return resultat.length ? (
            <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
              {resultat.map((f) => <CarteFilm key={f.id_film} film={f} />)}
            </div>
          ) : (
            <EtatVide titre="Aucun film ne correspond">Essayez d'élargir vos critères de recherche.</EtatVide>
          )
        }}
      </EtatChargement>
    </div>
  )
}
