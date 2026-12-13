import threading
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from pymongo import MongoClient

from services.commun.evenements import URL_MONGO, ecouter

from fastapi.middleware.cors import CORSMiddleware

# Le classeur MongoDB de CE service uniquement
db = MongoClient(URL_MONGO)["statistiques_db"]
evaluations = db["evaluations_films"]          # la projection EvaluationFilm
evenements_traites = db["evenements_traites"]  # pour ne jamais compter 2 fois

NOM_SERVICE = "StatistiquesFilms"


# =====================================================================
# EVENEMENTS RECUS (depuis AvisEtFidelite, via Redis)
# =====================================================================

def traiter_evenement(evenement):
    print("Evenement recu :", evenement["evenement"], evenement["id_agregat"])

    # Securite : si ce message a deja ete compte, on ne fait rien
    if evenements_traites.find_one({"id_evenement": evenement["id_evenement"]}):
        print("  -> deja traite, ignore")
        return

    id_film = evenement["id_agregat"]
    nom = evenement["evenement"]

    if nom == "AvisPublie":
        # somme_notes += note ; nombre_avis += 1
        nouvel_avis = evenement["nouvelle_valeur"]
        evaluations.update_one(
            {"id_film": id_film},
            {"$inc": {"somme_notes": nouvel_avis["note"], "nombre_avis": 1},
             "$set": {"titre": nouvel_avis["titre"]}},
            upsert=True)

    elif nom == "AvisModifie":
        # somme_notes += nouvelle note - ancienne note
        difference = evenement["nouvelle_valeur"]["note"] - evenement["ancienne_valeur"]["note"]
        evaluations.update_one({"id_film": id_film},
                               {"$inc": {"somme_notes": difference}})

    elif nom == "AvisSupprime":
        # somme_notes -= note ; nombre_avis -= 1
        ancienne_note = evenement["ancienne_valeur"]["note"]
        evaluations.update_one({"id_film": id_film},
                               {"$inc": {"somme_notes": -ancienne_note, "nombre_avis": -1}})
    elif nom == "FilmRenomme":
        nouveau_titre = evenement["nouvelle_valeur"]
        evaluations.update_one(
            {"id_film": id_film},
            {"$set": {"titre": nouveau_titre}}
        )

    else:
        return

    recalculer_moyenne(id_film)
    evenements_traites.insert_one({"id_evenement": evenement["id_evenement"]})


def recalculer_moyenne(id_film):
    """note_moyenne = somme_notes / nombre_avis (0 si aucun avis)."""
    evaluation = evaluations.find_one({"id_film": id_film})
    if evaluation is None:
        return
    if evaluation["nombre_avis"] > 0:
        moyenne = round(evaluation["somme_notes"] / evaluation["nombre_avis"], 2)
    else:
        moyenne = 0
    evaluations.update_one({"id_film": id_film}, {"$set": {"note_moyenne": moyenne}})


@asynccontextmanager
async def lifespan(app):
    threading.Thread(target=ecouter, args=(NOM_SERVICE, traiter_evenement),
                     daemon=True).start()
    yield


app = FastAPI(title="Service StatistiquesFilms", lifespan=lifespan)

# CORS : autorise le front (port 5173) a appeler ce service
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# =====================================================================
# REQUETES (ce service ne fait QUE de la lecture : aucune commande)
# =====================================================================

# Requete ConsulterFilmsLesMieuxNotes
@app.get("/films/mieux-notes")
def consulter_films_les_mieux_notes(note_minimale: float = 4.0, limite: int = 10):
    curseur = (evaluations
               .find({"note_moyenne": {"$gte": note_minimale}, "nombre_avis": {"$gt": 0}},
                     {"_id": 0})
               .sort("note_moyenne", -1)
               .limit(limite))
    return list(curseur)


# Requete ConsulterEvaluationFilm
@app.get("/films/{id_film}/evaluation")
def consulter_evaluation_film(id_film: str):
    evaluation = evaluations.find_one({"id_film": id_film}, {"_id": 0})
    if evaluation is None:
        raise HTTPException(status_code=404, detail="Aucune evaluation pour ce film")
    return evaluation


# Toutes les evaluations (pour verifier)
@app.get("/evaluations")
def consulter_evaluations():
    return list(evaluations.find({}, {"_id": 0}))