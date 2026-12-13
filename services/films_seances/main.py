import threading
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from pymongo import MongoClient

from services.commun.evenements import URL_MONGO, ajouter_a_outbox, relayer_outbox, transaction

from fastapi.middleware.cors import CORSMiddleware


# Le classeur MongoDB de CE service, avec 3 tiroirs (collections)
mongo = MongoClient(URL_MONGO)
db = mongo["films_db"]
films = db["films"]
salles = db["salles"]
seances = db["seances"]
outbox = db["outbox"]          # Pattern Outbox : les evenements a envoyer

NOM_SERVICE = "FilmsEtSeances"


@asynccontextmanager
async def lifespan(app):
    # Au demarrage : le relais envoie les evenements de l'outbox vers Redis
    threading.Thread(target=relayer_outbox, args=(outbox,), daemon=True).start()
    yield


# Le guichet du service
app = FastAPI(title="Service FilmsEtSeances", lifespan=lifespan)

# CORS : autorise le front (port 5173) a appeler ce service
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# =====================================================================
# FILMS
# =====================================================================

# Commande AjouterFilm (ici, commande et agregat ont presque les memes champs)
class Film(BaseModel):
    id_film: str
    titre: str
    description: str
    realisateur: str
    pays: list[str]
    annee_sortie: int
    genres: list[str]
    duree_minutes: int
    langue_originale: str
    versions_disponibles: list[str]
    acteurs: list[str]
    age_minimum: int
    affiche_url: str
    statut: str = "a_l_affiche"


# Commande ModifierFilm : on n'envoie QUE les champs a changer
class CommandeModifierFilm(BaseModel):
    titre: str | None = None
    description: str | None = None
    realisateur: str | None = None
    pays: list[str] | None = None
    annee_sortie: int | None = None
    genres: list[str] | None = None
    duree_minutes: int | None = None
    langue_originale: str | None = None
    versions_disponibles: list[str] | None = None
    acteurs: list[str] | None = None
    age_minimum: int | None = None
    affiche_url: str | None = None


def trouver_film(id_film):
    film = films.find_one({"id_film": id_film}, {"_id": 0})
    if film is None:
        raise HTTPException(status_code=404, detail="Film introuvable")
    return film


# Commande AjouterFilm
@app.post("/films")
def ajouter_film(film: Film):
    if films.find_one({"id_film": film.id_film}):
        raise HTTPException(status_code=400, detail="Ce film existe deja")

    # 1. On range la fiche dans NOTRE MongoDB
    # Pattern Outbox : agregat + evenement dans la MEME transaction
    with transaction(mongo) as session:
        films.insert_one(film.model_dump(), session=session)

        # 2. On previent AvisEtFidelite : creation du replica FilmAvisable
        ajouter_a_outbox(
            outbox, session,
            evenement="FilmPublie",
            service_emetteur=NOM_SERVICE,
            service_recepteur="AvisEtFidelite",
            agregat_modifie="FilmAvisable",
            id_agregat=film.id_film,
            operation="creation",
            donnee_modifiee="FilmAvisable",
            nouvelle_valeur={
                "id_film": film.id_film,
                "titre": film.titre,
                "statut": film.statut,
            },
        )
    return film


# Commande ModifierFilm
@app.post("/films/{id_film}/modifier")
def modifier_film(id_film: str, commande: CommandeModifierFilm):
    ancien_film = trouver_film(id_film)

    # On garde seulement les champs envoyes
    modifications = commande.model_dump(exclude_none=True)
    if not modifications:
        raise HTTPException(status_code=400, detail="Aucune modification envoyee")

    # 1. On modifie NOTRE agregat Film
    # Pattern Outbox : agregat + evenement dans la MEME transaction
    with transaction(mongo) as session:
        films.update_one({"id_film": id_film}, {"$set": modifications}, session=session)

        # 2. Si le TITRE a change, les replicas doivent etre mis a jour
        nouveau_titre = modifications.get("titre")
        if nouveau_titre and nouveau_titre != ancien_film["titre"]:
            # Le titre est copie dans 2 services : on previent les deux
            ajouter_a_outbox(
                outbox, session,
                evenement="FilmRenomme",
                service_emetteur=NOM_SERVICE,
                service_recepteur="AvisEtFidelite",
                agregat_modifie="FilmAvisable",
                id_agregat=id_film,
                operation="mise_a_jour",
                donnee_modifiee="titre",
                nouvelle_valeur=nouveau_titre,
            )
            ajouter_a_outbox(
                outbox, session,
                evenement="FilmRenomme",
                service_emetteur=NOM_SERVICE,
                service_recepteur="ClientsEtReservations",
                agregat_modifie="SeanceReservable",
                id_agregat=id_film,
                operation="mise_a_jour",
                donnee_modifiee="film.titre",
                nouvelle_valeur=nouveau_titre,
            )
            # On previent egalement le service des statistiques
            ajouter_a_outbox(
                outbox, session,
                evenement="FilmRenomme",
                service_emetteur=NOM_SERVICE,
                service_recepteur="StatistiquesFilms",
                agregat_modifie="EvaluationFilm",
                id_agregat=id_film,
                operation="mise_a_jour",
                donnee_modifiee="titre",
                nouvelle_valeur=nouveau_titre,
            )

    return trouver_film(id_film)


