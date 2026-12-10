import { useState } from 'react'

// Affichage d'une note (décimale possible) sur 5 étoiles
export function Etoiles({ note, taille = 'text-base' }) {
  return (
    <span className={`inline-flex ${taille}`} aria-label={`${note} sur 5`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const remplissage = Math.max(0, Math.min(1, note - i + 1)) * 100
        return (
          <span key={i} className="relative text-salle-bord" aria-hidden="true">
            ★
            <span className="absolute inset-0 overflow-hidden text-or" style={{ width: `${remplissage}%` }}>★</span>
          </span>
        )
      })}
    </span>
  )
}

// Saisie d'une note entière de 1 à 5
export function SaisieEtoiles({ valeur, onChange }) {
  const [survol, setSurvol] = useState(0)
  const affichee = survol || valeur
  return (
    <div className="flex gap-1 text-3xl" role="radiogroup" aria-label="Note" onMouseLeave={() => setSurvol(0)}>
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          role="radio"
          aria-checked={valeur === i}
          aria-label={`${i} étoile${i > 1 ? 's' : ''}`}
          className={`transition hover:scale-110 ${i <= affichee ? 'text-or' : 'text-salle-bord'}`}
          onMouseEnter={() => setSurvol(i)}
          onClick={() => onChange(i)}
        >
          ★
        </button>
      ))}
    </div>
  )
}
