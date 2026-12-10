import { useState } from 'react'

// Saisie d'un identifiant client (réservé à l'administration)
export function RechercheClient({ onRechercher }) {
  const [saisie, setSaisie] = useState('')
  return (
    <form
      className="carte flex flex-wrap items-end gap-3 p-4"
      onSubmit={(e) => {
        e.preventDefault()
        onRechercher(saisie.trim())
      }}
    >
      <div className="min-w-48 flex-1">
        <label className="etiquette" htmlFor="recherche-client">Identifiant client</label>
        <input id="recherche-client" className="champ" placeholder="ex. CLI001" value={saisie} onChange={(e) => setSaisie(e.target.value.toUpperCase())} required />
      </div>
      <button className="btn-or">Afficher</button>
    </form>
  )
}
