import json
import time
import uuid
from contextlib import contextmanager
from datetime import datetime, timezone

import redis

# Connexion a Redis (la boite aux lettres)
# socket_timeout (10 s) doit etre plus long que l'attente de xread (block = 5 s)
r = redis.Redis(host="localhost", port=6379, decode_responses=True, socket_timeout=10)

# Adresse MongoDB commune aux 4 services.
# MongoDB tourne en replica set (rs0) : c'est obligatoire pour les transactions.
URL_MONGO = "mongodb://localhost:27017/?directConnection=true"


# =====================================================================
# FABRIQUER ET ENVOYER UN EVENEMENT
# =====================================================================

def construire_message(evenement, service_emetteur, service_recepteur, agregat_modifie,
                       id_agregat, operation, donnee_modifiee, nouvelle_valeur, contexte=None,
                       ancienne_valeur=None):
    """Fabrique le message d'un evenement (sans l'envoyer)."""
    message = {
        "evenement": evenement,
        "id_evenement": "EVT-" + uuid.uuid4().hex[:8].upper(),
        "date_emission": datetime.now(timezone.utc).isoformat(),
        "service_emetteur": service_emetteur,
        "service_recepteur": service_recepteur,
        "agregat_modifie": agregat_modifie,
        "id_agregat": id_agregat,
        "operation": operation,
        "donnee_modifiee": donnee_modifiee,
        "nouvelle_valeur": nouvelle_valeur,
    }
    if ancienne_valeur is not None:
        message["ancienne_valeur"] = ancienne_valeur
    if contexte is not None:
        message["contexte"] = contexte
    return message


def envoyer(message):
    """Depose un message deja fabrique dans la boite aux lettres du recepteur."""
    r.xadd("evenements:" + message["service_recepteur"],
           {"data": json.dumps(message, ensure_ascii=False)})


def publier(**champs):
    """Envoi DIRECT vers Redis (sans outbox). Garde pour compatibilite :
    les services utilisent maintenant ajouter_a_outbox()."""
    message = construire_message(**champs)
    envoyer(message)
    return message


# =====================================================================
# PATTERN OUTBOX
# L'agregat et l'evenement sont ecrits dans la MEME transaction MongoDB :
# soit les deux sont enregistres, soit aucun. Un relais envoie ensuite
# les evenements de la collection "outbox" vers Redis.
# =====================================================================

@contextmanager
def transaction(mongo):
    """Ouvre une transaction MongoDB.
    Tout ce qui est ecrit avec session=session est valide ENSEMBLE a la fin du bloc,
    ou annule en entier si une erreur se produit."""
    with mongo.start_session() as session:
        with session.start_transaction():
            yield session


def ajouter_a_outbox(outbox, session, **champs):
    """Range l'evenement dans la boite d'envoi, DANS la transaction en cours."""
    message = construire_message(**champs)
    outbox.insert_one({
        "message": message,
        "envoye": False,
        "date_creation": datetime.now(timezone.utc),
    }, session=session)
    return message


def relayer_outbox(outbox):
    """Le relais (le facteur) : envoie vers Redis les evenements pas encore envoyes,
    dans l'ordre, puis les marque comme envoyes."""
    while True:
        try:
            for doc in outbox.find({"envoye": False}).sort("date_creation", 1):
                envoyer(doc["message"])
                outbox.update_one({"_id": doc["_id"]},
                                  {"$set": {"envoye": True,
                                            "date_envoi": datetime.now(timezone.utc)}})
        except Exception as erreur:
            # Redis ou MongoDB injoignable : les evenements restent dans l'outbox
            print("Relais outbox : nouvel essai dans 2 secondes (", erreur, ")")
            time.sleep(2)
        time.sleep(1)


# =====================================================================
# RECEVOIR LES EVENEMENTS
# =====================================================================

def ecouter(service_recepteur, traiter):
    """Lit en boucle la boite aux lettres d'un service et traite chaque evenement."""
    flux = "evenements:" + service_recepteur
    # Cle-valeur dans Redis : le dernier message deja lu par ce service
    cle_position = "position:" + service_recepteur
    # Ensemble Redis : les id_evenement deja traites (le relais peut renvoyer un doublon)
    cle_traites = "traites:" + service_recepteur
    dernier_id = None

    while True:
        try:
            # On lit le marque-page ICI (et pas avant la boucle) :
            # si Redis n'est pas encore pret au demarrage, on reessaie
            if dernier_id is None:
                dernier_id = r.get(cle_position) or "0"

            reponse = r.xread({flux: dernier_id}, block=5000)
            for _nom_flux, messages in reponse:
                for id_message, champs in messages:
                    try:
                        message = json.loads(champs["data"])
                        # Doublon possible avec l'outbox : on ne traite qu'une fois
                        if r.sismember(cle_traites, message["id_evenement"]):
                            print("Doublon ignore :", message["id_evenement"])
                        else:
                            traiter(message)
                            r.sadd(cle_traites, message["id_evenement"])
                    except Exception as erreur:
                        print("Erreur pendant le traitement de", id_message, ":", erreur)
                    dernier_id = id_message
                    r.set(cle_position, dernier_id)

        except redis.exceptions.TimeoutError:
            # Pas de nouveau message pendant l'attente : ce n'est pas une erreur
            continue
        except redis.exceptions.RedisError as erreur:
            print("Redis injoignable (", erreur, "), nouvel essai dans 2 secondes...")
            time.sleep(2)
