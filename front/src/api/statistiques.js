// Service StatistiquesFilms — http://localhost:8004 (lecture seule)
import { simuler, appeler, BRANCHE } from './config'
import { donnees } from '../mocks/donnees'
import { trouver } from '../mocks/regles'

// GET /films/mieux-notes?note_minimale=4&limite=10
export async function getFilmsMieuxNotes({ note_minimale = 4, limite = 10 } = {}) {
  if (BRANCHE.statistiques) return appeler('statistiques', '/films/mieux-notes', { query: { note_minimale, limite } })
  return simuler(() =>
    donnees.evaluations
      .filter((e) => e.note_moyenne >= note_minimale)
      .sort((a, b) => b.note_moyenne - a.note_moyenne || b.nombre_avis - a.nombre_avis)
      .slice(0, limite),
  )
}

// GET /films/{id_film}/evaluation
export async function getEvaluationFilm(id_film) {
    if (BRANCHE.statistiques) return appeler('statistiques', `/films/${id_film}/evaluation`)
  return simuler(() => trouver('evaluations', 'id_film', id_film, "Aucune évaluation pour ce film"))
}
