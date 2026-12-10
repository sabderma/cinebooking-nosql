import { useRef } from 'react'
import { echangerPoints, getFidelite, getRecompenses } from '../api/avis'
import { getFilms } from '../api/films'
import { useDonnees } from '../hooks/useDonnees'
import { useAction } from '../hooks/useAction'
import { useAuth } from '../context/AuthContext'
import { EnTetePage } from '../components/EnTetePage'
import { EtatChargement, EtatVide, RetourAction } from '../components/Etats'
import { BarreProgression } from '../components/BarreProgression'
import { BadgeStatut } from '../components/Badge'
import { formatDateCourte, formatPrix, LIBELLES_POINTS } from '../utils/format'

const POINTS_RECOMPENSE = 100

export default function Fidelite() {
  const { idClient } = useAuth()
  const compte = useDonnees(() => Promise.all([getFidelite(idClient), getFilms()]), [idClient])
  const recompenses = useDonnees(() => getRecompenses(idClient), [idClient])
  const action = useAction()
  // Idempotence : un numéro unique par demande d'échange, réutilisé si la demande repart
  const cleDemande = useRef(crypto.randomUUID())

  const echanger = async () => {
    const recompense = await action.executer(
      () => echangerPoints({ id_client: idClient, points_a_echanger: POINTS_RECOMPENSE, cle_idempotence: cleDemande.current }),
      (r) => `Récompense ${r.id_recompense} créée : ${formatPrix(r.reduction_euros)} de réduction.`,
    )
    if (recompense) {
      // Demande terminée : nouveau numéro pour le prochain échange
      cleDemande.current = crypto.randomUUID()
      compte.rechargerApresEvenement()
      recompenses.rechargerApresEvenement()
    }
  }

  return (
    <div>
      <EnTetePage titre="Fidélité" sousTitre="+20 points par film vu · +30 tous les 5 films · +5 par avis" />
      <EtatChargement {...compte}>
        {([c, films]) => (
          <div className="grid gap-8 lg:grid-cols-[2fr_3fr]">
            <div className="space-y-6">
              <section className="carte relative overflow-hidden p-6">
                <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-or/10 blur-2xl" />
                <p className="etiquette">Mon solde</p>
                <p className="font-titre text-7xl leading-none text-or">{c.solde_points}<span className="ml-2 text-3xl text-brume">pts</span></p>
                <p className="mt-2 text-sm text-brume">
                  {c.nombre_films_visionnes} film(s) vu(s) · {c.nombre_avis_publies} avis publié(s)
                </p>
                <div className="mt-6 space-y-5">
                  <BarreProgression
                    libelle="Vers une récompense de 5 €"
                    valeur={c.solde_points}
                    maximum={POINTS_RECOMPENSE}
                    detail={c.solde_points >= POINTS_RECOMPENSE ? 'Prêt à échanger !' : `${c.solde_points} / ${POINTS_RECOMPENSE}`}
                  />
                  <BarreProgression
                    libelle="Vers le bonus 5 films (+30)"
                    valeur={c.nombre_films_visionnes % 5}
                    maximum={5}
                    detail={`${c.nombre_films_visionnes % 5} / 5 films`}
                  />
                </div>
                <button className="btn-or mt-6 w-full" onClick={echanger} disabled={action.enCours || c.solde_points < POINTS_RECOMPENSE}>
                  {action.enCours ? 'Échange…' : `Échanger ${POINTS_RECOMPENSE} points`}
                </button>
                <p className="mt-2 text-xs text-brume">Valable 90 jours, uniquement sur une réservation au tarif normal, une seule fois.</p>
                <div className="mt-3"><RetourAction erreur={action.erreur} succes={action.succes} /></div>
              </section>

              <section>
                <h2 className="mb-3 text-3xl">Mes récompenses</h2>
                <EtatChargement {...recompenses}>
                  {(liste) =>
                    liste.length ? (
                      <ul className="space-y-2">
                        {[...liste].reverse().map((r) => (
                          <li key={r.id_recompense} className="carte flex items-center justify-between gap-3 p-4">
                            <div>
                              <p className="font-semibold">-{formatPrix(r.reduction_euros)} <span className="text-xs text-brume">{r.id_recompense}</span></p>
                              <p className="text-xs text-brume">
                                Obtenue le {formatDateCourte(r.date_creation)} · expire le {formatDateCourte(r.date_expiration)}
                              </p>
                            </div>
                            <BadgeStatut statut={r.statut} />
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <EtatVide titre="Aucune récompense">Échangez 100 points pour obtenir 5 € de réduction.</EtatVide>
                    )
                  }
                </EtatChargement>
              </section>
            </div>

            <section>
              <h2 className="mb-3 text-3xl">Historique des points</h2>
              {c.historique_points.length ? (
                <ul className="carte divide-y divide-salle-bord">
                  {[...c.historique_points].reverse().map((h, i) => (
                    <li key={i} className="flex items-center justify-between gap-3 px-4 py-3">
                      <div>
                        <p className="text-sm font-medium">{LIBELLES_POINTS[h.type] ?? h.type}</p>
                        <p className="text-xs text-brume">{detailHistorique(h, films)}</p>
                      </div>
                      <span className={`font-titre text-2xl ${h.points >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                        {h.points >= 0 ? '+' : ''}{h.points}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <EtatVide titre="Aucun point pour l'instant">Vos points apparaîtront après votre première séance.</EtatVide>
              )}
            </section>
          </div>
        )}
      </EtatChargement>
    </div>
  )
}

function detailHistorique(h, films) {
  const titre = films.find((f) => f.id_film === h.id_film)?.titre
  return [titre, h.id_reservation, h.id_avis, h.id_recompense].filter(Boolean).join(' · ') || '—'
}
