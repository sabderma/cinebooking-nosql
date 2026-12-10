import { useState } from 'react'
import { Champ } from './Champ'
import { RetourAction } from './Etats'

const VERSIONS = ['VF', 'VOST']
const AGES = [0, 10, 12, 16, 18]
const LISTES = ['pays', 'genres', 'acteurs']
const NOMBRES = ['annee_sortie', 'duree_minutes', 'age_minimum']

// Affiche neutre utilisée si aucune URL n'est saisie
const AFFICHE_PAR_DEFAUT =
  'data:image/svg+xml;charset=utf-8,' +
  encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600"><rect width="400" height="600" fill="#2a2531"/><text x="200" y="310" text-anchor="middle" font-family="Arial" font-size="28" fill="#a39dab">AFFICHE À VENIR</text></svg>')

// Film → valeurs du formulaire (listes en texte séparé par des virgules)
function versFormulaire(film) {
  if (!film) {
    return {
      id_film: '', titre: '', description: '', realisateur: '', pays: '', annee_sortie: String(new Date().getFullYear()),
      genres: '', duree_minutes: '', langue_originale: 'français', versions_disponibles: ['VF'], acteurs: '', age_minimum: '0',
      affiche_url: '',
    }
  }
  const valeurs = { ...film }
  LISTES.forEach((c) => (valeurs[c] = film[c].join(', ')))
  NOMBRES.forEach((c) => (valeurs[c] = String(film[c])))
  // Les affiches générées (data:) sont trop longues pour être éditées : champ vide = on garde l'actuelle
  if (film.affiche_url.startsWith('data:')) valeurs.affiche_url = ''
  return valeurs
}

// Valeurs du formulaire → Film (noms de champs du back)
function versFilm(valeurs, filmActuel) {
  const film = { ...valeurs }
  delete film.statut
  LISTES.forEach((c) => (film[c] = valeurs[c].split(',').map((x) => x.trim()).filter(Boolean)))
  NOMBRES.forEach((c) => (film[c] = Number(valeurs[c])))
  film.affiche_url = valeurs.affiche_url.trim() || filmActuel?.affiche_url || AFFICHE_PAR_DEFAUT
  return film
}

export function FormulaireFilm({ film, enCours, erreur, onEnregistrer, onAnnuler }) {
  const [valeurs, setValeurs] = useState(() => versFormulaire(film))
  const changer = (cle) => (e) => setValeurs({ ...valeurs, [cle]: e.target.value })
  const basculerVersion = (v) =>
    setValeurs({
      ...valeurs,
      versions_disponibles: valeurs.versions_disponibles.includes(v)
        ? valeurs.versions_disponibles.filter((x) => x !== v)
        : [...valeurs.versions_disponibles, v],
    })

  const envoyer = (e) => {
    e.preventDefault()
    const complet = versFilm(valeurs, film)
    // En modification, on n'envoie que les champs changés
    const modifications = film
      ? Object.fromEntries(Object.entries(complet).filter(([c, v]) => c !== 'id_film' && JSON.stringify(v) !== JSON.stringify(film[c])))
      : null
    onEnregistrer(complet, modifications)
  }

  return (
    <form className="carte grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4" onSubmit={envoyer}>
      <h3 className="text-2xl sm:col-span-2 lg:col-span-4">{film ? `Modifier « ${film.titre} »` : 'Nouveau film'}</h3>
      <Champ libelle="Identifiant" id="f-id">
        <input id="f-id" className="champ" value={valeurs.id_film} onChange={changer('id_film')} placeholder="F007" disabled={!!film} required />
      </Champ>
      <Champ libelle="Titre" id="f-titre" className="lg:col-span-3">
        <input id="f-titre" className="champ" value={valeurs.titre} onChange={changer('titre')} required />
      </Champ>
      <Champ libelle="Description" id="f-desc" className="sm:col-span-2 lg:col-span-4">
        <textarea id="f-desc" className="champ min-h-20" value={valeurs.description} onChange={changer('description')} required />
      </Champ>
      <Champ libelle="Réalisateur" id="f-real">
        <input id="f-real" className="champ" value={valeurs.realisateur} onChange={changer('realisateur')} required />
      </Champ>
      <Champ libelle="Pays (séparés par des virgules)" id="f-pays">
        <input id="f-pays" className="champ" value={valeurs.pays} onChange={changer('pays')} required />
      </Champ>
      <Champ libelle="Genres (virgules)" id="f-genres">
        <input id="f-genres" className="champ" value={valeurs.genres} onChange={changer('genres')} required />
      </Champ>
      <Champ libelle="Acteurs (virgules)" id="f-acteurs">
        <input id="f-acteurs" className="champ" value={valeurs.acteurs} onChange={changer('acteurs')} required />
      </Champ>
      <Champ libelle="Année de sortie" id="f-annee">
        <input id="f-annee" type="number" className="champ" value={valeurs.annee_sortie} onChange={changer('annee_sortie')} required />
      </Champ>
      <Champ libelle="Durée (minutes)" id="f-duree">
        <input id="f-duree" type="number" min="1" className="champ" value={valeurs.duree_minutes} onChange={changer('duree_minutes')} required />
      </Champ>
      <Champ libelle="Langue originale" id="f-langue">
        <input id="f-langue" className="champ" value={valeurs.langue_originale} onChange={changer('langue_originale')} required />
      </Champ>
      <Champ libelle="Âge minimum" id="f-age">
        <select id="f-age" className="champ" value={valeurs.age_minimum} onChange={changer('age_minimum')}>
          {AGES.map((a) => <option key={a} value={a}>{a === 0 ? 'Tous publics' : `-${a} ans`}</option>)}
        </select>
      </Champ>
      <fieldset>
        <legend className="etiquette">Versions disponibles</legend>
        <div className="flex gap-4 pt-1">
          {VERSIONS.map((v) => (
            <label key={v} className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="accent-[var(--color-or)]" checked={valeurs.versions_disponibles.includes(v)} onChange={() => basculerVersion(v)} />
              {v}
            </label>
          ))}
        </div>
      </fieldset>
      <Champ libelle="URL de l'affiche (facultatif)" id="f-affiche" className="sm:col-span-2 lg:col-span-3">
        <input id="f-affiche" className="champ" value={valeurs.affiche_url} onChange={changer('affiche_url')} placeholder={film ? "Vide = garder l'affiche actuelle" : 'Affiche neutre si vide'} />
      </Champ>
      <div className="sm:col-span-2 lg:col-span-4"><RetourAction erreur={erreur} /></div>
      <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
        <button className="btn-or" disabled={enCours || !valeurs.versions_disponibles.length}>{enCours ? 'Enregistrement…' : 'Enregistrer'}</button>
        <button type="button" className="btn-discret" onClick={onAnnuler}>Annuler</button>
      </div>
    </form>
  )
}
