import { Link } from 'react-router-dom'

const HORAIRES = [
  ['Lundi – jeudi', '13h30 – 23h00'],
  ['Vendredi', '13h30 – 00h30'],
  ['Samedi', '10h30 – 00h30'],
  ['Dimanche', '10h30 – 22h30'],
]

const LIENS_LEGAUX = [
  ['/mentions-legales#mentions', 'Mentions légales'],
  ['/mentions-legales#cgv', 'Conditions générales de vente'],
  ['/mentions-legales#confidentialite', 'Politique de confidentialité'],
]

export function PiedDePage() {
  return (
    <footer className="mt-16 border-t border-salle-bord bg-salle-claire/50">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="font-titre text-2xl tracking-wider">Ciné<span className="text-or">Booking</span></p>
          <p className="mt-2 text-brume">Votre cinéma de quartier : 3 salles, son Dolby Atmos et projection 4K.</p>
        </div>

        <address className="not-italic">
          <h2 className="mb-2 font-sans text-xs font-semibold uppercase tracking-wider text-or">Nous trouver</h2>
          <p>CinéBooking</p>
          <p className="text-brume">24 boulevard des Lumières<br />13001 Marseille</p>
          <p className="mt-2 text-brume">Métro Vieux-Port · Parking Cours Julien</p>
        </address>

        <div>
          <h2 className="mb-2 font-sans text-xs font-semibold uppercase tracking-wider text-or">Horaires</h2>
          <dl className="space-y-1">
            {HORAIRES.map(([jours, heures]) => (
              <div key={jours} className="flex justify-between gap-4">
                <dt className="text-brume">{jours}</dt>
                <dd>{heures}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div>
          <h2 className="mb-2 font-sans text-xs font-semibold uppercase tracking-wider text-or">Contact</h2>
          <p><a href="tel:+33491000000" className="hover:text-or">04 91 00 00 00</a></p>
          <p><a href="mailto:contact@cinebooking.fr" className="hover:text-or">contact@cinebooking.fr</a></p>
          <p className="mt-2 text-brume">Accueil téléphonique de 14h à 19h</p>
        </div>
      </div>

      <div className="border-t border-salle-bord">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-5 text-xs text-brume sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} CinéBooking SAS. Tous droits réservés.</p>
          <nav className="flex flex-wrap gap-x-5 gap-y-2" aria-label="Informations légales">
            {LIENS_LEGAUX.map(([chemin, libelle]) => (
              <Link key={chemin} to={chemin} className="hover:text-or">{libelle}</Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  )
}
