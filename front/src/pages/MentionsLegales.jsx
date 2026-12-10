import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { EnTetePage } from '../components/EnTetePage'

const SECTIONS = [
  {
    id: 'mentions',
    titre: 'Mentions légales',
    paragraphes: [
      'Le site CinéBooking est édité par CinéBooking SAS, société par actions simplifiée au capital de 50 000 €, immatriculée au RCS de Marseille sous le numéro 000 000 000, dont le siège est situé 24 boulevard des Lumières, 13001 Marseille.',
      'Directeur de la publication : le président de CinéBooking SAS. Contact : contact@cinebooking.fr — 04 91 00 00 00.',
      "Hébergement : le site est hébergé par un prestataire situé dans l'Union européenne.",
    ],
  },
  {
    id: 'cgv',
    titre: 'Conditions générales de vente',
    paragraphes: [
      "Les billets achetés sur le site sont nominatifs et valables uniquement pour la séance choisie. Le tarif réduit (moins de 26 ans, étudiant, moins de 14 ans) peut être contrôlé à l'entrée sur présentation d'un justificatif.",
      "Une réservation peut être annulée depuis l'espace « Mes réservations » tant que la présence n'a pas été validée en salle. En cas d'annulation d'une séance par le cinéma, le client est prévenu et sa réservation est remboursée.",
      "Programme de fidélité : 20 points par film vu, 30 points de bonus tous les 5 films, 5 points pour le premier avis publié sur un film. 100 points donnent droit à une réduction de 5 €, valable 90 jours, utilisable une seule fois sur une réservation au tarif normal.",
    ],
  },
  {
    id: 'confidentialite',
    titre: 'Politique de confidentialité',
    paragraphes: [
      'Les données collectées (identité, adresse e-mail, date de naissance, statut étudiant) servent uniquement à la gestion de votre compte, de vos réservations et de votre programme de fidélité.',
      'Votre mot de passe est stocké sous forme chiffrée et ne nous est jamais communiqué en clair. Vos données ne sont ni vendues ni cédées à des tiers.',
      "Conformément au RGPD, vous disposez d'un droit d'accès, de rectification et de suppression de vos données en écrivant à contact@cinebooking.fr.",
    ],
  },
]

export default function MentionsLegales() {
  const { hash } = useLocation()
  // Fait défiler jusqu'à la section demandée (#cgv, #confidentialite…)
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' })
  }, [hash])

  return (
    <div className="mx-auto max-w-3xl">
      <EnTetePage titre="Informations légales" />
      <div className="space-y-10">
        {SECTIONS.map((s) => (
          <section key={s.id} id={s.id} className="scroll-mt-24">
            <h2 className="titre-section">{s.titre}</h2>
            <div className="space-y-3 text-ecran/85">
              {s.paragraphes.map((p) => <p key={p}>{p}</p>)}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
