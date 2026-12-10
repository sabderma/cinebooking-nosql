import { Link } from 'react-router-dom'
import { getFilms } from '../api/films'
import { getSeancesReservables } from '../api/reservations'
import { getFilmsMieuxNotes } from '../api/statistiques'
import { useDonnees } from '../hooks/useDonnees'
import { CarteFilm } from '../components/CarteFilm'
import { EtatChargement, EtatVide } from '../components/Etats'
import { Etoiles } from '../components/Etoiles'
import { Badge } from '../components/Badge'
import { estAVenir, formatDate, formatHeure } from '../utils/format'

export default function Accueil() {
  const films = useDonnees(() => getFilms('a_l_affiche'))
  const seances = useDonnees(getSeancesReservables)
  const top = useDonnees(() => getFilmsMieuxNotes({ note_minimale: 4, limite: 3 }))

  return (
    <div className="space-y-14">
      <Vitrine films={films.donnees} />

      <section>
        <div className="mb-4 flex items-end justify-between">
          <h2 className="titre-section !mb-0">À l'affiche</h2>
          <Link to="/films" className="text-sm text-or hover:underline">Tous les films →</Link>
        </div>
        <EtatChargement {...films}>
          {(liste) =>
            liste.length ? (
              <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
                {liste.map((f) => <CarteFilm key={f.id_film} film={f} />)}
              </div>
            ) : (
              <EtatVide titre="Aucun film à l'affiche" />
            )
          }
        </EtatChargement>
      </section>

      <div className="grid gap-10 lg:grid-cols-[3fr_2fr]">
        <section>
          <h2 className="titre-section">Prochaines séances</h2>
          <EtatChargement {...seances}>
            {(liste) => <ProchainesSeances seances={liste} />}
          </EtatChargement>
        </section>

        <section>
          <div className="mb-4 flex items-end justify-between">
            <h2 className="titre-section !mb-0">Les mieux notés</h2>
            <Link to="/classement" className="text-sm text-or hover:underline">Classement →</Link>
          </div>
          <EtatChargement {...top}>
            {(liste) =>
              liste.length ? (
                <ol className="space-y-3">
                  {liste.map((e, i) => (
                    <li key={e.id_film}>
                      <Link to={`/films/${e.id_film}`} className="carte flex items-center gap-4 p-4 hover:border-or">
                        <span className="font-titre text-4xl text-or">{i + 1}</span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold">{e.titre}</p>
                          <p className="flex items-center gap-2 text-sm text-brume">
                            <Etoiles note={e.note_moyenne} /> {e.note_moyenne.toFixed(1)} · {e.nombre_avis} avis
                          </p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ol>
              ) : (
                <EtatVide titre="Pas encore de film noté" />
              )
            }
          </EtatChargement>
        </section>
      </div>
    </div>
  )
}

// Grand bandeau mettant en avant le premier film à l'affiche
function Vitrine({ films }) {
  const film = films?.[0]
  return (
    <section className="relative overflow-hidden rounded-2xl border border-salle-bord">
      {film && <img src={film.affiche_url} alt="" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-30 blur-2xl" />}
      <div className="absolute inset-0 bg-gradient-to-r from-salle via-salle/80 to-transparent" />
      <div className="relative flex flex-col gap-8 p-6 sm:p-10 md:flex-row md:items-center">
        <div className="flex-1">
          <p className="text-xs uppercase tracking-[0.3em] text-or">Ce soir dans nos salles</p>
          <h1 className="mt-2 text-5xl leading-none sm:text-7xl">{film?.titre ?? 'CinéBooking'}</h1>
          <p className="mt-4 max-w-xl text-ecran/80">
            {film?.description ?? 'Réservez votre place, choisissez votre fauteuil et cumulez des points à chaque séance.'}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            {film && <Link to={`/reservation?film=${film.id_film}`} className="btn-or">Réserver</Link>}
            {film && <Link to={`/films/${film.id_film}`} className="btn-discret">Voir le film</Link>}
          </div>
        </div>
        {film && (
          <img src={film.affiche_url} alt={`Affiche de ${film.titre}`} className="hidden w-48 rotate-2 rounded-xl shadow-2xl shadow-black md:block" />
        )}
      </div>
    </section>
  )
}

function ProchainesSeances({ seances }) {
  const prochaines = seances
    .filter((s) => s.statut === 'programmee' && estAVenir(s.date, s.heure_debut))
    .sort((a, b) => `${a.date}${a.heure_debut}`.localeCompare(`${b.date}${b.heure_debut}`))
    .slice(0, 6)

  if (!prochaines.length) return <EtatVide titre="Aucune séance programmée" />
  return (
    <ul className="divide-y divide-salle-bord carte">
      {prochaines.map((s) => (
        <li key={s.id_seance}>
          <Link to={`/reservation?seance=${s.id_seance}`} className="flex items-center gap-4 px-4 py-3 hover:bg-white/5">
            <div className="w-24 shrink-0">
              <p className="font-titre text-2xl text-or">{formatHeure(s.heure_debut)}</p>
              <p className="text-xs capitalize text-brume">{formatDate(s.date, { weekday: 'short', day: 'numeric', month: 'short' })}</p>
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{s.film.titre}</p>
              <p className="text-xs text-brume">{s.salle.nom}</p>
            </div>
            <div className="flex gap-1">
              <Badge>{s.version}</Badge>
              <Badge couleur={s.format === '3D' ? 'bleu' : 'gris'}>{s.format}</Badge>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  )
}
