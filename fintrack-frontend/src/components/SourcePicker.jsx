export const IZVORI = { banka: 'Banka', kes: 'Keš', stednja: 'Štednja' }

// Segmentirani izbor izvora sredstava. Sa `withAll` dodaje opciju "Sve" (za filtere).
export default function SourcePicker({ value, onChange, withAll = false, size = 'md' }) {
  const options = [...(withAll ? [['', 'Sve']] : []), ['banka', 'Banka'], ['kes', 'Keš']]
  const pad = size === 'sm' ? 'px-3 py-2 text-sm' : 'py-3'

  return (
    <div className={`grid gap-2 ${withAll ? 'grid-cols-3' : 'grid-cols-2'}`} role="group" aria-label="Izvor sredstava">
      {options.map(([optionValue, label]) => (
        <button
          key={optionValue || 'sve'}
          type="button"
          onClick={() => onChange(optionValue)}
          aria-pressed={value === optionValue}
          className={`${pad} rounded-lg border transition ${value === optionValue ? 'bg-amber-500 border-amber-500 text-white font-semibold' : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'}`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