# Commande RetirerFilm
@app.post("/films/{id_film}/retirer")
def retirer_film(id_film: str):
    film = trouver_film(id_film)
    if film["statut"] == "retire":
        raise HTTPException(status_code=400, detail="Ce film est deja retire")

    # 1. On modifie NOTRE agregat : seul le statut change
    # Pattern Outbox : agregat + evenement dans la MEME transaction
    with transaction(mongo) as session:
        films.update_one({"id_film": id_film}, {"$set": {"statut": "retire"}}, session=session)

        # 2. On previent AvisEtFidelite : mise a jour du replica FilmAvisable
        ajouter_a_outbox(
            outbox, session,
            evenement="FilmRetire",
            service_emetteur=NOM_SERVICE,
            service_recepteur="AvisEtFidelite",
            agregat_modifie="FilmAvisable",
            id_agregat=id_film,
            operation="mise_a_jour",
            donnee_modifiee="statut",
            nouvelle_valeur="retire",
        )
    return {"id_film": id_film, "statut": "retire"}


# Requete ConsulterFilms
@app.get("/films")
def consulter_films(statut: str = "a_l_affiche"):
    return list(films.find({"statut": statut}, {"_id": 0}))


# Requete ConsulterDetailsFilm
@app.get("/films/{id_film}")
def consulter_details_film(id_film: str):
    return trouver_film(id_film)


# =====================================================================
# SALLES
# =====================================================================

# Commande CreerSalle (ici, commande et agregat ont les memes champs)
class Salle(BaseModel):
    id_salle: str
    nom: str
    nombre_rangees: int
    places_par_rangee: int
    nombre_places: int
    equipements: list[str]


@app.post("/salles")
def creer_salle(salle: Salle):
    if salles.find_one({"id_salle": salle.id_salle}):
        raise HTTPException(status_code=400, detail="Cette salle existe deja")
    if salle.nombre_places != salle.nombre_rangees * salle.places_par_rangee:
        raise HTTPException(status_code=400,
                            detail="nombre_places doit valoir nombre_rangees x places_par_rangee")
    salles.insert_one(salle.model_dump())
    return salle


@app.get("/salles")
def consulter_salles():
    return list(salles.find({}, {"_id": 0}))


# =====================================================================
# SEANCES
# =====================================================================

# La COMMANDE CreerSeance : ce que l'utilisateur envoie (pas de statut)
class CommandeCreerSeance(BaseModel):
    id_seance: str
    id_film: str
    id_salle: str
    date: str
    heure_debut: str
    version: str
    format: str


# La COMMANDE ModifierSeance : on n'envoie QUE ce qui change
class CommandeModifierSeance(BaseModel):
    date: str | None = None
    heure_debut: str | None = None


# La COMMANDE AnnulerSeance : juste un motif
class CommandeAnnulerSeance(BaseModel):
    motif: str


def trouver_seance(id_seance):
    seance = seances.find_one({"id_seance": id_seance}, {"_id": 0})
    if seance is None:
        raise HTTPException(status_code=404, detail="Seance introuvable")
    return seance


