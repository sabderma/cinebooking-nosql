import { Link } from 'react-router-dom'
import { formatDuree } from '../utils/format'

// Affiche cliquable d'un film
export function CarteFilm({ film }) {
  return (
    <Link to={`/films/${film.id_film}`} className="group block focus-visible:outline-2 focus-visible:outline-or">
      <div className="relative aspect-[2/3] overflow-hidden rounded-xl border border-salle-bord">
        <img src={film.affiche_url} alt={`Affiche de ${film.titre}`} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        {film.age_minimum > 0 && (
          <span className="absolute right-2 top-2 rounded bg-salle/80 px-1.5 py-0.5 text-xs font-bold text-or">-{film.age_minimum}</span>
        )}
      </div>
      <h3 className="mt-2 text-xl leading-tight group-hover:text-or">{film.titre}</h3>
      <p className="text-xs text-brume">{film.genres.join(' · ')} — {formatDuree(film.duree_minutes)}</p>
    </Link>
  )
}
