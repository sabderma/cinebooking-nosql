import { Link, useParams } from 'react-router-dom'
import { getFilm, getSalles, getSeances } from '../api/films'
import { getAvisFilm } from '../api/avis'
import { getEvaluationFilm } from '../api/statistiques'
import { useDonnees } from '../hooks/useDonnees'
import { useAuth } from '../context/AuthContext'
import { EtatChargement, EtatVide } from '../components/Etats'
import { Etoiles } from '../components/Etoiles'
import { Badge, BadgeStatut } from '../components/Badge'
import { estAVenir, formatDate, formatDateCourte, formatDuree, formatHeure, grouperPar } from '../utils/format'

export default function DetailFilm() {
  const { id_film } = useParams()
  const film = useDonnees(() => getFilm(id_film), [id_film])

  return (
    <EtatChargement {...film}>
      {(f) => (
        <div className="space-y-12">
          <Presentation film={f} />
          <section>
            <h2 className="titre-section">Séances</h2>
            <Seances id_film={id_film} retire={f.statut === 'retire'} />
          </section>
          <section>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <h2 className="titre-section !mb-0">Avis des spectateurs</h2>
              <Link to={`/avis?film=${id_film}`} className="btn-discret">Donner mon avis</Link>
            </div>
            <ListeAvis id_film={id_film} />
          </section>
        </div>
      )}
    </EtatChargement>
  )
}

function Presentation({ film }) {
  // Pas d'évaluation (404) = film pas encore noté, ce n'est pas une erreur
  const evaluation = useDonnees(
    () => getEvaluationFilm(film.id_film).catch((e) => (e.status === 404 ? { nombre_avis: 0 } : Promise.reject(e))),
    [film.id_film],
  )
  const infos = [
    ['Réalisation', film.realisateur],
    ['Avec', film.acteurs.join(', ')],
    ['Pays', `${film.pays.join(', ')} — ${film.annee_sortie}`],
    ['Langue originale', film.langue_originale],
    ['Durée', formatDuree(film.duree_minutes)],
    ['Public', film.age_minimum > 0 ? `Interdit aux moins de ${film.age_minimum} ans` : 'Tous publics'],
  ]

  return (
    <section className="grid gap-8 md:grid-cols-[260px_1fr]">
      <img src={film.affiche_url} alt={`Affiche de ${film.titre}`} className="mx-auto w-56 rounded-xl border border-salle-bord shadow-2xl shadow-black md:w-full" />
      <div>
        <div className="flex flex-wrap gap-2">
          {film.genres.map((g) => <Badge key={g} couleur="or">{g}</Badge>)}
          {film.versions_disponibles.map((v) => <Badge key={v}>{v}</Badge>)}
          {film.statut === 'retire' && <BadgeStatut statut="retire" />}
        </div>
        <h1 className="mt-3 text-5xl leading-none sm:text-6xl">{film.titre}</h1>

        <div className="mt-3 flex items-center gap-2 text-sm text-brume">
          <EtatChargement {...evaluation}>
            {(e) =>
              e.nombre_avis ? (
                <>
                  <Etoiles note={e.note_moyenne} taille="text-xl" />
                  <span className="text-ecran">{e.note_moyenne.toFixed(1)}/5</span> · {e.nombre_avis} avis
                </>
              ) : (
                <span>Pas encore noté</span>
              )
            }
          </EtatChargement>
        </div>

        <p className="mt-5 max-w-2xl text-ecran/85">{film.description}</p>
        <dl className="mt-6 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          {infos.map(([terme, valeur]) => (
            <div key={terme}>
              <dt className="text-xs uppercase tracking-wider text-brume">{terme}</dt>
              <dd>{valeur}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

function Seances({ id_film, retire }) {
  const seances = useDonnees(() => Promise.all([getSeances({ id_film }), getSalles()]), [id_film])

  if (retire) return <EtatVide titre="Ce film n'est plus à l'affiche" />
  return (
    <EtatChargement {...seances}>
      {([liste, salles]) => {
        const aVenir = liste
          .filter((s) => estAVenir(s.date, s.heure_debut))
          .sort((a, b) => `${a.date}${a.heure_debut}`.localeCompare(`${b.date}${b.heure_debut}`))
        if (!aVenir.length) return <EtatVide titre="Aucune séance prévue pour le moment" />
        const parJour = grouperPar(aVenir, 'date')
        return (
          <div className="space-y-5">
            {Object.entries(parJour).map(([date, seancesDuJour]) => (
              <div key={date} className="carte p-4">
                <h3 className="mb-3 font-sans text-sm font-semibold capitalize tracking-normal text-or">{formatDate(date)}</h3>
                <div className="flex flex-wrap gap-3">
                  {seancesDuJour.map((s) => (
                    <BoutonSeance key={s.id_seance} seance={s} salle={salles.find((x) => x.id_salle === s.id_salle)} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )
      }}
    </EtatChargement>
  )
}

function BoutonSeance({ seance, salle }) {
  const annulee = seance.statut === 'annulee'
  const contenu = (
    <>
      <span className={`font-titre text-2xl ${annulee ? 'text-brume line-through' : 'text-ecran'}`}>{formatHeure(seance.heure_debut)}</span>
      <span className="text-xs text-brume">{seance.version} · {seance.format} · {salle?.nom.split(' — ')[0]}</span>
      {annulee && <BadgeStatut statut="annulee" />}
    </>
  )
  if (annulee) {
    return <div className="flex min-w-32 flex-col items-start gap-1 rounded-lg border border-salle-bord px-4 py-2 opacity-60">{contenu}</div>
  }
  return (
    <Link
      to={`/reservation?seance=${seance.id_seance}`}
      className="flex min-w-32 flex-col items-start gap-1 rounded-lg border border-salle-bord px-4 py-2 transition hover:border-or hover:bg-or/5"
    >
      {contenu}
    </Link>
  )
}

function ListeAvis({ id_film }) {
  const { idClient } = useAuth()
  const avis = useDonnees(() => getAvisFilm(id_film), [id_film])
  return (
    <EtatChargement {...avis}>
      {(liste) =>
        liste.length ? (
          <ul className="grid gap-4 md:grid-cols-2">
            {[...liste]
              .sort((a, b) => b.date_publication.localeCompare(a.date_publication))
              .map((a) => (
                <li key={a.id_avis} className={`carte p-4 ${a.id_client === idClient ? 'border-or/60' : ''}`}>
                  <div className="flex items-center justify-between gap-2">
                    <Etoiles note={a.note} />
                    <span className="text-xs text-brume">{formatDateCourte(a.date_publication)}</span>
                  </div>
                  <p className="mt-2 text-sm text-ecran/90">{a.commentaire || <em className="text-brume">Sans commentaire</em>}</p>
                  <p className="mt-2 text-xs text-brume">
                    {a.id_client === idClient ? <span className="text-or">Votre avis</span> : 'Spectateur vérifié'}
                  </p>
                </li>
              ))}
          </ul>
        ) : (
          <EtatVide titre="Aucun avis pour l'instant">Donnez le premier avis sur ce film !</EtatVide>
        )
      }
    </EtatChargement>
  )
}
