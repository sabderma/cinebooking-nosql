# CinéBooking — Front

## Contexte
Interface web d'un cinéma. Le back existe déjà dans `../services/` : 4 microservices FastAPI
(MongoDB + Redis). NE JAMAIS lire, modifier ou lancer quoi que ce soit en dehors du dossier `front/`.

## Règle principale : front branché au back
- Le front appelle les vrais services via `appeler()` dans `src/api/config.js` (fetch).
- `BRANCHE` (dans `src/api/config.js`) dit, pour chaque partie, si elle utilise le vrai back
  (`true`) ou les fausses données de `src/mocks/` (`false`, mode secours sans back).
- Dans chaque fonction de `src/api/`, la PREMIÈRE ligne est `if (BRANCHE.xxx) return appeler(...)`,
  suivie de la version simulée (`return simuler(...)`). Garder cette structure.
- Les composants n'importent JAMAIS les mocks directement : ils passent toujours par `src/api/`.
- Les erreurs du back sont rejetées sous la forme `{ status, detail }`
  (le back renvoie `{"detail": "message"}` avec un code 400, 401, 403 ou 404).

## Stack
- React + Vite, JavaScript (pas TypeScript), React Router, Tailwind CSS.
- Pas d'autre bibliothèque sans demander.
- Interface 100 % en français. Thème sombre « salle de cinéma », responsive (mobile et ordinateur).

## Organisation
```
src/
  api/        config.js, auth.js, films.js, reservations.js, avis.js, statistiques.js
  mocks/      donnees.js (toutes les fausses données, modifiables en mémoire), regles.js
  pages/      une page par écran (admin/ pour l'administration)
  components/ composants réutilisables (CarteFilm, PlanDeSalle, Etoiles, Badge, RoutesProtegees...)
  context/    AuthContext (session : utilisateur connecté, jeton, rôle)
```

## Noms des champs
Garder EXACTEMENT les noms du back (français, snake_case) : `id_film`, `titre`, `heure_debut`,
`prix_total`, `solde_points`... Ne jamais les traduire ni les renommer.

