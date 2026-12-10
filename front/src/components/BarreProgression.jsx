// Barre de progression avec libellé
export function BarreProgression({ valeur, maximum, libelle, detail }) {
  const pourcentage = Math.min(100, Math.round((valeur / maximum) * 100))
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span className="text-ecran">{libelle}</span>
        <span className="text-brume">{detail}</span>
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-salle" role="progressbar" aria-valuenow={pourcentage} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-gradient-to-r from-velours to-or transition-all duration-700" style={{ width: `${pourcentage}%` }} />
      </div>
    </div>
  )
}
