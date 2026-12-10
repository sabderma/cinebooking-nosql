// Plan de salle cliquable : rangées A, B, C… et places 1, 2, 3…
// Les places prises sont grisées et ne peuvent pas être choisies.
function nomPlace(indexRangee, numero) {
  return `${String.fromCharCode(65 + indexRangee)}${numero}`
}

export function PlanDeSalle({ nombre_rangees, places_par_rangee, places_prises, selection, onBasculer }) {
  const allee = places_par_rangee >= 8 ? Math.ceil(places_par_rangee / 2) : null

  return (
    <div className="overflow-x-auto pb-2">
      <div className="mx-auto w-max min-w-full">
        {/* Écran */}
        <div className="mx-auto mb-8 w-4/5 text-center">
          <div className="h-2 rounded-t-[100%] bg-gradient-to-b from-ecran/80 to-ecran/10 shadow-[0_8px_30px_rgba(244,239,230,0.25)]" />
          <p className="mt-2 text-[10px] uppercase tracking-[0.4em] text-brume">Écran</p>
        </div>

        <div className="flex flex-col items-center gap-1.5">
          {Array.from({ length: nombre_rangees }, (_, r) => (
            <div key={r} className="flex items-center gap-1.5">
              <span className="w-5 text-center text-xs text-brume">{String.fromCharCode(65 + r)}</span>
              {Array.from({ length: places_par_rangee }, (_, i) => {
                const place = nomPlace(r, i + 1)
                const prise = places_prises.includes(place)
                const choisie = selection.includes(place)
                return (
                  <button
                    key={place}
                    type="button"
                    disabled={prise}
                    onClick={() => onBasculer(place)}
                    aria-pressed={choisie}
                    aria-label={`Place ${place}${prise ? ' (prise)' : ''}`}
                    title={place}
                    className={`h-7 w-7 rounded-t-lg rounded-b-sm text-[10px] font-semibold transition sm:h-8 sm:w-8
                      ${allee === i + 1 ? 'mr-4' : ''}
                      ${prise ? 'cursor-not-allowed bg-white/10 text-transparent' : ''}
                      ${choisie ? 'bg-or text-salle shadow-[0_0_12px_rgba(232,176,75,0.6)]' : ''}
                      ${!prise && !choisie ? 'bg-velours/70 text-ecran/0 hover:bg-velours hover:text-ecran' : ''}`}
                  >
                    {i + 1}
                  </button>
                )
              })}
              <span className="w-5 text-center text-xs text-brume">{String.fromCharCode(65 + r)}</span>
            </div>
          ))}
        </div>

        <div className="mt-6 flex justify-center gap-5 text-xs text-brume">
          <Legende classe="bg-velours/70" texte="Libre" />
          <Legende classe="bg-or" texte="Votre choix" />
          <Legende classe="bg-white/10" texte="Prise" />
        </div>
      </div>
    </div>
  )
}

function Legende({ classe, texte }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`h-3 w-3 rounded-t-md rounded-b-sm ${classe}`} />
      {texte}
    </span>
  )
}
