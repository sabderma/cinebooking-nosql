// Titre de page avec sous-titre et actions facultatives
export function EnTetePage({ titre, sousTitre, children }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-4xl sm:text-5xl">{titre}</h1>
        {sousTitre && <p className="mt-1 text-brume">{sousTitre}</p>}
      </div>
      {children}
    </div>
  )
}
