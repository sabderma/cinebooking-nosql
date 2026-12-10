import threading
from contextlib import asynccontextmanager
from datetime import date, timedelta
import uuid

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from pymongo import MongoClient
from pymongo.errors import DuplicateKeyError

from services.commun.evenements import (URL_MONGO, ajouter_a_outbox, ecouter,
                                        relayer_outbox, transaction)

from fastapi.middleware.cors import CORSMiddleware

# Le classeur MongoDB de CE service uniquement
mongo = MongoClient(URL_MONGO)
db = mongo["avis_db"]
films_avisables = db["films_avisables"]     # le replica
comptes_fidelite = db["comptes_fidelite"]
avis = db["avis"]
recompenses = db["recompenses"]
outbox = db["outbox"]          # Pattern Outbox : les evenements a envoyer

NOM_SERVICE = "AvisEtFidelite"

# Les regles de fidelite (les memes que dans commandes/service_avis_fidelite.json)
POINTS_FILM_VISIONNE = 20
POINTS_AVIS_PUBLIE = 5
BONUS_TOUS_LES_N_FILMS = 5
BONUS_POINTS = 30
SEUIL_RECOMPENSE = 100          # points necessaires pour une recompense
REDUCTION_EUROS = 5.00          # valeur de la recompense
VALIDITE_RECOMPENSE_JOURS = 90


# =====================================================================
# EVENEMENTS RECUS
# =====================================================================

def traiter_evenement(evenement):
    """Ce que fait le service quand il recoit un message."""
    print("Evenement recu :", evenement["evenement"], evenement["id_agregat"])

    if evenement["evenement"] == "FilmPublie":
        replica = evenement["nouvelle_valeur"]
        replica["type_donnee"] = "replica"
        replica["service_source"] = evenement["service_emetteur"]
        films_avisables.replace_one({"id_film": replica["id_film"]}, replica, upsert=True)

    elif evenement["evenement"] == "FilmRenomme":
        films_avisables.update_one({"id_film": evenement["id_agregat"]},
                                   {"$set": {"titre": evenement["nouvelle_valeur"]}})

    elif evenement["evenement"] == "FilmRetire":
        films_avisables.update_one({"id_film": evenement["id_agregat"]},
                                   {"$set": {"statut": evenement["nouvelle_valeur"]}})

    elif evenement["evenement"] == "PresenceValidee":
        ajouter_points_film(evenement)

    elif evenement["evenement"] == "RecompenseUtilisee":
        # La recompense a ete utilisee sur une reservation
        recompenses.update_one(
            {"id_recompense": evenement["id_agregat"]},
            {"$set": {"statut": "utilisee",
                      "id_reservation": evenement["contexte"]["id_reservation"]}})


# =====================================================================
# FIDELITE (fonctions d'aide)
# =====================================================================

def lire_compte(id_client, session=None):
    """Lit le compte fidelite du client, ou en prepare un vide."""
    compte = comptes_fidelite.find_one({"id_client": id_client}, {"_id": 0}, session=session)
    if compte is None:
        compte = {
            "id_client": id_client,
            "solde_points": 0,
            "nombre_films_visionnes": 0,
            "nombre_avis_publies": 0,
            "historique_points": [],
        }
    return compte


def ranger_compte(compte, session=None):
    comptes_fidelite.replace_one({"id_client": compte["id_client"]}, compte, upsert=True,
                                 session=session)


def ajouter_points_film(evenement):
    id_client = evenement["contexte"]["id_client"]
    id_reservation = evenement["id_agregat"]
    compte = lire_compte(id_client)

    # Securite : si cette reservation a deja rapporte des points, on ne fait rien
    for ligne in compte["historique_points"]:
        if ligne.get("id_reservation") == id_reservation:
            return

    # On applique NOS regles de fidelite
    compte["solde_points"] += POINTS_FILM_VISIONNE
    compte["nombre_films_visionnes"] += 1
    compte["historique_points"].append({
        "type": "film_visionne",
        "points": POINTS_FILM_VISIONNE,
        "id_reservation": id_reservation,
    })
    if compte["nombre_films_visionnes"] % BONUS_TOUS_LES_N_FILMS == 0:
        compte["solde_points"] += BONUS_POINTS
        compte["historique_points"].append({
            "type": "bonus_5_films",
            "points": BONUS_POINTS,
        })
    ranger_compte(compte)


