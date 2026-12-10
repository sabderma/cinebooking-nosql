// Fausses données de la maquette, modifiées en mémoire par src/api/.
// Les dates sont calculées à partir d'aujourd'hui pour rester cohérentes dans le temps.
// Seule la couche src/api/ a le droit d'importer ce fichier.

// Date locale au format AAAA-MM-JJ, décalée de n jours
export function jour(decalage = 0) {
  const d = new Date()
  d.setDate(d.getDate() + decalage)
  const mois = String(d.getMonth() + 1).padStart(2, '0')
  const j = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mois}-${j}`
}

// Affiche de remplacement générée en SVG (aucune vraie affiche)
function affiche(titre, realisateur, couleur1, couleur2) {
  const mots = titre.toUpperCase().split(' ')
  const lignes = []
  mots.forEach((mot) => {
    const derniere = lignes[lignes.length - 1]
    if (derniere && (derniere + ' ' + mot).length <= 12) lignes[lignes.length - 1] = derniere + ' ' + mot
    else lignes.push(mot)
  })
  const texte = lignes
    .map((l, i) => `<text x="200" y="${430 + i * 52}" text-anchor="middle">${l}</text>`)
    .join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600">
<defs><linearGradient id="g" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="${couleur1}"/><stop offset="1" stop-color="${couleur2}"/></linearGradient></defs>
<rect width="400" height="600" fill="url(#g)"/>
<circle cx="200" cy="230" r="120" fill="#ffffff" fill-opacity="0.08"/>
<circle cx="200" cy="230" r="70" fill="#ffffff" fill-opacity="0.1"/>
<g font-family="Impact, Arial Narrow, sans-serif" font-size="48" fill="#f4efe6">${texte}</g>
<text x="200" y="570" text-anchor="middle" font-family="Arial" font-size="14" fill="#f4efe6" fill-opacity="0.7" letter-spacing="4">UN FILM DE ${realisateur.toUpperCase()}</text>
</svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

const films = [
  {
    id_film: 'F001',
    titre: 'Les Lumières de Marseille',
    description:
      "Un ancien docker devenu projectionniste tente de sauver le dernier cinéma de quartier du Panier, menacé de fermeture.",
    realisateur: 'Claire Aubanel',
    pays: ['France'],
    annee_sortie: 2026,
    genres: ['Drame', 'Comédie'],
    duree_minutes: 112,
    langue_originale: 'français',
    versions_disponibles: ['VF', 'VOST'],
    acteurs: ['Hugo Ferrand', 'Nadia Belkacem', 'Paul Sorel'],
    age_minimum: 0,
    affiche_url: affiche('Les Lumières de Marseille', 'Claire Aubanel', '#c2410c', '#3b0a0a'),
    statut: 'a_l_affiche',
  },
  {
    id_film: 'F002',
    titre: 'Orbite Silencieuse',
    description:
      "Seule à bord d'une station en perdition, une ingénieure capte un signal venu de la face cachée de la Lune.",
    realisateur: 'Jonas Whitfield',
    pays: ['États-Unis', 'Canada'],
    annee_sortie: 2026,
    genres: ['Science-fiction', 'Thriller'],
    duree_minutes: 128,
    langue_originale: 'anglais',
    versions_disponibles: ['VF', 'VOST'],
    acteurs: ['Maya Lindqvist', 'Omar Haddad'],
    age_minimum: 12,
    affiche_url: affiche('Orbite Silencieuse', 'Jonas Whitfield', '#1e3a8a', '#020617'),
    statut: 'a_l_affiche',
  },
  {
    id_film: 'F003',
    titre: 'Le Dernier Projectionniste',
    description:
      'Dans un village de Bretagne, un enfant et un vieux projectionniste restaurent des bobines oubliées.',
    realisateur: 'Yann Le Goff',
    pays: ['France', 'Belgique'],
    annee_sortie: 2025,
    genres: ['Comédie', 'Famille'],
    duree_minutes: 98,
    langue_originale: 'français',
    versions_disponibles: ['VF'],
    acteurs: ['Bernard Kerjean', 'Lou Tanguy'],
    age_minimum: 0,
    affiche_url: affiche('Le Dernier Projectionniste', 'Yann Le Goff', '#a16207', '#1c1917'),
    statut: 'a_l_affiche',
  },
  {
    id_film: 'F004',
    titre: 'Nuit Blanche à Tokyo',
    description:
      "Une traductrice se retrouve mêlée à une affaire d'espionnage industriel le temps d'une nuit dans Shinjuku.",
    realisateur: 'Aiko Morimoto',
    pays: ['Japon', 'France'],
    annee_sortie: 2026,
    genres: ['Thriller', 'Policier'],
    duree_minutes: 117,
    langue_originale: 'japonais',
    versions_disponibles: ['VOST', 'VF'],
    acteurs: ['Rina Takahashi', 'Julien Morel'],
    age_minimum: 16,
    affiche_url: affiche('Nuit Blanche à Tokyo', 'Aiko Morimoto', '#be185d', '#1e1b4b'),
    statut: 'a_l_affiche',
  },
  {
    id_film: 'F005',
    titre: 'La Forêt des Murmures',
    description:
      'Un renard curieux et une luciole perdue traversent une forêt magique pour rallumer les étoiles.',
    realisateur: 'Inès Carvalho',
    pays: ['France', 'Portugal'],
    annee_sortie: 2026,
    genres: ['Animation', 'Famille'],
    duree_minutes: 86,
    langue_originale: 'français',
    versions_disponibles: ['VF'],
    acteurs: ['Voix : Léa Vidal', 'Voix : Marc Antunes'],
    age_minimum: 0,
    affiche_url: affiche('La Forêt des Murmures', 'Inès Carvalho', '#15803d', '#052e16'),
    statut: 'a_l_affiche',
  },
  {
    id_film: 'F006',
    titre: 'Échos du Passé',
    description: 'Une historienne découvre des lettres qui bouleversent la mémoire de sa famille.',
    realisateur: 'Mathilde Roche',
    pays: ['France'],
    annee_sortie: 2025,
    genres: ['Drame', 'Historique'],
    duree_minutes: 124,
    langue_originale: 'français',
    versions_disponibles: ['VF'],
    acteurs: ['Anne Vasseur', 'Théo Lambert'],
    age_minimum: 12,
    affiche_url: affiche('Échos du Passé', 'Mathilde Roche', '#57534e', '#0c0a09'),
    statut: 'retire',
  },
]

const salles = [
  { id_salle: 'S1', nom: 'Salle 1 — Grand Écran', nombre_rangees: 8, places_par_rangee: 12, nombre_places: 96, equipements: ['Dolby Atmos', 'Projection 4K'] },
  { id_salle: 'S2', nom: 'Salle 2 — Relief', nombre_rangees: 6, places_par_rangee: 10, nombre_places: 60, equipements: ['3D', 'Son 7.1'] },
  { id_salle: 'S3', nom: 'Salle 3 — Intimiste', nombre_rangees: 5, places_par_rangee: 8, nombre_places: 40, equipements: ['Accès PMR', 'Boucle magnétique'] },
]

// Séance compacte : [id, film, salle, décalage en jours, heure, version, format, statut]
const seancesCompactes = [
  // Séances passées (historique des réservations et de la fidélité)
  ['SEA101', 'F001', 'S1', -20, '20:00', 'VF', '2D', 'programmee'],
  ['SEA102', 'F002', 'S2', -15, '20:30', 'VOST', '3D', 'programmee'],
  ['SEA103', 'F003', 'S3', -10, '18:00', 'VF', '2D', 'programmee'],
  ['SEA104', 'F006', 'S1', -8, '20:00', 'VF', '2D', 'programmee'],
  ['SEA105', 'F004', 'S1', -3, '21:00', 'VOST', '2D', 'programmee'],
  // Séances des 7 prochains jours
  ['SEA001', 'F001', 'S1', 0, '18:00', 'VF', '2D', 'programmee'],
  ['SEA002', 'F002', 'S2', 0, '20:30', 'VOST', '3D', 'programmee'],
  ['SEA003', 'F003', 'S3', 0, '21:00', 'VF', '2D', 'programmee'],
  ['SEA004', 'F004', 'S1', 1, '20:00', 'VOST', '2D', 'programmee'],
  ['SEA005', 'F005', 'S3', 1, '14:00', 'VF', '2D', 'programmee'],
  ['SEA006', 'F001', 'S1', 2, '21:00', 'VOST', '2D', 'programmee'],
  ['SEA007', 'F002', 'S2', 2, '17:30', 'VF', '3D', 'programmee'],
  ['SEA008', 'F003', 'S3', 3, '19:00', 'VF', '2D', 'annulee'],
  ['SEA009', 'F004', 'S1', 3, '22:00', 'VOST', '2D', 'programmee'],
  ['SEA010', 'F005', 'S2', 4, '15:00', 'VF', '3D', 'programmee'],
  ['SEA011', 'F002', 'S1', 4, '20:45', 'VOST', '2D', 'programmee'],
  ['SEA012', 'F001', 'S3', 5, '18:30', 'VF', '2D', 'programmee'],
  ['SEA013', 'F003', 'S1', 5, '21:15', 'VF', '2D', 'programmee'],
  ['SEA014', 'F004', 'S2', 6, '20:00', 'VF', '2D', 'programmee'],
  ['SEA015', 'F005', 'S3', 6, '11:00', 'VF', '2D', 'programmee'],
]

const seances = seancesCompactes.map(([id_seance, id_film, id_salle, decalage, heure_debut, version, format, statut]) => ({
  id_seance, id_film, id_salle, date: jour(decalage), heure_debut, version, format, statut,
}))

// Tarifs par séance (service ClientsEtReservations). SEA014 n'a volontairement pas de tarifs.
const tarifs = {}
seances
  .filter((s) => s.id_seance !== 'SEA014')
  .forEach((s) => {
    tarifs[s.id_seance] = {
      normal: s.format === '3D' ? 13.5 : 11.5,
      moins_26_ans: s.format === '3D' ? 11 : 9,
      etudiant: s.format === '3D' ? 10 : 8,
      moins_14_ans: s.format === '3D' ? 8.5 : 6.5,
    }
  })

// CLI003 à CLI005 sont d'autres spectateurs (auteurs d'avis, places occupées)
const clients = [
  { id_client: 'CLI001', prenom: 'Alex', nom: 'Martin', email: 'alex.martin@mail.fr', date_naissance: '2004-03-12', statut_etudiant: true, date_creation: jour(-120) },
  { id_client: 'CLI002', prenom: 'Sarah', nom: 'Benali', email: 'sarah.benali@mail.fr', date_naissance: '1985-07-08', statut_etudiant: false, date_creation: jour(-200) },
  { id_client: 'CLI003', prenom: 'Léa', nom: 'Fournier', email: 'lea.fournier@mail.fr', date_naissance: '1998-01-21', statut_etudiant: false, date_creation: jour(-90) },
  { id_client: 'CLI004', prenom: 'Karim', nom: 'Haddad', email: 'karim.haddad@mail.fr', date_naissance: '1979-11-02', statut_etudiant: false, date_creation: jour(-60) },
  { id_client: 'CLI005', prenom: 'Inès', nom: 'Moreau', email: 'ines.moreau@mail.fr', date_naissance: '2013-05-30', statut_etudiant: false, date_creation: jour(-30) },
]

// Réservation compacte : [id, client, séance, places, catégorie, statut, présence validée, récompense]
const reservationsCompactes = [
  // Historique d'Alex : 5 films vus (présence validée) → 100 pts + bonus 5 films
  ['RES001', 'CLI001', 'SEA101', ['D6'], 'etudiant', 'confirmee', true],
  ['RES002', 'CLI001', 'SEA102', ['C4'], 'etudiant', 'confirmee', true],
  ['RES003', 'CLI001', 'SEA103', ['B3'], 'etudiant', 'confirmee', true],
  ['RES004', 'CLI001', 'SEA104', ['E7'], 'etudiant', 'confirmee', true],
  ['RES005', 'CLI001', 'SEA105', ['F8'], 'etudiant', 'confirmee', true],
  // Historique de Sarah : 5 films vus
  ['RES006', 'CLI002', 'SEA101', ['D7'], 'normal', 'confirmee', true],
  ['RES007', 'CLI002', 'SEA102', ['C5'], 'normal', 'confirmee', true],
  ['RES008', 'CLI002', 'SEA103', ['B4'], 'normal', 'confirmee', true],
  ['RES009', 'CLI002', 'SEA104', ['E8'], 'normal', 'confirmee', true],
  ['RES010', 'CLI002', 'SEA105', ['F9'], 'normal', 'confirmee', true],
  // Réservations à venir
  ['RES011', 'CLI001', 'SEA002', ['E5', 'E6'], 'etudiant', 'confirmee', false],
  ['RES012', 'CLI001', 'SEA006', ['C7'], 'etudiant', 'annulee', false],
  ['RES013', 'CLI002', 'SEA001', ['D5', 'D6'], 'normal', 'confirmee', false],
  ['RES014', 'CLI002', 'SEA011', ['A3'], 'normal', 'confirmee', false],
  // Autres spectateurs (remplissent les plans de salle)
  ['RES015', 'CLI003', 'SEA001', ['E4', 'E5', 'E6', 'E7'], 'normal', 'confirmee', false],
  ['RES016', 'CLI004', 'SEA001', ['F1', 'F2', 'C8', 'C9'], 'normal', 'confirmee', false],
  ['RES017', 'CLI003', 'SEA002', ['D3', 'D4', 'D5', 'D6', 'D7'], 'normal', 'confirmee', false],
  ['RES018', 'CLI005', 'SEA003', ['C3', 'C4'], 'moins_14_ans', 'confirmee', false],
  ['RES019', 'CLI004', 'SEA004', ['G5', 'G6', 'G7', 'H5', 'H6'], 'normal', 'confirmee', false],
  ['RES020', 'CLI005', 'SEA005', ['B2', 'B3', 'B4', 'B5'], 'moins_14_ans', 'confirmee', false],
  ['RES021', 'CLI003', 'SEA007', ['C1', 'C2', 'C3'], 'normal', 'confirmee', false],
  ['RES022', 'CLI004', 'SEA009', ['A1', 'A2'], 'normal', 'confirmee', false],
]

// Prix des réservations passées (les tarifs des séances passées sont aussi définis)
const reservations = reservationsCompactes.map(([id_reservation, id_client, id_seance, places, categorie_tarif, statut, presence_validee]) => {
  const prix_unitaire = tarifs[id_seance][categorie_tarif]
  const seance = seances.find((s) => s.id_seance === id_seance)
  return {
    id_reservation, id_client, id_seance, places, categorie_tarif,
    date_reservation: jour(Math.min(-1, Math.round((new Date(seance.date) - new Date(jour(0))) / 86400000) - 2)),
    prix_unitaire,
    nombre_places: places.length,
    prix_total: Math.round(prix_unitaire * places.length * 100) / 100,
    recompense_utilisee: null,
    statut,
    presence_validee,
  }
})

const avis = [
  ['AV001', 'CLI001', 'F003', 5, 'Une déclaration d\'amour au cinéma, drôle et touchante.', -9],
  ['AV002', 'CLI002', 'F001', 4, 'Très belle photographie du Vieux-Port, un peu long à démarrer.', -19],
  ['AV003', 'CLI002', 'F002', 5, 'Tendu de bout en bout, à voir absolument en 3D.', -14],
  ['AV004', 'CLI003', 'F001', 5, 'Les acteurs sont formidables. Je suis sortie émue.', -12],
  ['AV005', 'CLI004', 'F001', 4, 'Un film chaleureux, la musique est superbe.', -7],
  ['AV006', 'CLI003', 'F002', 4, 'Visuellement impressionnant, scénario classique.', -6],
  ['AV007', 'CLI005', 'F004', 3, 'Bonne ambiance mais j\'ai décroché au milieu.', -2],
  ['AV008', 'CLI004', 'F004', 4, 'Tokyo la nuit filmé comme jamais.', -2],
  ['AV009', 'CLI005', 'F006', 3, 'Intéressant mais très lent.', -9],
  ['AV010', 'CLI003', 'F003', 4, 'Parfait pour une sortie en famille.', -5],
].map(([id_avis, id_client, id_film, note, commentaire, decalage]) => ({
  id_avis, id_client, id_film, note, commentaire, date_publication: jour(decalage), statut: 'publie',
}))

const comptesFidelite = [
  {
    id_client: 'CLI001',
    solde_points: 135,
    nombre_films_visionnes: 5,
    nombre_avis_publies: 1,
    historique_points: [
      { type: 'film_visionne', points: 20, id_reservation: 'RES001', id_film: 'F001' },
      { type: 'film_visionne', points: 20, id_reservation: 'RES002', id_film: 'F002' },
      { type: 'film_visionne', points: 20, id_reservation: 'RES003', id_film: 'F003' },
      { type: 'avis_publie', points: 5, id_avis: 'AV001', id_film: 'F003' },
      { type: 'film_visionne', points: 20, id_reservation: 'RES004', id_film: 'F006' },
      { type: 'film_visionne', points: 20, id_reservation: 'RES005', id_film: 'F004' },
      { type: 'bonus_5_films', points: 30 },
    ],
  },
  {
    id_client: 'CLI002',
    solde_points: 40,
    nombre_films_visionnes: 5,
    nombre_avis_publies: 2,
    historique_points: [
      { type: 'film_visionne', points: 20, id_reservation: 'RES006', id_film: 'F001' },
      { type: 'film_visionne', points: 20, id_reservation: 'RES007', id_film: 'F002' },
      { type: 'avis_publie', points: 5, id_avis: 'AV002', id_film: 'F001' },
      { type: 'avis_publie', points: 5, id_avis: 'AV003', id_film: 'F002' },
      { type: 'film_visionne', points: 20, id_reservation: 'RES008', id_film: 'F003' },
      { type: 'film_visionne', points: 20, id_reservation: 'RES009', id_film: 'F006' },
      { type: 'film_visionne', points: 20, id_reservation: 'RES010', id_film: 'F004' },
      { type: 'bonus_5_films', points: 30 },
      { type: 'recompense_echangee', points: -100, id_recompense: 'RCP001' },
    ],
  },
]

const recompenses = [
  {
    id_recompense: 'RCP001',
    id_client: 'CLI002',
    type: 'reduction_5_euros',
    reduction_euros: 5,
    points_utilises: 100,
    date_creation: jour(-2),
    date_expiration: jour(88),
    statut: 'disponible',
  },
]

// Comptes de connexion (future route /auth). On ne stocke qu'une empreinte du mot de passe,
// jamais le mot de passe lui-même. Pour un client, email / prénom / nom viennent de sa fiche Client.
const comptes = [
  { id_compte: 'CPT001', role: 'client', id_client: 'CLI001', empreinte_mot_de_passe: '45fd27c9' },
  { id_compte: 'CPT002', role: 'client', id_client: 'CLI002', empreinte_mot_de_passe: '45fd27c9' },
  {
    id_compte: 'CPT900', role: 'admin', id_client: null, email: 'admin@cinebooking.fr', prenom: 'Équipe', nom: 'CinéBooking',
    empreinte_mot_de_passe: '45fd27c9',
  },
]

// Évaluations (service StatistiquesFilms) calculées à partir des avis publiés
function evaluationsInitiales() {
  return films
    .map((f) => {
      const notes = avis.filter((a) => a.id_film === f.id_film && a.statut === 'publie').map((a) => a.note)
      const somme_notes = notes.reduce((s, n) => s + n, 0)
      return {
        id_film: f.id_film,
        titre: f.titre,
        somme_notes,
        nombre_avis: notes.length,
        note_moyenne: notes.length ? Math.round((somme_notes / notes.length) * 100) / 100 : 0,
      }
    })
    .filter((e) => e.nombre_avis > 0)
}

// Les comptes créés par inscription sont conservés dans le navigateur (simule la base du back),
// pour que la session survive à un rafraîchissement de la page.
export const CLE_INSCRIPTIONS = 'cinebooking.mock.inscriptions'
try {
  JSON.parse(localStorage.getItem(CLE_INSCRIPTIONS) ?? '[]').forEach(({ client, compte }) => {
    clients.push(client)
    comptes.push(compte)
    comptesFidelite.push({ id_client: client.id_client, solde_points: 0, nombre_films_visionnes: 0, nombre_avis_publies: 0, historique_points: [] })
  })
} catch {
  // Stockage indisponible : on garde seulement les comptes de démonstration
}

export const donnees = {
  films,
  salles,
  seances,
  tarifs,
  clients,
  reservations,
  avis,
  comptesFidelite,
  recompenses,
  comptes,
  jetonsRevoques: [],
  evaluations: evaluationsInitiales(),
}
