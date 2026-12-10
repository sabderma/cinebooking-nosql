import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { Entete } from './components/Entete'
import { PiedDePage } from './components/PiedDePage'
import Accueil from './pages/Accueil'
import Films from './pages/Films'
import DetailFilm from './pages/DetailFilm'
import Reservation from './pages/Reservation'
import Confirmation from './pages/Confirmation'
import MonCompte from './pages/MonCompte'
import MesReservations from './pages/MesReservations'
import Fidelite from './pages/Fidelite'
import MesAvis from './pages/MesAvis'
import Classement from './pages/Classement'
import Inscription from './pages/Inscription'
import Connexion from './pages/Connexion'
import MentionsLegales from './pages/MentionsLegales'
import { RouteAdmin, RouteClient } from './components/RoutesProtegees'
import PageIntrouvable from './pages/PageIntrouvable'
import Administration from './pages/admin/Administration'
import AdminFilms from './pages/admin/AdminFilms'
import AdminSalles from './pages/admin/AdminSalles'
import AdminSeances from './pages/admin/AdminSeances'
import AdminTarifs from './pages/admin/AdminTarifs'
import AdminCaisse from './pages/admin/AdminCaisse'
import AdminRecompenses from './pages/admin/AdminRecompenses'

export default function App() {
  const { pathname } = useLocation()
  // Remonte en haut de page à chaque changement d'écran
  useEffect(() => window.scrollTo(0, 0), [pathname])

  return (
    <div className="flex min-h-screen flex-col">
      <Entete />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Routes>
          <Route path="/" element={<Accueil />} />
          <Route path="/films" element={<Films />} />
          <Route path="/films/:id_film" element={<DetailFilm />} />
          <Route path="/classement" element={<Classement />} />
          <Route path="/connexion" element={<Connexion />} />
          <Route path="/inscription" element={<Inscription />} />
          <Route path="/mentions-legales" element={<MentionsLegales />} />

          {/* Pages réservées aux clients connectés */}
          <Route element={<RouteClient />}>
            <Route path="/reservation" element={<Reservation />} />
            <Route path="/reservation/confirmation/:id_reservation" element={<Confirmation />} />
            <Route path="/compte" element={<MonCompte />} />
            <Route path="/reservations" element={<MesReservations />} />
            <Route path="/fidelite" element={<Fidelite />} />
            <Route path="/avis" element={<MesAvis />} />
          </Route>

          {/* Administration : rôle admin uniquement */}
          <Route path="/admin" element={<RouteAdmin />}>
            <Route element={<Administration />}>
              <Route index element={<AdminFilms />} />
              <Route path="salles" element={<AdminSalles />} />
              <Route path="seances" element={<AdminSeances />} />
              <Route path="tarifs" element={<AdminTarifs />} />
              <Route path="caisse" element={<AdminCaisse />} />
              <Route path="recompenses" element={<AdminRecompenses />} />
            </Route>
          </Route>
          <Route path="*" element={<PageIntrouvable />} />
        </Routes>
      </main>
      <PiedDePage />
    </div>
  )
}
