# CinéBooking — Front

Interface web du cinéma CinéBooking : React + Vite (JavaScript), React Router et Tailwind CSS.
**Le site n'est pas encore branché au back** : toutes les données viennent de fausses données
en mémoire (`src/mocks/`), servies par la couche `src/api/` qui imite exactement les routes
des 4 microservices (`../services/`).

## Lancer le projet

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # build de production dans dist/
```

Les données fictives sont recréées à chaque rechargement de la page (tout ce que vous faites
est gardé en mémoire tant que l'onglet reste ouvert). Les dates des séances sont calculées à
partir d'aujourd'hui : la maquette reste cohérente quel que soit le jour.

## Comptes de démonstration

Mot de passe commun : **`Cinema2026!`**

| E-mail | Rôle | Client | Pour tester |
|---|---|---|---|
| `alex.martin@mail.fr` | client | CLI001 — étudiant, né en 2004 | tarifs Normal / -26 ans / Étudiant, 135 points à échanger |
| `sarah.benali@mail.fr` | client | CLI002 — née en 1985 | tarif Normal seulement, récompense de 5 € (RCP001) à utiliser |
| `admin@cinebooking.fr` | admin | — | espace Administration uniquement |

On peut aussi créer un compte depuis « Créer un compte ». Les comptes créés sont conservés dans
le navigateur (clé `cinebooking.mock.inscriptions`) ; le reste des données (réservations, avis…)
est réinitialisé à chaque rechargement de la page.

## Connexion et protection des pages

- La session (jeton) est enregistrée dans `localStorage` (clé `cinebooking.jeton`) : on reste
  connecté après un rafraîchissement. Au démarrage, le jeton est vérifié avec `getMoi`
  (`GET /auth/moi`). La déconnexion (menu « Mon compte ») le révoque et l'efface.
- **Visiteur** : accueil, films, détail des films (séances et avis), classement, connexion,
  inscription, informations légales.
- **Client** (`RouteClient`) : réservation et confirmation, Mon profil, Mes réservations,
  Fidélité, Mes avis. Un visiteur est envoyé vers `/connexion`, puis ramené à la page demandée
  (avec ses paramètres, ex. `/reservation?seance=SEA004`). Un admin voit « Accès refusé ».
- **Admin** (`RouteAdmin`) : `/admin/*`. Visiteur → `/connexion` ; client → « Accès refusé ».
  Le lien Administration n'apparaît que dans le menu de l'admin.
- L'`id_client` transmis aux API vient toujours de la session (`useAuth().idClient`), jamais
  d'un choix dans l'interface. Seule l'administration (Caisse, Récompenses) saisit un
  identifiant client.

## Parcours de démonstration

- **Réserver** : sans être connecté, Films → un film → une séance → connexion → retour sur la
  réservation → plan de salle → tarif → confirmation.
- **Récompense** : connecté en Sarah, choisir le tarif Normal : la récompense RCP001 est proposée.
- **Gagner des points** : connecté en admin, Administration → Caisse → saisir `CLI001` →
  « Valider la présence » ; reconnecté en Alex, les points apparaissent dans Fidélité.
- **Cas d'erreur prévus** : séance SEA008 annulée (non réservable), séance SEA014 sans tarifs
  (définissables dans Administration → Tarifs), film F005 sans avis, mot de passe trop court,
  e-mail déjà utilisé, identifiants incorrects.

## Structure

```
src/
  api/          couche d'accès aux services (seul endroit qui lit les mocks)
    config.js       USE_MOCK, URL des services, simuler() (délai 300 ms, erreurs { status, detail })
    auth.js         authentification (routes à créer côté back, voir CLAUDE.md)
    films.js        service FilmsEtSeances (8001)
    reservations.js service ClientsEtReservations (8003)
    avis.js         service AvisEtFidelite (8002)
    statistiques.js service StatistiquesFilms (8004)
  mocks/
    donnees.js      toutes les fausses données (films, salles, séances, tarifs, clients, comptes
                    de connexion, réservations, avis, comptes fidélité, récompenses, évaluations)
    regles.js       règles métier du faux back, empreinte des mots de passe, événements différés
  context/      AuthContext (session : utilisateur, jeton, rôle, connexion / déconnexion)
  hooks/        useDonnees (chargement / erreur / rafraîchissement), useAction (envoi d'une action)
  components/   CarteFilm, PlanDeSalle, Etoiles, Badge, ChoixSeance, ChoixTarif, Etats,
                Entete + MenuCompte, PiedDePage, RoutesProtegees (RouteClient / RouteAdmin)…
  pages/        Accueil, Films, DetailFilm, Classement, Connexion, Inscription, MentionsLegales,
                AccesRefuse, Reservation, Confirmation, MonCompte (profil), MesReservations,
                Fidelite, MesAvis
    admin/      Administration (onglets) : Films, Salles, Séances, Tarifs, Caisse, Récompenses
  utils/        format.js (dates, prix, libellés — aucun calcul de prix)
```

Règles respectées :
- les pages et composants n'importent **jamais** `src/mocks/`, uniquement `src/api/` ;
- les noms de champs sont ceux du back (`id_film`, `heure_debut`, `prix_total`, `solde_points`…) ;
- le prix vient toujours de `calculerPrix` (les tarifs proposés sont ceux que le back accepte) ;
- après chaque action, les écrans rechargent leurs données tout de suite puis ~1,3 s plus tard
  (`rechargerApresEvenement`), car le vrai back propage certains changements via Redis.

## Comment brancher le back

1. Passer `USE_MOCK` à `false` dans `src/api/config.js`.
2. Dans chaque fichier de `src/api/`, remplacer le corps de chaque fonction (`return simuler(...)`)
   par un `fetch` vers la route indiquée ci-dessous. Signatures et formes de réponse sont déjà
   celles du back : les pages n'ont rien à changer.
3. En cas de réponse non OK, rejeter avec `{ status: res.status, detail: (await res.json()).detail }`
   pour que l'affichage des erreurs continue de fonctionner.
4. Supprimer ensuite `src/mocks/` et la fonction `simuler`.

Exemple d'aide commune à placer dans `config.js` :

```js
export async function appeler(service, chemin, { methode = 'GET', corps } = {}) {
  const res = await fetch(`${URL_SERVICES[service]}${chemin}`, {
    method: methode,
    headers: corps ? { 'Content-Type': 'application/json' } : undefined,
    body: corps ? JSON.stringify(corps) : undefined,
  })
  const donnees = await res.json().catch(() => ({}))
  if (!res.ok) throw { status: res.status, detail: donnees.detail ?? 'Erreur du serveur' }
  return donnees
}
// ex. : export async function getFilm(id_film) { return appeler('films', `/films/${id_film}`) }
```

### `src/api/auth.js` — routes à créer (prévues dans `URL_SERVICES.reservations`, port 8003)

Ces routes n'existent pas encore dans le back (détail dans CLAUDE.md, « Routes à créer côté back »).
Le jeton est envoyé dans l'en-tête `Authorization: Bearer <jeton>`.

| Fonction | Route réelle |
|---|---|
| `inscrire(formulaire)` | `POST /auth/inscription` — body : prenom, nom, email, date_naissance, statut_etudiant, mot_de_passe → `{client, jeton}` |
| `connecter({ email, mot_de_passe })` | `POST /auth/connexion` → `{utilisateur, jeton}` |
| `deconnecter(jeton)` | `POST /auth/deconnexion` (en-tête Authorization) → `{ok:true}` |
| `getMoi(jeton)` | `GET /auth/moi` (en-tête Authorization) → utilisateur |

`POST /clients` n'est plus appelé par le front : la création du client se fait à l'inscription.

### `src/api/films.js` — FilmsEtSeances (`URL_SERVICES.films`, port 8001)

| Fonction | Route réelle |
|---|---|
| `getFilms(statut?)` | `GET /films?statut=a_l_affiche` (paramètre omis si `statut` est vide) |
| `getFilm(id_film)` | `GET /films/{id_film}` |
| `creerFilm(film)` | `POST /films` — body : Film |
| `modifierFilm(id_film, modifications)` | `POST /films/{id_film}/modifier` — body : champs modifiés |
| `retirerFilm(id_film)` | `POST /films/{id_film}/retirer` |
| `getSalles()` | `GET /salles` |
| `creerSalle(salle)` | `POST /salles` — body : Salle |
| `getSeances({ id_film?, date?, version? })` | `GET /seances?id_film=&date=&version=` (seulement les filtres fournis) |
| `creerSeance(seance)` | `POST /seances` — body : id_seance, id_film, id_salle, date, heure_debut, version, format |
| `modifierSeance(id_seance, { date?, heure_debut? })` | `POST /seances/{id_seance}/modifier` |
| `annulerSeance(id_seance, { motif })` | `POST /seances/{id_seance}/annuler` |

### `src/api/reservations.js` — ClientsEtReservations (`URL_SERVICES.reservations`, port 8003)

| Fonction | Route réelle |
|---|---|
| `modifierClient(id_client, modifications)` | `POST /clients/{id_client}/modifier` |
| `getClient(id_client)` | `GET /clients/{id_client}` |
| `definirTarifs({ id_seance, tarifs })` | `POST /tarifs` |
| `getSeancesReservables()` | `GET /seances-reservables` |
| `getPlacesDisponibles(id_seance)` | `GET /seances/{id_seance}/places-disponibles` |
| `calculerPrix({ id_client, id_seance, places, categorie_tarif? })` | `GET /reservations/calculer-prix?id_client=&id_seance=&places=B5&places=B6&categorie_tarif=` (un paramètre `places` par place, à construire avec `URLSearchParams.append`) |
| `creerReservation(reservation)` | `POST /reservations` — body : id_reservation, id_client, id_seance, places, categorie_tarif |
| `getReservations(id_client)` | `GET /reservations?id_client=` |
| `annulerReservation(id, { id_client, motif })` | `POST /reservations/{id}/annuler` |
| `validerPresence(id)` | `POST /reservations/{id}/valider-presence` |
| `appliquerRecompense(id, { id_client, id_recompense })` | `POST /reservations/{id}/appliquer-recompense` |
| `getRecompensesUtilisables(id_client)` | `GET /recompenses-utilisables?id_client=` |

### `src/api/avis.js` — AvisEtFidelite (`URL_SERVICES.avis`, port 8002)

| Fonction | Route réelle |
|---|---|
| `publierAvis(avis)` | `POST /avis` — body : id_avis, id_client, id_film, note, commentaire |
| `modifierAvis(id_avis, { id_client, note?, commentaire? })` | `POST /avis/{id_avis}/modifier` |
| `supprimerAvis(id_avis, { id_client })` | `POST /avis/{id_avis}/supprimer` |
| `getAvisFilm(id_film)` | `GET /films/{id_film}/avis` |
| `getNoteMoyenne(id_film)` | `GET /films/{id_film}/note-moyenne` |
| `getFilmsAvisables()` | `GET /films-avisables` |
| `getFidelite(id_client)` | `GET /fidelite/{id_client}` |
| `echangerPoints({ id_client, points_a_echanger })` | `POST /recompenses` |
| `getRecompenses(id_client)` | `GET /recompenses?id_client=` |
| `desactiverRecompense(id, { motif })` | `POST /recompenses/{id}/desactiver` |

### `src/api/statistiques.js` — StatistiquesFilms (`URL_SERVICES.statistiques`, port 8004)

| Fonction | Route réelle |
|---|---|
| `getFilmsMieuxNotes({ note_minimale, limite })` | `GET /films/mieux-notes?note_minimale=4&limite=10` |
| `getEvaluationFilm(id_film)` | `GET /films/{id_film}/evaluation` (un 404 = film pas encore noté, géré par la page) |

### Points à vérifier au branchement

- **CORS** : les services FastAPI doivent autoriser l'origine `http://localhost:5173`.
- **Identifiants** : le front génère `id_reservation`, `id_avis`, `id_seance`
  (format `PREFIXE-XXXX`) ; `id_recompense` et `id_client` viennent du back.
- **Jeton** : une fois le vrai back branché, ajouter l'en-tête `Authorization` aux appels
  qui en auront besoin (l'aide `appeler()` peut le lire dans `localStorage`).
- **Catégorie de tarif sans paramètre** : la maquette choisit alors la catégorie la moins chère
  autorisée ; l'écran de réservation envoie toujours une catégorie explicite.
- **Délais** : les mises à jour inter-services (points, récompenses utilisées, évaluations)
  arrivent ~1 s plus tard ; si le back est plus lent, augmenter `DELAI_RAFRAICHISSEMENT`
  dans `src/hooks/useDonnees.js`.