## Contrat des API (à respecter à l'identique)
Erreurs : réponse `{"detail": "message"}`. Les identifiants (id_film, id_reservation, id_avis...)
sont fournis par le front, sauf `id_recompense` et `id_client` (créés par le back ; id_client à
l'inscription via `/auth/inscription`).

### Service FilmsEtSeances — http://localhost:8001
- `GET /films?statut=a_l_affiche` → Film[]
- `GET /films/{id_film}` → Film
- `POST /films` (body Film) → Film
- `POST /films/{id_film}/modifier` (body : seulement les champs à changer) → Film
- `POST /films/{id_film}/retirer` → `{id_film, statut:"retire"}`
- `GET /salles` → Salle[] ; `POST /salles` (body Salle) → Salle
- `GET /seances?id_film=&date=&version=` (filtres facultatifs) → Seance[]
- `POST /seances` (body : id_seance, id_film, id_salle, date, heure_debut, version, format) → Seance
- `POST /seances/{id_seance}/modifier` (body `{date?, heure_debut?}`) → Seance
- `POST /seances/{id_seance}/annuler` (body `{motif}`) → `{id_seance, statut:"annulee", motif}`

Film : `{id_film, titre, description, realisateur, pays[], annee_sortie, genres[], duree_minutes,
langue_originale, versions_disponibles[], acteurs[], age_minimum, affiche_url, statut}`
(statut : "a_l_affiche" | "retire")
Salle : `{id_salle, nom, nombre_rangees, places_par_rangee, nombre_places, equipements[]}`
Seance : `{id_seance, id_film, id_salle, date, heure_debut, version, format, statut}`
(statut : "programmee" | "annulee")

### Service ClientsEtReservations — http://localhost:8003
- `POST /clients` (body : id_client, prenom, nom, email, date_naissance, statut_etudiant) → Client
- `POST /clients/{id_client}/modifier` (body `{prenom?, nom?, email?, statut_etudiant?}`) → Client
- `GET /clients/{id_client}` → Client
- `POST /tarifs` (body `{id_seance, tarifs:{normal, moins_26_ans, etudiant, moins_14_ans}}`)
- `GET /seances-reservables` → SeanceReservable[]
- `GET /seances/{id_seance}/places-disponibles` →
  `{id_seance, nombre_places, places_prises[], places_disponibles}`
- `GET /reservations/calculer-prix?id_client=&id_seance=&places=B5&places=B6&categorie_tarif=`
  (categorie facultative) → `{categorie_tarif, prix_unitaire, nombre_places, prix_total}`
- `POST /reservations` (body : id_reservation, id_client, id_seance, places[], categorie_tarif) → Reservation
- `GET /reservations?id_client=` → Reservation[]
- `POST /reservations/{id}/annuler` (body `{id_client, motif}`) → Reservation
- `POST /reservations/{id}/valider-presence` → `{id_reservation, presence_validee:true}`
- `POST /reservations/{id}/appliquer-recompense` (body `{id_client, id_recompense}`) → Reservation
- `GET /recompenses-utilisables?id_client=` → RecompenseUtilisable[]

Client : `{id_client, prenom, nom, email, date_naissance, statut_etudiant, date_creation}`
SeanceReservable : `{id_seance, film:{id_film, titre}, salle:{id_salle, nom, nombre_places},
date, heure_debut, version, format, statut}`
Reservation : `{id_reservation, id_client, id_seance, places[], categorie_tarif, date_reservation,
prix_unitaire, nombre_places, prix_total, recompense_utilisee (null ou id), statut
("confirmee"|"annulee"), presence_validee}`
RecompenseUtilisable : `{id_recompense, id_client, reduction_euros, date_expiration, statut}`
Places : lettre de rangée + numéro (A1, B5...). Le plan de salle utilise nombre_rangees et
places_par_rangee de la Salle (service Films).

### Service AvisEtFidelite — http://localhost:8002
- `POST /avis` (body : id_avis, id_client, id_film, note 1-5, commentaire) → Avis
- `POST /avis/{id_avis}/modifier` (body `{id_client, note?, commentaire?}`) → Avis
- `POST /avis/{id_avis}/supprimer` (body `{id_client}`) → `{id_avis, statut:"supprime"}`
- `GET /films/{id_film}/avis` → Avis[] ; `GET /films/{id_film}/note-moyenne` →
  `{id_film, nombre_avis, note_moyenne}`
- `GET /films-avisables` → `[{id_film, titre, statut}]`
- `GET /fidelite/{id_client}` → CompteFidelite
- `POST /recompenses` (body `{id_client, points_a_echanger:100}`) → Recompense
- `GET /recompenses?id_client=` → Recompense[]
- `POST /recompenses/{id}/desactiver` (body `{motif}`)

Avis : `{id_avis, id_client, id_film, note, commentaire, date_publication, statut}`
CompteFidelite : `{id_client, solde_points, nombre_films_visionnes, nombre_avis_publies,
historique_points:[{type, points, id_reservation?, id_avis?, id_film?, id_recompense?}]}`
(types : film_visionne, avis_publie, bonus_5_films, recompense_echangee)
Recompense : `{id_recompense, id_client, type, reduction_euros, points_utilises, date_creation,
date_expiration, statut ("disponible"|"utilisee"|"desactivee")}`

### Service StatistiquesFilms — http://localhost:8004 (lecture seule)
- `GET /films/mieux-notes?note_minimale=4&limite=10` → EvaluationFilm[]
- `GET /films/{id_film}/evaluation` → EvaluationFilm
EvaluationFilm : `{id_film, titre, somme_notes, nombre_avis, note_moyenne}`

## Routes d'authentification (back)
Ces routes EXISTENT maintenant dans le service ClientsEtReservations (http://localhost:8003).
Le front est branché au back : voir `BRANCHE` dans `src/api/config.js`. Les mots de passe
(ou leurs empreintes) ne doivent JAMAIS apparaître dans les données renvoyées ; le back doit
les stocker hachés (bcrypt ou argon2). Erreurs d'authentification : code 401.
- `POST /auth/inscription` (body `{prenom, nom, email, date_naissance, statut_etudiant,
  mot_de_passe}`) → `{client, jeton}` — crée le Client (id_client généré par le back) et ouvre
  la session. 400 si e-mail déjà utilisé ou mot de passe de moins de 8 caractères.
- `POST /auth/connexion` (body `{email, mot_de_passe}`) → `{utilisateur, jeton}` ; 401 si
  identifiants incorrects.
- `POST /auth/deconnexion` (en-tête `Authorization: Bearer <jeton>`) → `{ok:true}`
- `GET /auth/moi` (en-tête `Authorization: Bearer <jeton>`) → utilisateur ; 401 si jeton invalide.

Utilisateur : `{id_client (null pour un admin), email, role ("client"|"admin"), prenom, nom}`
`POST /clients` n'est plus appelé par le front : la création du client passe par l'inscription.

## Authentification et rôles (front)
- La session (jeton) est gardée dans localStorage et vérifiée au démarrage avec `GET /auth/moi`.
- L'`id_client` envoyé aux API vient TOUJOURS de la session (`useAuth().idClient`), jamais d'un
  choix dans l'interface. Un client ne voit et ne modifie que ses propres données.
- Visiteur : films, séances, classement et avis en lecture. Réservation, profil, réservations,
  fidélité et avis personnels : route client (redirection vers /connexion puis retour).
- Admin : uniquement /admin/* (pas de fidélité ni de réservations). Un client sur /admin voit
  « Accès refusé ».

## Règles métier à refléter dans l'interface (les mocks les simulent)
- Tarifs : normal pour tous ; moins_26_ans si âge < 26 ; moins_14_ans si âge < 14 ;
  etudiant si statut_etudiant. Le prix vient TOUJOURS de calculer-prix (jamais calculé dans une page).
- Une place déjà prise ne peut pas être choisie ; une séance annulée n'est pas réservable.
- Fidélité : +20 points par film vu (présence validée), +30 tous les 5 films, +5 par avis
  (une fois par film). 100 points = récompense de 5 €, valable 90 jours,
  uniquement sur une réservation au tarif normal, une seule fois.
- Avis : note de 1 à 5, un seul avis par client et par film, modifiable/supprimable par son auteur.
- Le vrai back est asynchrone (événements Redis) : après une action, certaines données d'un
  autre service se mettent à jour une seconde plus tard. Prévoir un rafraîchissement des données
  après chaque action, et ne pas supposer une mise à jour instantanée.

## Qualité
- Chaque écran gère : chargement, liste vide, erreur (afficher `detail`), succès.
- Pas de code mort, composants courts, commentaires en français.
- Après chaque grande étape : `npm run build` doit réussir.