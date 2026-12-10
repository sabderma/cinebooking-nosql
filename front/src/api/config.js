// Configuration de la couche d'accès aux services.
// Tant que USE_MOCK vaut true, toutes les fonctions de src/api/ répondent avec les fausses données.
export const USE_MOCK = true

// Adresses des microservices, prêtes pour le branchement réel
export const URL_SERVICES = {
  films: 'http://localhost:8001', // FilmsEtSeances
  avis: 'http://localhost:8002', // AvisEtFidelite
  reservations: 'http://localhost:8003', // ClientsEtReservations
  statistiques: 'http://localhost:8004', // StatistiquesFilms
}

// Délai réseau simulé (ms)
const DELAI_MOCK = 300

// Exécute un traitement du faux back après un petit délai.
// Succès : copie profonde du résultat (pour ne jamais exposer les données en mémoire).
// Échec : rejet avec { status, detail }, comme le vrai back.
export function simuler(traitement) {
  if (!USE_MOCK) {
    return Promise.reject({ status: 500, detail: 'Branchement réel non implémenté : remplacer cette fonction par un fetch' })
  }
  return new Promise((resoudre, rejeter) => {
    setTimeout(() => {
      try {
        resoudre(structuredClone(traitement()))
      } catch (e) {
        rejeter(e?.status ? e : { status: 500, detail: String(e?.message ?? e) })
      }
    }, DELAI_MOCK)
  })
}


// Interrupteurs : true = vrai back, false = fausses données
export const BRANCHE = { auth: true, statistiques: true, films: true, reservations: true, avis: true }

// Appel réel d'un service : renvoie le JSON, ou rejette { status, detail } comme les mocks
export async function appeler(service, chemin, { methode = 'GET', query, corps, jeton } = {}) {
  const url = new URL(URL_SERVICES[service] + chemin)
  Object.entries(query ?? {}).forEach(([cle, valeur]) => {
    if (valeur === undefined || valeur === null || valeur === '') return
    ;[].concat(valeur).forEach((v) => url.searchParams.append(cle, v))
  })
  const entetes = {}
  if (corps !== undefined) entetes['Content-Type'] = 'application/json'
  if (jeton) entetes.Authorization = `Bearer ${jeton}`

  let reponse
  try {
    reponse = await fetch(url, {
      method: methode,
      headers: entetes,
      body: corps !== undefined ? JSON.stringify(corps) : undefined,
    })
  } catch {
    throw { status: 0, detail: `Service injoignable (${URL_SERVICES[service]}). Est-il lancé ?` }
  }
  const donnees = await reponse.json().catch(() => null)
  if (!reponse.ok) {
    throw { status: reponse.status, detail: typeof donnees?.detail === 'string' ? donnees.detail : 'Données invalides' }
  }
  return donnees
}