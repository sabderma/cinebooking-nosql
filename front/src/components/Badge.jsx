// Petite pastille de statut
const STYLES = {
  or: 'bg-or/15 text-or border-or/40',
  rouge: 'bg-velours/20 text-rose-300 border-velours/50',
  vert: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  gris: 'bg-white/5 text-brume border-salle-bord',
  bleu: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
}

// Couleur et libellé des statuts renvoyés par le back
const STATUTS = {
  a_l_affiche: ['vert', "À l'affiche"],
  retire: ['gris', 'Retiré'],
  programmee: ['vert', 'Programmée'],
  annulee: ['rouge', 'Annulée'],
  confirmee: ['vert', 'Confirmée'],
  disponible: ['or', 'Disponible'],
  utilisee: ['bleu', 'Utilisée'],
  desactivee: ['gris', 'Désactivée'],
}

export function Badge({ couleur = 'gris', children }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${STYLES[couleur]}`}>
      {children}
    </span>
  )
}

export function BadgeStatut({ statut }) {
  const [couleur, libelle] = STATUTS[statut] ?? ['gris', statut]
  return <Badge couleur={couleur}>{libelle}</Badge>
}