def ajouter_points_avis(id_client, id_avis, id_film, session=None):
    compte = lire_compte(id_client, session)

    # Securite : un seul bonus d'avis par film (sinon on pourrait
    # supprimer puis republier pour gagner des points a l'infini)
    for ligne in compte["historique_points"]:
        if ligne["type"] == "avis_publie" and ligne.get("id_film") == id_film:
            return

    compte["solde_points"] += POINTS_AVIS_PUBLIE
    compte["nombre_avis_publies"] += 1
    compte["historique_points"].append({
        "type": "avis_publie",
        "points": POINTS_AVIS_PUBLIE,
        "id_avis": id_avis,
        "id_film": id_film,
    })
    ranger_compte(compte, session)


@asynccontextmanager
async def lifespan(app):
    # Au demarrage : on lance l'ecoute de la boite aux lettres en arriere-plan
    threading.Thread(target=ecouter, args=(NOM_SERVICE, traiter_evenement),
                     daemon=True).start()
    # Et le relais qui envoie les evenements de l'outbox vers Redis
    threading.Thread(target=relayer_outbox, args=(outbox,), daemon=True).start()
    # Idempotence : une cle de demande ne peut exister qu'une fois (index unique)
    try:
        recompenses.create_index("cle_idempotence", unique=True, sparse=True)
    except Exception as erreur:
        print("Index cle_idempotence non cree :", erreur)
    yield


app = FastAPI(title="Service AvisEtFidelite", lifespan=lifespan)

# CORS : autorise le front (port 5173) a appeler ce service
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# =====================================================================
# AVIS
# =====================================================================

# La COMMANDE AjouterAvis : pas de date ni de statut (le service les ajoute)
class CommandeAjouterAvis(BaseModel):
    id_avis: str
    id_client: str
    id_film: str
    note: int
    commentaire: str


# La COMMANDE ModifierAvis : on n'envoie QUE ce qui change
class CommandeModifierAvis(BaseModel):
    id_client: str
    note: int | None = None
    commentaire: str | None = None


# La COMMANDE SupprimerAvis
class CommandeSupprimerAvis(BaseModel):
    id_client: str


def verifier_note(note):
    if note < 1 or note > 5:
        raise HTTPException(status_code=400, detail="La note doit etre entre 1 et 5")


def trouver_avis_du_client(id_avis, id_client):
    """Cherche un avis publie et verifie qu'il appartient bien au client."""
    un_avis = avis.find_one({"id_avis": id_avis, "statut": "publie"}, {"_id": 0})
    if un_avis is None:
        raise HTTPException(status_code=404, detail="Avis introuvable")
    if un_avis["id_client"] != id_client:
        raise HTTPException(status_code=403, detail="Cet avis n'est pas a vous")
    return un_avis


# Commande AjouterAvis
@app.post("/avis")
def ajouter_avis(commande: CommandeAjouterAvis):
    verifier_note(commande.note)
    if avis.find_one({"id_avis": commande.id_avis}):
        raise HTTPException(status_code=400, detail="Cet avis existe deja")

    # On lit NOTRE replica : pas besoin d'appeler le service FilmsEtSeances
    film = films_avisables.find_one({"id_film": commande.id_film})
    if film is None:
        raise HTTPException(status_code=404, detail="Film introuvable")

    if avis.find_one({"id_client": commande.id_client, "id_film": commande.id_film,
                      "statut": "publie"}):
        raise HTTPException(status_code=400,
                            detail="Vous avez deja publie un avis sur ce film")

    # 1. On fabrique l'AGREGAT Avis : la commande + date et statut
    nouvel_avis = commande.model_dump()
    nouvel_avis["date_publication"] = date.today().isoformat()
    nouvel_avis["statut"] = "publie"
    # Pattern Outbox : agregat + evenement dans la MEME transaction
    with transaction(mongo) as session:
        avis.insert_one(nouvel_avis, session=session)
        nouvel_avis.pop("_id")

        # 2. Fidelite : +5 points (regle interne a CE service, pas d'evenement)
        ajouter_points_avis(commande.id_client, commande.id_avis, commande.id_film, session=session)

        # 3. On previent StatistiquesFilms
        ajouter_a_outbox(
            outbox, session,
            evenement="AvisPublie",
            service_emetteur=NOM_SERVICE,
            service_recepteur="StatistiquesFilms",
            agregat_modifie="EvaluationFilm",
            id_agregat=commande.id_film,
            operation="mise_a_jour",
            donnee_modifiee=["somme_notes", "nombre_avis", "note_moyenne"],
            nouvelle_valeur={
                "id_avis": commande.id_avis,
                "id_film": commande.id_film,
                "titre": film["titre"],
                "note": commande.note,
            },
        )
    return nouvel_avis


