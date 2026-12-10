# CinéBooking — Projet NoSQL 

## 1. Présentation

CinéBooking est une application de cinéma qui permet de consulter les films et les séances, de réserver des places, de publier des avis et de profiter d'un programme de fidélité.

L'architecture repose sur trois services métier principaux. Chaque service possède ses propres agrégats et communique avec les autres au moyen d'événements JSON, afin de limiter les dépendances directes. À l'étape 6, un service spécialisé de lecture, `StatistiquesFilms`, est ajouté pour construire une projection destinée au classement des films.

## 2. Services métier principaux

### `FilmsEtSeances`

Ce service est propriétaire du catalogue et de la programmation.

Agrégats :

- `Film` : description, réalisation, genres, durée, versions et statut du film ;
- `Salle` : capacité et équipements d'une salle ;
- `Seance` : film, salle, date, heure, version, format et statut d'une séance.

Principales commandes : ajouter, modifier ou retirer un film ; créer une salle ; créer, modifier ou annuler une séance.

### `ClientsEtReservations`

Ce service est propriétaire des comptes clients, des tarifs et des réservations.

Agrégats :

- `Client` : profil du client ;
- `Tarification` : tarifs applicables à une séance ;
- `Reservation` : places réservées, prix appliqués et statut de la réservation ;
- `SeanceReservable` : réplica des informations de séance nécessaires à une réservation ;
- `RecompenseUtilisable` : réplica des récompenses qu'un client peut appliquer à une réservation ;
- `Compte` : identifiants de connexion (e-mail, rôle, mot de passe chiffré), stocké dans MongoDB ;
- `Session` : session de connexion, stockée dans Redis (clé-valeur avec durée de vie de 2 heures).

Principales commandes : s'inscrire, se connecter, se déconnecter, modifier son profil, définir les tarifs, créer ou annuler une réservation, valider une présence et appliquer une récompense.

### `AvisEtFidelite`

Ce service est propriétaire des avis, des comptes de fidélité et des récompenses.

Agrégats :

- `Avis` : note et commentaire publiés par un client ;
- `CompteFidelite` : solde, compteurs et historique des points ;
- `Recompense` : réduction obtenue en échange de points ;
- `FilmAvisable` : réplica minimal d'un film pouvant recevoir des avis.

Principales commandes : ajouter, modifier ou supprimer un avis, échanger des points et désactiver une récompense.

## 3. Données répliquées

Trois réplicas permettent aux services consommateurs de travailler sans interroger directement le service propriétaire de la donnée :

- `SeanceReservable`, stocké dans `ClientsEtReservations` et issu de `FilmsEtSeances`, reprend l'identifiant de la séance, le film, la salle, la capacité, la date, l'heure, la version, le format et le statut ;
- `FilmAvisable`, stocké dans `AvisEtFidelite` et issu de `FilmsEtSeances`, reprend l'identifiant, le titre et le statut du film ;
- `RecompenseUtilisable`, stocké dans `ClientsEtReservations` et issu de `AvisEtFidelite`, reprend l'identifiant, le client, le montant, la date d'expiration et le statut de la récompense.

Chaque réplica indique explicitement `type_donnee: "replica"` et son `service_source`.

Données répliquées repérées : `id_film` et `titre` (dans `SeanceReservable` et `FilmAvisable`), les informations de séance et de salle (dans `SeanceReservable`), et les informations de récompense (dans `RecompenseUtilisable`).

## 4. Communication par événements

Les services sont découplés grâce aux événements JSON suivants :

| Événement | Émetteur | Récepteur | Rôle |
|---|---|---|---|
| `SeancePubliee` | `FilmsEtSeances` | `ClientsEtReservations` | Crée le réplica `SeanceReservable`. |
| `SeanceModifiee` | `FilmsEtSeances` | `ClientsEtReservations` | Met à jour l'heure du réplica. |
| `SeanceAnnulee` | `FilmsEtSeances` | `ClientsEtReservations` | Passe le statut du réplica à `annulee`. |
| `FilmPublie` | `FilmsEtSeances` | `AvisEtFidelite` | Crée le réplica `FilmAvisable`. |
| `FilmRenomme` | `FilmsEtSeances` | `ClientsEtReservations` et `AvisEtFidelite` | Met à jour le titre copié dans `SeanceReservable` et `FilmAvisable`. |
| `FilmRetire` | `FilmsEtSeances` | `AvisEtFidelite` | Passe le statut du réplica à `retire`. |
| `PresenceValidee` | `ClientsEtReservations` | `AvisEtFidelite` | Annonce qu'un client a vu un film ; `AvisEtFidelite` calcule lui-même les points. |
| `RecompenseCreee` | `AvisEtFidelite` | `ClientsEtReservations` | Crée le réplica `RecompenseUtilisable`. |
| `RecompenseDesactivee` | `AvisEtFidelite` | `ClientsEtReservations` | Passe le statut du réplica à `desactivee`. |
| `RecompenseUtilisee` | `ClientsEtReservations` | `AvisEtFidelite` | Marque la récompense comme utilisée. |
| `AvisPublie` / `AvisModifie` / `AvisSupprime` | `AvisEtFidelite` | `StatistiquesFilms` | Mettent à jour la projection `EvaluationFilm`. |

