import { useState } from 'react'
import { annulerSeance, creerSeance, getFilms, getSalles, getSeances, modifierSeance } from '../../api/films'
import { useDonnees } from '../../hooks/useDonnees'
import { useAction } from '../../hooks/useAction'
import { EtatChargement, EtatVide, RetourAction } from '../../components/Etats'
import { Badge, BadgeStatut } from '../../components/Badge'
import { Champ } from '../../components/Champ'
import { FormulaireMotif } from '../../components/FormulaireMotif'
import { aujourdhui, formatDate, formatHeure, genererId } from '../../utils/format'

export default function AdminSeances() {
  const donnees = useDonnees(() => Promise.all([getSeances(), getFilms(), getSalles()]))

  return (
    <EtatChargement {...donnees}>
      {([seances, films, salles]) => {
        const futures = seances
          .filter((s) => s.date >= aujourdhui())
          .sort((a, b) => `${a.date}${a.heure_debut}`.localeCompare(`${b.date}${b.heure_debut}`))
        return (
          <div className="grid gap-8 lg:grid-cols-[2fr_3fr]">
            <FormulaireSeance films={films.filter((f) => f.statut === 'a_l_affiche')} salles={salles} onCree={() => donnees.recharger(true)} />
            <section>
              <h2 className="mb-3 text-2xl">Séances à venir</h2>
              {futures.length ? (
                <ul className="space-y-3">
                  {futures.map((s) => (
                    <LigneSeance
                      key={s.id_seance}
                      seance={s}
                      film={films.find((f) => f.id_film === s.id_film)}
                      salle={salles.find((x) => x.id_salle === s.id_salle)}
                      onChange={() => donnees.recharger(true)}
                    />
                  ))}
                </ul>
              ) : (
                <EtatVide titre="Aucune séance à venir" />
              )}
            </section>
          </div>
        )
      }}
    </EtatChargement>
  )
}

function FormulaireSeance({ films, salles, onCree }) {
  const [valeurs, setValeurs] = useState({
    id_film: films[0]?.id_film ?? '', id_salle: salles[0]?.id_salle ?? '', date: aujourdhui(), heure_debut: '20:00', version: '', format: '2D',
  })
  const action = useAction()
  const film = films.find((f) => f.id_film === valeurs.id_film)
  const version = film?.versions_disponibles.includes(valeurs.version) ? valeurs.version : film?.versions_disponibles[0] ?? ''
  const changer = (cle) => (e) => setValeurs({ ...valeurs, [cle]: e.target.value })

  const creer = async (e) => {
    e.preventDefault()
    const seance = { id_seance: genererId('SEA'), ...valeurs, version }
    const resultat = await action.executer(() => creerSeance(seance), (s) => `Séance ${s.id_seance} programmée. Pensez à définir ses tarifs.`)
    if (resultat) onCree()
  }

  return (
    <form className="carte h-fit space-y-4 p-5" onSubmit={creer}>
      <h2 className="text-2xl">Programmer une séance</h2>
      <Champ libelle="Film" id="se-film">
        <select id="se-film" className="champ" value={valeurs.id_film} onChange={changer('id_film')} required>
          {films.map((f) => <option key={f.id_film} value={f.id_film}>{f.titre}</option>)}
        </select>
      </Champ>
      <Champ libelle="Salle" id="se-salle">
        <select id="se-salle" className="champ" value={valeurs.id_salle} onChange={changer('id_salle')} required>
          {salles.map((s) => <option key={s.id_salle} value={s.id_salle}>{s.nom}</option>)}
        </select>
      </Champ>
      <div className="grid grid-cols-2 gap-3">
        <Champ libelle="Date" id="se-date">
          <input id="se-date" type="date" min={aujourdhui()} className="champ" value={valeurs.date} onChange={changer('date')} required />
        </Champ>
        <Champ libelle="Heure" id="se-heure">
          <input id="se-heure" type="time" className="champ" value={valeurs.heure_debut} onChange={changer('heure_debut')} required />
        </Champ>
        <Champ libelle="Version" id="se-version">
          <select id="se-version" className="champ" value={version} onChange={changer('version')}>
            {film?.versions_disponibles.map((v) => <option key={v}>{v}</option>)}
          </select>
        </Champ>
        <Champ libelle="Format" id="se-format">
          <select id="se-format" className="champ" value={valeurs.format} onChange={changer('format')}>
            <option>2D</option>
            <option>3D</option>
          </select>
        </Champ>
      </div>
      <RetourAction erreur={action.erreur} succes={action.succes} />
      <button className="btn-or w-full" disabled={action.enCours || !films.length}>{action.enCours ? 'Création…' : 'Programmer'}</button>
    </form>
  )
}

function LigneSeance({ seance, film, salle, onChange }) {
  const [mode, setMode] = useState(null) // null | 'modifier' | 'annuler'
  const [date, setDate] = useState(seance.date)
  const [heure, setHeure] = useState(seance.heure_debut)
  const action = useAction()
  const annulee = seance.statut === 'annulee'

  const terminer = (resultat) => {
    if (!resultat) return
    setMode(null)
    onChange()
  }

  const modifier = async (e) => {
    e.preventDefault()
    // Seuls les champs changés sont envoyés
    const corps = {}
    if (date !== seance.date) corps.date = date
    if (heure !== seance.heure_debut) corps.heure_debut = heure
    terminer(await action.executer(() => modifierSeance(seance.id_seance, corps), 'Séance modifiée.'))
  }

  const annuler = async (motif) =>
    terminer(await action.executer(() => annulerSeance(seance.id_seance, { motif }), (r) => `Séance annulée (${r.motif}).`))

  return (
    <li className={`carte p-4 ${annulee ? 'opacity-60' : ''}`}>
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{film?.titre} <span className="text-xs text-brume">{seance.id_seance}</span></p>
          <p className="text-sm capitalize text-brume">
            {formatDate(seance.date)} · {formatHeure(seance.heure_debut)} · {salle?.nom}
          </p>
        </div>
        <Badge>{seance.version} · {seance.format}</Badge>
        <BadgeStatut statut={seance.statut} />
        {!annulee && !mode && (
          <div className="flex gap-2">
            <button className="btn-discret" onClick={() => { action.reinitialiser(); setMode('modifier') }}>Modifier</button>
            <button className="btn-discret" onClick={() => { action.reinitialiser(); setMode('annuler') }}>Annuler</button>
          </div>
        )}
      </div>

      {mode === 'modifier' && (
        <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={modifier}>
          <input type="date" aria-label="Nouvelle date" className="champ !w-auto" value={date} onChange={(e) => setDate(e.target.value)} />
          <input type="time" aria-label="Nouvelle heure" className="champ !w-auto" value={heure} onChange={(e) => setHeure(e.target.value)} />
          <button className="btn-or" disabled={action.enCours || (date === seance.date && heure === seance.heure_debut)}>Enregistrer</button>
          <button type="button" className="btn-discret" onClick={() => setMode(null)}>Retour</button>
        </form>
      )}
      {mode === 'annuler' && (
        <FormulaireMotif
          libelle="Annuler la séance"
          placeholder="Motif (ex. panne du projecteur)"
          enCours={action.enCours}
          onConfirmer={annuler}
          onAnnuler={() => setMode(null)}
        />
      )}
      {(action.erreur || action.succes) && <div className="mt-3"><RetourAction erreur={action.erreur} succes={action.succes} /></div>}
    </li>
  )
}