# Commande ModifierAvis
@app.post("/avis/{id_avis}/modifier")
def modifier_avis(id_avis: str, commande: CommandeModifierAvis):
    ancien_avis = trouver_avis_du_client(id_avis, commande.id_client)

    modifications = commande.model_dump(exclude_none=True)
    modifications.pop("id_client")
    if not modifications:
        raise HTTPException(status_code=400, detail="Aucune modification envoyee")
    if "note" in modifications:
        verifier_note(modifications["note"])

    # 1. On modifie NOTRE agregat Avis
    # Pattern Outbox : agregat + evenement dans la MEME transaction
    with transaction(mongo) as session:
        avis.update_one({"id_avis": id_avis}, {"$set": modifications}, session=session)

        # 2. Si la NOTE change, la moyenne doit etre recalculee
        nouvelle_note = modifications.get("note")
        if nouvelle_note is not None and nouvelle_note != ancien_avis["note"]:
            ajouter_a_outbox(
                outbox, session,
                evenement="AvisModifie",
                service_emetteur=NOM_SERVICE,
                service_recepteur="StatistiquesFilms",
                agregat_modifie="EvaluationFilm",
                id_agregat=ancien_avis["id_film"],
                operation="mise_a_jour",
                donnee_modifiee=["somme_notes", "note_moyenne"],
                ancienne_valeur={"note": ancien_avis["note"]},
                nouvelle_valeur={"id_avis": id_avis, "note": nouvelle_note},
            )
    return avis.find_one({"id_avis": id_avis}, {"_id": 0})


# Commande SupprimerAvis
@app.post("/avis/{id_avis}/supprimer")
def supprimer_avis(id_avis: str, commande: CommandeSupprimerAvis):
    ancien_avis = trouver_avis_du_client(id_avis, commande.id_client)

    # 1. On ne l'efface pas vraiment : son statut passe a "supprime"
    # Pattern Outbox : agregat + evenement dans la MEME transaction
    with transaction(mongo) as session:
        avis.update_one({"id_avis": id_avis}, {"$set": {"statut": "supprime"}}, session=session)

        # 2. On previent StatistiquesFilms
        ajouter_a_outbox(
            outbox, session,
            evenement="AvisSupprime",
            service_emetteur=NOM_SERVICE,
            service_recepteur="StatistiquesFilms",
            agregat_modifie="EvaluationFilm",
            id_agregat=ancien_avis["id_film"],
            operation="mise_a_jour",
            donnee_modifiee=["somme_notes", "nombre_avis", "note_moyenne"],
            ancienne_valeur={"id_avis": id_avis, "note": ancien_avis["note"]},
            nouvelle_valeur=None,
        )
    return {"id_avis": id_avis, "statut": "supprime"}


# =====================================================================
# RECOMPENSES
# =====================================================================

# La COMMANDE EchangerPoints
class CommandeEchangerPoints(BaseModel):
    id_client: str
    points_a_echanger: int
    # Idempotence : numero unique de la demande, genere par le front.
    # Si la meme demande revient (double clic, coupure reseau), on ne la refait pas.
    cle_idempotence: str | None = None


# La COMMANDE DesactiverRecompense
class CommandeDesactiverRecompense(BaseModel):
    motif: str


def trouver_recompense_par_cle(cle_idempotence):
    """Idempotence : retrouve la recompense deja creee pour cette demande (ou None)."""
    if not cle_idempotence:
        return None
    return recompenses.find_one({"cle_idempotence": cle_idempotence}, {"_id": 0})