Chaque événement précise :

- un identifiant unique (`id_evenement`) et une date d'émission (`date_emission`) ;
- le service émetteur et le service récepteur ;
- l'agrégat et la donnée modifiés ;
- la nouvelle valeur (et l'ancienne valeur lorsqu'elle est nécessaire au calcul).

Les couples `SeancePubliee` / `SeanceModifiee`, `FilmPublie` / `FilmRenomme` et `RecompenseCreee` / `RecompenseDesactivee` montrent chacun la création puis la mise à jour d'un réplica.

L'événement `PresenceValidee` ne transporte que le fait métier (le client a vu le film). Le service émetteur ne connaît pas le solde de points : c'est `AvisEtFidelite` qui applique ses propres règles de fidélité.

## 4 bis. Pattern Outbox (écriture atomique agrégat + événement)

**Problème.** Sans outbox, un service écrit d'abord son agrégat dans MongoDB, puis publie l'événement dans Redis. Ce sont deux écritures séparées : si le service plante entre les deux, ou si Redis est injoignable, l'agrégat est modifié mais l'événement est perdu. Les réplicas des autres services deviennent alors faux.

**Solution.** Chaque service émetteur possède une collection `outbox` dans **sa propre base**. Dans une **seule transaction MongoDB**, il écrit :

1. la modification de son agrégat (par exemple `Film` dans `films_db`) ;
2. l'événement dans `outbox`, avec `envoye: false`.

Les deux écritures réussissent ou échouent **ensemble** (atomicité). Ensuite, un **relais** (thread lancé au démarrage du service) lit régulièrement `outbox`, envoie dans Redis les événements non envoyés, dans l'ordre, puis les marque `envoye: true`. Si Redis est en panne, les événements attendent dans `outbox` et partent dès son retour : **aucun événement n'est perdu**.

```python
with transaction(mongo) as session:
    films.update_one({"id_film": id_film}, {"$set": {"statut": "retire"}}, session=session)
    ajouter_a_outbox(outbox, session, evenement="FilmRetire", ...)
```

**Doublons.** Si le relais plante juste après l'envoi et avant de marquer l'événement `envoye: true`, il le renverra au redémarrage (livraison « au moins une fois »). `ecouter()` mémorise donc dans Redis les `id_evenement` déjà traités (`traites:<Service>`) et ignore les doublons.

**Mise en œuvre.**
- `services/commun/evenements.py` : `transaction()`, `ajouter_a_outbox()`, `relayer_outbox()` et la détection des doublons dans `ecouter()` ;
- services émetteurs : `FilmsEtSeances`, `AvisEtFidelite`, `ClientsEtReservations` (collection `outbox` dans `films_db`, `avis_db`, `reservations_db`) ;
- MongoDB tourne en **replica set** (`rs0`), obligatoire pour les transactions : c'est configuré dans `docker-compose.yml`, qui l'initialise automatiquement.

**Démonstration.** `docker compose stop redis`, puis retirer un film : dans Compass, l'événement apparaît dans `films_db.outbox` avec `envoye: false`. `docker compose start redis` : quelques secondes plus tard il passe à `envoye: true` et arrive dans `evenements:AvisEtFidelite`.

## 4 ter. Idempotence

Une opération est **idempotente** si la répéter ne change pas le résultat : reçue une ou plusieurs fois, elle n'est appliquée qu'une seule fois. C'est indispensable avec des événements (le relais de l'outbox peut renvoyer un doublon) et avec un front (double clic, requête renvoyée après une coupure réseau).

**Où elle est appliquée :**

