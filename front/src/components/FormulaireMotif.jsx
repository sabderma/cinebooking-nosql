import { useState } from 'react'

// Petit formulaire en ligne pour confirmer une action qui demande un motif
export function FormulaireMotif({ libelle, placeholder = 'Motif', enCours, onConfirmer, onAnnuler }) {
  const [motif, setMotif] = useState('')
  return (
    <form
      className="mt-3 flex flex-col gap-2 sm:flex-row"
      onSubmit={(e) => {
        e.preventDefault()
        onConfirmer(motif.trim())
      }}
    >
      <input className="champ" placeholder={placeholder} value={motif} onChange={(e) => setMotif(e.target.value)} autoFocus required />
      <div className="flex gap-2">
        <button className="btn-velours whitespace-nowrap" disabled={enCours || !motif.trim()}>
          {enCours ? '…' : libelle}
        </button>
        <button type="button" className="btn-discret" onClick={onAnnuler}>Retour</button>
      </div>
    </form>
  )
}