@app.post("/seances")
def creer_seance(commande: CommandeCreerSeance):
    # 1. Verifications : la seance n'existe pas, le film et la salle existent
    if seances.find_one({"id_seance": commande.id_seance}):
        raise HTTPException(status_code=400, detail="Cette seance existe deja")
    film = trouver_film(commande.id_film)
    if film["statut"] == "retire":
        raise HTTPException(status_code=400, detail="Ce film est retire")
    if commande.version not in film["versions_disponibles"]:
        raise HTTPException(status_code=400, detail="Version non disponible pour ce film")
    salle = salles.find_one({"id_salle": commande.id_salle})
    if salle is None:
        raise HTTPException(status_code=404, detail="Salle introuvable")

    # 2. On fabrique l'AGREGAT Seance : la commande + le statut ajoute par le service
    seance = commande.model_dump()
    seance["statut"] = "programmee"
    # Pattern Outbox : agregat + evenement dans la MEME transaction
    with transaction(mongo) as session:
        seances.insert_one(seance, session=session)
        seance.pop("_id")

        # 3. On previent ClientsEtReservations : creation du replica SeanceReservable
        ajouter_a_outbox(
            outbox, session,
            evenement="SeancePubliee",
            service_emetteur=NOM_SERVICE,
            service_recepteur="ClientsEtReservations",
            agregat_modifie="SeanceReservable",
            id_agregat=commande.id_seance,
            operation="creation",
            donnee_modifiee="SeanceReservable",
            nouvelle_valeur={
                "id_seance": commande.id_seance,
                "film": {"id_film": film["id_film"], "titre": film["titre"]},
                "salle": {
                    "id_salle": salle["id_salle"],
                    "nom": salle["nom"],
                    "nombre_places": salle["nombre_places"],
                },
                "date": commande.date,
                "heure_debut": commande.heure_debut,
                "version": commande.version,
                "format": commande.format,
                "statut": "programmee",
            },
        )
    return seance


# Commande ModifierSeance
@app.post("/seances/{id_seance}/modifier")
def modifier_seance(id_seance: str, commande: CommandeModifierSeance):
    seance = trouver_seance(id_seance)
    if seance["statut"] == "annulee":
        raise HTTPException(status_code=400, detail="Une seance annulee ne peut pas etre modifiee")

    modifications = commande.model_dump(exclude_none=True)
    if not modifications:
        raise HTTPException(status_code=400, detail="Aucune modification envoyee")

    # 1. On modifie NOTRE agregat Seance
    # Pattern Outbox : agregat + evenement dans la MEME transaction
    with transaction(mongo) as session:
        seances.update_one({"id_seance": id_seance}, {"$set": modifications}, session=session)

        # 2. Un evenement SeanceModifiee par donnee modifiee
        for champ, valeur in modifications.items():
            ajouter_a_outbox(
                outbox, session,
                evenement="SeanceModifiee",
                service_emetteur=NOM_SERVICE,
                service_recepteur="ClientsEtReservations",
                agregat_modifie="SeanceReservable",
                id_agregat=id_seance,
                operation="mise_a_jour",
                donnee_modifiee=champ,
                nouvelle_valeur=valeur,
            )
    return trouver_seance(id_seance)


# Commande AnnulerSeance
@app.post("/seances/{id_seance}/annuler")
def annuler_seance(id_seance: str, commande: CommandeAnnulerSeance):
    seance = trouver_seance(id_seance)
    if seance["statut"] == "annulee":
        raise HTTPException(status_code=400, detail="Cette seance est deja annulee")

    # 1. On modifie NOTRE agregat : seul le statut change
    # Pattern Outbox : agregat + evenement dans la MEME transaction
    with transaction(mongo) as session:
        seances.update_one({"id_seance": id_seance}, {"$set": {"statut": "annulee"}}, session=session)

        # 2. On previent ClientsEtReservations : mise a jour du replica
        ajouter_a_outbox(
            outbox, session,
            evenement="SeanceAnnulee",
            service_emetteur=NOM_SERVICE,
            service_recepteur="ClientsEtReservations",
            agregat_modifie="SeanceReservable",
            id_agregat=id_seance,
            operation="mise_a_jour",
            donnee_modifiee="statut",
            nouvelle_valeur="annulee",
            contexte={"motif": commande.motif},
        )
    return {"id_seance": id_seance, "statut": "annulee", "motif": commande.motif}


# Requete ConsulterSeances (filtres facultatifs)
@app.get("/seances")
def consulter_seances(id_film: str | None = None, date: str | None = None,
                      version: str | None = None):
    filtre = {}
    if id_film:
        filtre["id_film"] = id_film
    if date:
        filtre["date"] = date
    if version:
        filtre["version"] = version
    return list(seances.find(filtre, {"_id": 0}))