| Endroit | Mécanisme |
|---|---|
| Réception des événements (`ecouter()`) | Les `id_evenement` déjà traités sont mémorisés dans Redis (`traites:<Service>`) et ignorés s'ils reviennent. |
| Commande `EchangerPoints` (`POST /recompenses`) | **Clé d'idempotence** : le front génère un numéro unique par demande (`cle_idempotence`). Le service l'enregistre avec la récompense ; si la même clé revient, il renvoie la récompense déjà créée sans retirer les points une seconde fois. Un **index unique** MongoDB sur `cle_idempotence` bloque aussi deux demandes identiques arrivées au même instant. |
| Points « film vu » | L'historique du compte est vérifié : une réservation ne rapporte des points qu'une fois. |
| `StatistiquesFilms` | La collection `evenements_traites` empêche de compter deux fois un avis. |
| Mise à jour des réplicas | `$set` et `replace_one(..., upsert=True)` sont naturellement idempotents. |

**Pourquoi une clé sur `EchangerPoints` ?** C'est la seule commande où le **service** génère lui-même l'identifiant (`REC-…`) et où une répétition a un effet « financier » (100 points retirés à chaque fois). Les autres commandes de création reçoivent leur identifiant du client (`id_film`, `id_avis`, `id_reservation`…) : un doublon est donc déjà reconnu et refusé.

**Démonstration.** Sur http://localhost:8002/docs, envoyer deux fois `POST /recompenses` avec la même `cle_idempotence` : la même récompense est renvoyée deux fois, un seul document existe dans `avis_db.recompenses` et le compte n'a perdu que 100 points.

## 5. Projection `StatistiquesFilms`

Le service spécialisé `StatistiquesFilms` construit l'agrégat de lecture `EvaluationFilm` à partir des événements `AvisPublie`, `AvisModifie` et `AvisSupprime` émis par `AvisEtFidelite`.

Pour chaque film, la projection conserve :

- la somme des notes (`somme_notes`) ;
- le nombre total d'avis publiés (`nombre_avis`) ;
- la note moyenne, selon la formule `somme_notes / nombre_avis`.

Conserver la somme permet de recalculer la moyenne à chaque événement sans relire tous les avis :

- `AvisPublie` : `somme_notes += note` et `nombre_avis += 1` ;
- `AvisModifie` : `somme_notes += nouvelle note - ancienne note` ;
- `AvisSupprime` : `somme_notes -= note` et `nombre_avis -= 1`.

L'exemple fourni contient un avis noté 5 : la projection possède donc `somme_notes: 5`, `nombre_avis: 1` et `note_moyenne: 5.0`.

La requête `ConsulterFilmsLesMieuxNotes` sélectionne les films dont la note moyenne est au moins égale à 4, les trie par note décroissante et limite le résultat aux dix premiers.

## 6. Stockage NoSQL

Le projet utilise deux bases NoSQL, chacune avec un rôle précis :

- **MongoDB** stocke les agrégats. Chaque service possède sa propre base (`films_db`, `reservations_db`, `avis_db`, `statistiques_db`) et n'accède jamais à celle d'un autre service. Les réplicas et la projection `EvaluationFilm` sont aussi stockés dans MongoDB, dans la base du service qui les utilise.
- **Redis** sert uniquement à la communication entre services :
  - chaque service récepteur possède sa boîte aux lettres, un **Redis Stream** nommé `evenements:<Service>` (par exemple `evenements:ClientsEtReservations`) ;
  - les **sessions de connexion** sont des clés-valeurs `session:<jeton>` avec une durée de vie de 2 heures (Redis les efface automatiquement) ;
  - chaque service garde dans une **clé-valeur** `position:<Service>` l'identifiant du dernier événement lu (un « marque-page »), pour reprendre là où il s'était arrêté après un redémarrage.

Exemple avec le retrait d'un film :

1. `FilmsEtSeances` reçoit la commande `RetirerFilm` et met à jour le `Film` dans `films_db` ;
2. `FilmsEtSeances` publie l'événement `FilmRetire` dans le stream `evenements:AvisEtFidelite` ;
3. `AvisEtFidelite` lit l'événement et met à jour son réplica `FilmAvisable` dans `avis_db`.

Pour voir les événements en attente d'un service :

```bash
docker compose exec redis redis-cli XRANGE evenements:AvisEtFidelite - +
```

## 7. Structure du dépôt

```text
.
├── README.md
├── docker-compose.yml          # lance MongoDB et Redis
├── requirements.txt            # bibliothèques Python
├── commandes/                  # commandes et requêtes de chaque service (JSON)
├── agregats/                   # agrégats et réplicas de chaque service (JSON)
├── evenements/                 # événements entre services (JSON)
├── projections/                # projection StatistiquesFilms (JSON)
└── services/                   # le code de l'application (FastAPI)
    ├── commun/evenements.py    # publier() et ecouter() : la boîte aux lettres Redis
    ├── films_seances/main.py
    ├── clients_reservations/main.py
    ├── avis_fidelite/main.py
    └── statistiques_films/main.py
```

