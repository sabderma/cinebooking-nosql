import { useState } from 'react'
import { creerSalle, getSalles } from '../../api/films'
import { useDonnees } from '../../hooks/useDonnees'
import { useAction } from '../../hooks/useAction'
import { EtatChargement, EtatVide, RetourAction } from '../../components/Etats'
import { Badge } from '../../components/Badge'
import { Champ } from '../../components/Champ'

const VIDE = { id_salle: '', nom: '', nombre_rangees: '6', places_par_rangee: '10', equipements: '' }

export default function AdminSalles() {
  const salles = useDonnees(getSalles)
  const [valeurs, setValeurs] = useState(VIDE)
  const action = useAction()
  const changer = (cle) => (e) => setValeurs({ ...valeurs, [cle]: e.target.value })
  const rangees = Number(valeurs.nombre_rangees)
  const parRangee = Number(valeurs.places_par_rangee)

  const creer = async (e) => {
    e.preventDefault()
    const salle = {
      id_salle: valeurs.id_salle.trim(),
      nom: valeurs.nom.trim(),
      nombre_rangees: rangees,
      places_par_rangee: parRangee,
      nombre_places: rangees * parRangee,
      equipements: valeurs.equipements.split(',').map((x) => x.trim()).filter(Boolean),
    }
    const resultat = await action.executer(() => creerSalle(salle), `Salle « ${salle.nom} » créée.`)
    if (resultat) {
      setValeurs(VIDE)
      salles.recharger(true)
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[2fr_3fr]">
      <form className="carte h-fit space-y-4 p-5" onSubmit={creer}>
        <h2 className="text-2xl">Créer une salle</h2>
        <div className="grid grid-cols-2 gap-3">
          <Champ libelle="Identifiant" id="s-id">
            <input id="s-id" className="champ" value={valeurs.id_salle} onChange={changer('id_salle')} placeholder="S4" required />
          </Champ>
          <Champ libelle="Nom" id="s-nom">
            <input id="s-nom" className="champ" value={valeurs.nom} onChange={changer('nom')} placeholder="Salle 4" required />
          </Champ>
          <Champ libelle="Rangées (A à Z)" id="s-rangees">
            <input id="s-rangees" type="number" min="1" max="26" className="champ" value={valeurs.nombre_rangees} onChange={changer('nombre_rangees')} required />
          </Champ>
          <Champ libelle="Places par rangée" id="s-places">
            <input id="s-places" type="number" min="1" max="30" className="champ" value={valeurs.places_par_rangee} onChange={changer('places_par_rangee')} required />
          </Champ>
        </div>
        <Champ libelle="Équipements (virgules)" id="s-equip">
          <input id="s-equip" className="champ" value={valeurs.equipements} onChange={changer('equipements')} placeholder="3D, Dolby Atmos" />
        </Champ>
        <p className="text-sm text-brume">Capacité : <strong className="text-ecran">{rangees * parRangee || 0}</strong> places</p>
        <RetourAction erreur={action.erreur} succes={action.succes} />
        <button className="btn-or w-full" disabled={action.enCours}>{action.enCours ? 'Création…' : 'Créer la salle'}</button>
      </form>

      <EtatChargement {...salles}>
        {(liste) =>
          liste.length ? (
            <ul className="space-y-3">
              {liste.map((s) => (
                <li key={s.id_salle} className="carte p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">{s.nom} <span className="text-xs text-brume">{s.id_salle}</span></p>
                    <span className="text-sm text-brume">{s.nombre_rangees} × {s.places_par_rangee} = <strong className="text-ecran">{s.nombre_places}</strong> places</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">{s.equipements.map((e) => <Badge key={e}>{e}</Badge>)}</div>
                </li>
              ))}
            </ul>
          ) : (
            <EtatVide titre="Aucune salle" />
          )
        }
      </EtatChargement>
    </div>
  )
}