# Commande EchangerPoints : 100 points -> une reduction de 5 euros
@app.post("/recompenses")
def echanger_points(commande: CommandeEchangerPoints):
    # Idempotence : cette demande a deja ete traitee -> on renvoie le MEME resultat,
    # sans creer une 2e recompense ni retirer les points une 2e fois
    deja_faite = trouver_recompense_par_cle(commande.cle_idempotence)
    if deja_faite:
        return deja_faite

    if commande.points_a_echanger != SEUIL_RECOMPENSE:
        raise HTTPException(status_code=400,
                            detail=f"Il faut echanger exactement {SEUIL_RECOMPENSE} points")
    compte = comptes_fidelite.find_one({"id_client": commande.id_client}, {"_id": 0})
    if compte is None or compte["solde_points"] < SEUIL_RECOMPENSE:
        raise HTTPException(status_code=400, detail="Pas assez de points")

    # 1. On fabrique l'AGREGAT Recompense (le service choisit l'identifiant)
    aujourd_hui = date.today()
    recompense = {
        "id_recompense": "REC-" + uuid.uuid4().hex[:6].upper(),
        "id_client": commande.id_client,
        "type": "reduction",
        "reduction_euros": REDUCTION_EUROS,
        "points_utilises": SEUIL_RECOMPENSE,
        "date_creation": aujourd_hui.isoformat(),
        "date_expiration": (aujourd_hui + timedelta(days=VALIDITE_RECOMPENSE_JOURS)).isoformat(),
        "statut": "disponible",
    }
    if commande.cle_idempotence:
        recompense["cle_idempotence"] = commande.cle_idempotence

    try:
        # Pattern Outbox : agregat + evenement dans la MEME transaction
        with transaction(mongo) as session:
            recompenses.insert_one(recompense, session=session)
            recompense.pop("_id")

            # 2. On retire les points du compte
            compte["solde_points"] -= SEUIL_RECOMPENSE
            compte["historique_points"].append({
                "type": "recompense_echangee",
                "points": -SEUIL_RECOMPENSE,
                "id_recompense": recompense["id_recompense"],
            })
            ranger_compte(compte, session=session)

            # 3. On previent ClientsEtReservations : creation du replica RecompenseUtilisable
            ajouter_a_outbox(
                outbox, session,
                evenement="RecompenseCreee",
                service_emetteur=NOM_SERVICE,
                service_recepteur="ClientsEtReservations",
                agregat_modifie="RecompenseUtilisable",
                id_agregat=recompense["id_recompense"],
                operation="creation",
                donnee_modifiee="RecompenseUtilisable",
                nouvelle_valeur={
                    "id_recompense": recompense["id_recompense"],
                    "id_client": recompense["id_client"],
                    "reduction_euros": recompense["reduction_euros"],
                    "date_expiration": recompense["date_expiration"],
                    "statut": "disponible",
                },
            )
    except DuplicateKeyError:
        # Deux demandes identiques au meme instant : MongoDB a refuse la 2e (index unique).
        # La transaction est annulee en entier, on renvoie la recompense deja creee.
        return trouver_recompense_par_cle(commande.cle_idempotence)
    return recompense


# Commande DesactiverRecompense
@app.post("/recompenses/{id_recompense}/desactiver")
def desactiver_recompense(id_recompense: str, commande: CommandeDesactiverRecompense):
    recompense = recompenses.find_one({"id_recompense": id_recompense}, {"_id": 0})
    if recompense is None:
        raise HTTPException(status_code=404, detail="Recompense introuvable")
    if recompense["statut"] != "disponible":
        raise HTTPException(status_code=400, detail="Cette recompense n'est plus disponible")

    # 1. On modifie NOTRE agregat
    # Pattern Outbox : agregat + evenement dans la MEME transaction
    with transaction(mongo) as session:
        recompenses.update_one({"id_recompense": id_recompense},
                               {"$set": {"statut": "desactivee", "motif": commande.motif}}, session=session)

        # 2. On previent ClientsEtReservations : mise a jour du replica
        ajouter_a_outbox(
            outbox, session,
            evenement="RecompenseDesactivee",
            service_emetteur=NOM_SERVICE,
            service_recepteur="ClientsEtReservations",
            agregat_modifie="RecompenseUtilisable",
            id_agregat=id_recompense,
            operation="mise_a_jour",
            donnee_modifiee="statut",
            nouvelle_valeur="desactivee",
        )
    return {"id_recompense": id_recompense, "statut": "desactivee"}


# =====================================================================
# REQUETES
# =====================================================================

@app.get("/films-avisables")
def consulter_films_avisables():
    return list(films_avisables.find({}, {"_id": 0}))


# Requete ConsulterAvisFilm
@app.get("/films/{id_film}/avis")
def consulter_avis_film(id_film: str):
    return list(avis.find({"id_film": id_film, "statut": "publie"}, {"_id": 0}))


# Requete ConsulterNoteMoyenne
@app.get("/films/{id_film}/note-moyenne")
def consulter_note_moyenne(id_film: str):
    notes = [a["note"] for a in avis.find({"id_film": id_film, "statut": "publie"})]
    moyenne = round(sum(notes) / len(notes), 2) if notes else 0
    return {"id_film": id_film, "nombre_avis": len(notes), "note_moyenne": moyenne}


# Requete ConsulterMesPoints
@app.get("/fidelite/{id_client}")
def consulter_mes_points(id_client: str):
    compte = comptes_fidelite.find_one({"id_client": id_client}, {"_id": 0})
    if compte is None:
        raise HTTPException(status_code=404, detail="Aucun compte fidelite pour ce client")
    return compte


# Requete ConsulterMesRecompenses
@app.get("/recompenses")
def consulter_mes_recompenses(id_client: str):
    return list(recompenses.find({"id_client": id_client}, {"_id": 0}))
