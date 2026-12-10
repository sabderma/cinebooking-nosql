// Champ de formulaire avec son étiquette
export function Champ({ libelle, id, children, className = '' }) {
  return (
    <div className={className}>
      <label className="etiquette" htmlFor={id}>{libelle}</label>
      {children}
    </div>
  )
}