## 8. Lancer le projet

Prérequis : Python 3.10 ou plus, Docker Desktop.

```bash
# 1. Démarrer MongoDB et Redis
docker compose up -d

# 2. Créer l'environnement Python (la première fois seulement)
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

Puis lancer chaque service dans **son propre terminal** (après `source .venv/bin/activate`), depuis la racine du projet :

| Service | Commande | Documentation interactive |
|---|---|---|
| `FilmsEtSeances` | `uvicorn services.films_seances.main:app --reload --port 8001` | http://localhost:8001/docs |
| `AvisEtFidelite` | `uvicorn services.avis_fidelite.main:app --reload --port 8002` | http://localhost:8002/docs |
| `ClientsEtReservations` | `uvicorn services.clients_reservations.main:app --reload --port 8003` | http://localhost:8003/docs |
| `StatistiquesFilms` | `uvicorn services.statistiques_films.main:app --reload --port 8004` | http://localhost:8004/docs |

Chaque service est un programme indépendant, avec son port, sa base MongoDB et sa boîte aux lettres Redis.

## 9. Commandes, requêtes et routes

Convention : une **commande** modifie des données et utilise **POST** ; une **requête** lit des données sans rien modifier et utilise **GET**.

### `FilmsEtSeances` (port 8001)

| Type | Nom | Route | Événement publié |
|---|---|---|---|
| Commande | AjouterFilm | `POST /films` | `FilmPublie` |
| Commande | ModifierFilm | `POST /films/{id_film}/modifier` | `FilmRenomme` (si le titre change) |
| Commande | RetirerFilm | `POST /films/{id_film}/retirer` | `FilmRetire` |
| Commande | CreerSalle | `POST /salles` | — |
| Commande | CreerSeance | `POST /seances` | `SeancePubliee` |
| Commande | ModifierSeance | `POST /seances/{id_seance}/modifier` | `SeanceModifiee` |
| Commande | AnnulerSeance | `POST /seances/{id_seance}/annuler` | `SeanceAnnulee` |
| Requête | ConsulterFilms | `GET /films` | |
| Requête | ConsulterDetailsFilm | `GET /films/{id_film}` | |
| Requête | ConsulterSeances | `GET /seances` | |
| Requête | ConsulterSalles | `GET /salles` | |

### `ClientsEtReservations` (port 8003)

| Type | Nom | Route | Événement publié |
|---|---|---|---|
| Commande | Inscription | `POST /auth/inscription` | — |
| Commande | Connexion | `POST /auth/connexion` | — |
| Commande | Deconnexion | `POST /auth/deconnexion` | — |
| Commande | ModifierProfilClient | `POST /clients/{id_client}/modifier` | — |
| Commande | DefinirTarifs | `POST /tarifs` | — |
| Commande | CreerReservation | `POST /reservations` | — |
| Commande | AnnulerReservation | `POST /reservations/{id_reservation}/annuler` | — |
| Commande | ValiderPresence | `POST /reservations/{id_reservation}/valider-presence` | `PresenceValidee` |
| Commande | AppliquerRecompense | `POST /reservations/{id_reservation}/appliquer-recompense` | `RecompenseUtilisee` |
| Requête | ConsulterMonProfil | `GET /clients/{id_client}` | |
| Requête | ConsulterPlacesDisponibles | `GET /seances/{id_seance}/places-disponibles` | |
| Requête | ConsulterMesReservations | `GET /reservations?id_client=...` | |
| Requête | CalculerPrixReservation | `GET /reservations/calculer-prix?id_client=...&id_seance=...&places=...` | |
| Requête | ConsulterSeancesReservables | `GET /seances-reservables` | |
| Requête | ConsulterRecompensesUtilisables | `GET /recompenses-utilisables?id_client=...` | |
| Requête | ConsulterMoi | `GET /auth/moi` (en-tête `Authorization: Bearer <jeton>`) | |

Événements reçus : `SeancePubliee`, `SeanceModifiee`, `SeanceAnnulee`, `FilmRenomme`, `RecompenseCreee`, `RecompenseDesactivee`.

### `AvisEtFidelite` (port 8002)

| Type | Nom | Route | Événement publié |
|---|---|---|---|
| Commande | AjouterAvis | `POST /avis` | `AvisPublie` |
| Commande | ModifierAvis | `POST /avis/{id_avis}/modifier` | `AvisModifie` (si la note change) |
| Commande | SupprimerAvis | `POST /avis/{id_avis}/supprimer` | `AvisSupprime` |
| Commande | EchangerPoints | `POST /recompenses` | `RecompenseCreee` |
| Commande | DesactiverRecompense | `POST /recompenses/{id_recompense}/desactiver` | `RecompenseDesactivee` |
| Requête | ConsulterAvisFilm | `GET /films/{id_film}/avis` | |
| Requête | ConsulterNoteMoyenne | `GET /films/{id_film}/note-moyenne` | |
| Requête | ConsulterMesPoints | `GET /fidelite/{id_client}` | |
| Requête | ConsulterMesRecompenses | `GET /recompenses?id_client=...` | |
| Requête | ConsulterFilmsAvisables | `GET /films-avisables` | |

Événements reçus : `FilmPublie`, `FilmRenomme`, `FilmRetire`, `PresenceValidee`, `RecompenseUtilisee`.

Les points de fidélité ne sont jamais envoyés par une commande : ils sont calculés par le service lui-même (+20 à la réception de `PresenceValidee`, +30 tous les 5 films, +5 à la publication d'un avis).

### `StatistiquesFilms` (port 8004)

Ce service de lecture n'a aucune commande.

| Type | Nom | Route |
|---|---|---|
| Requête | ConsulterFilmsLesMieuxNotes | `GET /films/mieux-notes?note_minimale=4&limite=10` |
| Requête | ConsulterEvaluationFilm | `GET /films/{id_film}/evaluation` |
| Requête | ConsulterEvaluations | `GET /evaluations` |

Événements reçus : `AvisPublie`, `AvisModifie`, `AvisSupprime`.

## 10. Règles métier et sécurités

- **Autonomie** : un service ne lit jamais la base d'un autre service ; il utilise ses réplicas (par exemple, une réservation est vérifiée avec `SeanceReservable`, sans appeler `FilmsEtSeances`).
- **Tarifs** : les montants sont des données (commande `DefinirTarifs`), pas du code. Le service vérifie le droit au tarif : `moins_26_ans` (âge < 26), `moins_14_ans` (âge < 14), `etudiant` (statut étudiant).
- **Récompenses** : 100 points donnent une réduction de 5 €, valable 90 jours, uniquement sur le tarif normal (`cumul_avec_tarif_reduit: false`) et une seule fois.
- **Avis** : note entre 1 et 5, un avis par client et par film, bonus de 5 points une seule fois par film.
- **Événements jamais perdus** : grâce au pattern Outbox, l'événement est enregistré dans la même transaction que l'agrégat, puis envoyé par le relais ; dans Redis, un message attend tant que le service récepteur ne l'a pas lu, et le marque-page `position:<Service>` évite de relire les anciens messages.
- **Événements jamais comptés deux fois** : `ecouter()` ignore les `id_evenement` déjà traités (ensemble Redis `traites:<Service>`), les points vérifient l'historique (une réservation ne rapporte des points qu'une fois) et `StatistiquesFilms` mémorise aussi les `id_evenement` déjà traités.

## 11. Limites connues

- Le titre stocké dans `EvaluationFilm` n'est mis à jour qu'au prochain `AvisPublie` (l'événement `FilmRenomme` n'est pas envoyé à `StatistiquesFilms`).
- Si une réservation avec récompense est annulée, la récompense n'est pas rendue au client.
- Les routes métier ne vérifient pas encore le jeton de session : la connexion protège l'interface, mais un appel direct à l'API reste possible.
- Comptes de démonstration créés au démarrage : `admin@cinebooking.fr` et un compte par client existant, avec le mot de passe `Cinema2026!`.

## 12. Technologies et principes

- JSON pour représenter les commandes, agrégats, réplicas, événements et projections ;
- Python et FastAPI pour implémenter chaque service ;
- MongoDB pour stocker les agrégats, les réplicas et la projection (une base par service) ;
- Redis (Streams et clés-valeurs) pour publier et lire les événements entre services ;
- Docker Compose pour lancer MongoDB et Redis ;
- architecture événementielle pour la communication asynchrone entre services ;
- réplication contrôlée des seules données nécessaires à chaque service ;
- projection en modèle de lecture pour répondre efficacement à une requête spécialisée ;
- Git et GitHub pour le travail collaboratif et le suivi des versions.
