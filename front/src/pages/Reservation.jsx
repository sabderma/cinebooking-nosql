import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { getSalles } from '../api/films'
import {
  appliquerRecompense, creerReservation, getPlacesDisponibles, getRecompensesUtilisables, getSeancesReservables,
} from '../api/reservations'
import { useDonnees } from '../hooks/useDonnees'
import { useAction } from '../hooks/useAction'
import { useAuth } from '../context/AuthContext'
import { EnTetePage } from '../components/EnTetePage'
import { EtatChargement, MessageErreur } from '../components/Etats'
import { ChoixSeance } from '../components/ChoixSeance'
import { ChoixTarif } from '../components/ChoixTarif'
import { PlanDeSalle } from '../components/PlanDeSalle'
import { formatDate, formatDateCourte, formatHeure, formatPrix, genererId } from '../utils/format'

const MAX_PLACES = 10

export default function Reservation() {
  const [params, setParams] = useSearchParams()
  const idSeance = params.get('seance')
  const idFilm = params.get('film')
  const seances = useDonnees(getSeancesReservables)

  const choisirSeance = (id) => {
    const suivants = new URLSearchParams(params)
    suivants.set('seance', id)
    setParams(suivants, { replace: true })
  }

  return (
    <div>
      <EnTetePage titre="Réservation" sousTitre="Choisissez votre séance, vos places et votre tarif" />
      <EtatChargement {...seances}>
        {(liste) => {
          const proposees = idFilm ? liste.filter((s) => s.film.id_film === idFilm) : liste
          const seance = liste.find((s) => s.id_seance === idSeance)
          return (
            <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              <section className="carte h-fit p-5">
                <h2 className="mb-4 text-2xl">1. Séance</h2>
                <ChoixSeance seances={proposees} idSelection={idSeance} onChoisir={choisirSeance} />
              </section>
              {seance ? (
                <EtapesReservation key={seance.id_seance} seance={seance} />
              ) : (
                <section className="carte flex items-center justify-center p-10 text-center text-brume">
                  {idSeance ? 'Cette séance n\'est plus réservable.' : 'Sélectionnez une séance pour afficher le plan de salle.'}
                </section>
              )}
            </div>
          )
        }}
      </EtatChargement>
    </div>
  )
}

function EtapesReservation({ seance }) {
  const navigate = useNavigate()
  const { idClient } = useAuth()
  const [selection, setSelection] = useState([])
  const [categorie, setCategorie] = useState(null)
  const [prix, setPrix] = useState(null)
  const [idRecompense, setIdRecompense] = useState('')
  const envoiEnCours = useRef(false)
  const action = useAction()

  const plan = useDonnees(
    () => Promise.all([getSalles(), getPlacesDisponibles(seance.id_seance)]),
    [seance.id_seance],
  )

  const basculer = (place) =>
    setSelection((s) => (s.includes(place) ? s.filter((p) => p !== place) : s.length < MAX_PLACES ? [...s, place].sort() : s))

  const confirmer = () => {
    if (envoiEnCours.current) return
    envoiEnCours.current = true
    action.executer(async () => {
      const reservation = await creerReservation({
        id_reservation: genererId('RES'),
        id_client: idClient,
        id_seance: seance.id_seance,
        places: selection,
        categorie_tarif: categorie,
      })
      let avertissement = null
      if (idRecompense && categorie === 'normal') {
        try {
          await appliquerRecompense(reservation.id_reservation, { id_client: idClient, id_recompense: idRecompense })
        } catch (e) {
          avertissement = `Réservation enregistrée, mais la récompense n'a pas pu être appliquée : ${e.detail}`
        }
      }
      navigate(`/reservation/confirmation/${reservation.id_reservation}`, { state: { avertissement } })
    }).finally(() => {
      envoiEnCours.current = false
    })
  }

  // Une place prise entre-temps : on rafraîchit le plan
  useEffect(() => {
    if (action.erreur) plan.recharger(true)
  }, [action.erreur])

  return (
    <div className="space-y-6">
      <section className="carte p-5">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-2xl">2. Places</h2>
          <p className="text-sm text-brume">
            <span className="capitalize">{formatDate(seance.date)}</span> · {formatHeure(seance.heure_debut)} · {seance.salle.nom}
          </p>
        </div>
        <EtatChargement {...plan}>
          {([salles, places]) => {
            const salle = salles.find((s) => s.id_salle === seance.salle.id_salle)
            return (
              <>
                <PlanDeSalle
                  nombre_rangees={salle.nombre_rangees}
                  places_par_rangee={salle.places_par_rangee}
                  places_prises={places.places_prises}
                  selection={selection}
                  onBasculer={basculer}
                />
                <p className="mt-3 text-center text-sm text-brume">
                  {places.places_disponibles} place(s) libre(s) sur {places.nombre_places}
                  {selection.length > 0 && <> · Votre choix : <strong className="text-or">{selection.join(', ')}</strong></>}
                  {selection.length === MAX_PLACES && ` (maximum ${MAX_PLACES})`}
                </p>
              </>
            )
          }}
        </EtatChargement>
      </section>

      <section className="carte p-5">
        <h2 className="mb-4 text-2xl">3. Tarif</h2>
        {selection.length ? (
          <ChoixTarif
            id_client={idClient}
            id_seance={seance.id_seance}
            places={selection}
            categorie={categorie}
            onChoisir={setCategorie}
            onPrix={setPrix}
          />
        ) : (
          <p className="text-sm text-brume">Choisissez d'abord vos places sur le plan.</p>
        )}
        {selection.length > 0 && categorie === 'normal' && (
          <ChoixRecompense id_client={idClient} valeur={idRecompense} onChoisir={setIdRecompense} />
        )}
      </section>

      {selection.length > 0 && prix && (
        <section className="carte border-or/40 p-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm text-brume">
                {prix.nombre_places} place(s) × {formatPrix(prix.prix_unitaire)}
              </p>
              <p className="font-titre text-5xl text-or">{formatPrix(prix.prix_total)}</p>
              {idRecompense && categorie === 'normal' && (
                <p className="text-sm text-emerald-300">Récompense de réduction appliquée à la confirmation</p>
              )}
            </div>
            <button className="btn-or px-6 py-3 text-base" onClick={confirmer} disabled={action.enCours}>
              {action.enCours ? 'Réservation…' : 'Confirmer la réservation'}
            </button>
          </div>
          {action.erreur && <div className="mt-4"><MessageErreur detail={action.erreur} /></div>}
        </section>
      )}
    </div>
  )
}

// Récompenses utilisables (uniquement au tarif normal)
function ChoixRecompense({ id_client, valeur, onChoisir }) {
  const recompenses = useDonnees(() => getRecompensesUtilisables(id_client), [id_client])
  return (
    <div className="mt-5 border-t border-salle-bord pt-4">
      <p className="etiquette">Récompense fidélité</p>
      <EtatChargement {...recompenses}>
        {(liste) =>
          liste.length ? (
            <select className="champ" value={valeur} onChange={(e) => onChoisir(e.target.value)}>
              <option value="">Ne pas utiliser de récompense</option>
              {liste.map((r) => (
                <option key={r.id_recompense} value={r.id_recompense}>
                  -{formatPrix(r.reduction_euros)} ({r.id_recompense}, valable jusqu'au {formatDateCourte(r.date_expiration)})
                </option>
              ))}
            </select>
          ) : (
            <p className="text-sm text-brume">Aucune récompense disponible.</p>
          )
        }
      </EtatChargement>
    </div>
  )
}
