import { useEffect, useState } from 'react'
import api from '../api/axios'

const CESTE = ['EUR', 'USD', 'CHF', 'GBP']
let cache = null

// Izbor valute. `prva` dodaje opciju na vrh (npr. dinarski racun); RSD se ne nudi medju devizama.
export default function ValutaSelect({ value, onChange, prva, className = '', label = 'Valuta' }) {
  const [kodovi, setKodovi] = useState(cache || CESTE)

  useEffect(() => {
    if (cache) return
    api.get('/valute')
      .then(res => {
        const svi = (res.data.valute || res.data).map(([kod]) => kod)
        cache = [...CESTE, ...svi.filter(kod => kod !== 'RSD' && !CESTE.includes(kod))]
        setKodovi(cache)
      })
      .catch(() => {})
  }, [])

  return (
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      aria-label={label}
      className={`bg-white/5 border border-white/10 text-white px-3 py-3 rounded-lg outline-none focus:border-amber-500 text-sm ${className}`}
    >
      {prva && <option value={prva[0]}>{prva[1]}</option>}
      {kodovi.map(kod => <option key={kod} value={kod}>{kod}</option>)}
    </select>
  )
}
