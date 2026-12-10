// Composants d'état communs à tous les écrans : chargement, erreur, liste vide, message.

export function Chargement({ texte = 'Chargement…' }) {
  return (
    <div className="flex items-center gap-3 py-10 text-brume" role="status">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-or border-t-transparent" />
      {texte}
    </div>
  )
}

export function MessageErreur({ detail, onReessayer }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-velours/60 bg-velours/10 px-4 py-3 text-sm" role="alert">
      <span><strong className="text-velours brightness-150">Erreur : </strong>{detail}</span>
      {onReessayer && <button className="btn-discret" onClick={() => onReessayer()}>Réessayer</button>}
    </div>
  )
}

export function EtatVide({ titre, children }) {
  return (
    <div className="carte flex flex-col items-center gap-2 px-6 py-10 text-center">
      <p className="font-titre text-2xl tracking-wide text-brume">{titre}</p>
      {children && <div className="text-sm text-brume">{children}</div>}
    </div>
  )
}

export function MessageSucces({ children }) {
  return (
    <div className="rounded-lg border border-emerald-500/50 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200" role="status">
      {children}
    </div>
  )
}

// Affiche l'erreur ou le succès d'une action (useAction)
export function RetourAction({ erreur, succes }) {
  if (erreur) return <MessageErreur detail={erreur} />
  if (succes) return <MessageSucces>{succes}</MessageSucces>
  return null
}

// Gère d'un coup les états chargement / erreur d'un useDonnees
export function EtatChargement({ chargement, erreur, recharger, donnees, children }) {
  if (chargement && !donnees) return <Chargement />
  if (erreur) return <MessageErreur detail={erreur} onReessayer={recharger} />
  if (!donnees) return null
  return children(donnees)
}
