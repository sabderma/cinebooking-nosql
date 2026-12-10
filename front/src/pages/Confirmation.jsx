import { Link, useLocation, useParams } from 'react-router-dom'
import { getFilms, getSalles, getSeances } from '../api/films'
import { getReservations } from '../api/reservations'
import { useDonnees } from '../hooks/useDonnees'
import { useAuth } from '../context/AuthContext'
import { EtatChargement, EtatVide, MessageErreur } from '../components/Etats'
import { formatDate, formatHeure, formatPrix, LIBELLES_TARIF } from '../utils/format'

export default function Confirmation() {
  const { id_reservation } = useParams()
  const { state } = useLocation()
  const { idClient } = useAuth()
  const donnees = useDonnees(
    () => Promise.all([getReservations(idClient), getSeances(), getFilms(), getSalles()]),
    [idClient, id_reservation],
  )

  return (
    <EtatChargement {...donnees}>
      {([reservations, seances, films, salles]) => {
        const reservation = reservations.find((r) => r.id_reservation === id_reservation)
        if (!reservation) return <EtatVide titre="Réservation introuvable pour ce client" />
        const seance = seances.find((s) => s.id_seance === reservation.id_seance)
        const film = films.find((f) => f.id_film === seance.id_film)
        const salle = salles.find((s) => s.id_salle === seance.id_salle)
        return (
          <div className="mx-auto max-w-xl space-y-6">
            <div className="text-center">
              <p className="text-5xl" aria-hidden="true">🎟️</p>
              <h1 className="mt-2 text-5xl">Réservation confirmée</h1>
              <p className="text-brume">Présentez ce billet à la caisse pour valider votre présence et gagner vos points.</p>
            </div>
            {state?.avertissement && <MessageErreur detail={state.avertissement} />}

            {/* Billet */}
            <div className="carte overflow-hidden">
              <div className="flex gap-4 bg-gradient-to-r from-velours-fonce to-velours p-5">
                <img src={film.affiche_url} alt="" className="w-20 rounded-md" />
                <div>
                  <p className="text-xs uppercase tracking-widest text-ecran/70">{reservation.id_reservation} · Client {reservation.id_client}</p>
                  <h2 className="text-3xl leading-tight">{film.titre}</h2>
                  <p className="text-sm capitalize">{formatDate(seance.date)} · {formatHeure(seance.heure_debut)}</p>
                </div>
              </div>
              <dl className="grid grid-cols-2 gap-4 border-t-2 border-dashed border-salle-bord p-5 text-sm">
                <Info terme="Salle" valeur={salle.nom} />
                <Info terme="Version" valeur={`${seance.version} · ${seance.format}`} />
                <Info terme="Places" valeur={reservation.places.join(', ')} />
                <Info terme="Tarif" valeur={`${LIBELLES_TARIF[reservation.categorie_tarif]} (${formatPrix(reservation.prix_unitaire)})`} />
                {reservation.recompense_utilisee && <Info terme="Récompense" valeur={reservation.recompense_utilisee} />}
                <div className="col-span-2 flex items-end justify-between border-t border-salle-bord pt-4">
                  <span className="text-brume">Total payé</span>
                  <span className="font-titre text-4xl text-or">{formatPrix(reservation.prix_total)}</span>
                </div>
              </dl>
            </div>

            <div className="flex flex-wrap justify-center gap-3">
              <Link to="/compte" className="btn-or">Mes réservations</Link>
              <Link to="/" className="btn-discret">Retour à l'accueil</Link>
            </div>
          </div>
        )
      }}
    </EtatChargement>
  )
}

function Info({ terme, valeur }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wider text-brume">{terme}</dt>
      <dd className="font-medium">{valeur}</dd>
    </div>
  )
}
