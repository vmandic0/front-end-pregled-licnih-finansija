import { useRef, useState } from 'react'
import api from '../api/axios'
import { todayLocal } from '../utils/date'
import { IZVORI } from './SourcePicker'
import ValutaSelect from './ValutaSelect'

const inputClass = 'bg-white/5 border border-white/10 text-white px-3 py-3 rounded-lg outline-none focus:border-amber-500 text-sm'

export default function MenjacnicaModal({ onClose, onSaved }) {
  const [form, setForm] = useState({
    iz_valuta: 'RSD', iz_izvor: 'kes', iz_iznos: '',
    u_valuta: 'EUR', u_izvor: 'kes', u_iznos: '', datum: todayLocal(),
  })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const requestIdRef = useRef(crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (form.iz_valuta === form.u_valuta) {
      setError('Izaberite dve različite valute. Za istu valutu koristite Prenos.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const res = await api.post('/menjacnice', { ...form, request_id: requestIdRef.current })
      onSaved(res.data?.upozorenje || null)
    } catch (postError) {
      setError(postError.response?.data?.message || 'Čuvanje zamene nije uspelo.')
      setSaving(false)
    }
  }

  const red = (strana, naslov, mesto) => (
    <div>
      <label className="text-slate-400 text-sm mb-1 block">{naslov}</label>
      <div className="flex gap-2">
        <input type="number" min="0.01" step="0.01" value={form[`${strana}_iznos`]} onChange={e => setForm({ ...form, [`${strana}_iznos`]: e.target.value })}
          className={`${inputClass} flex-1 min-w-0`} placeholder="0.00" required />
        <ValutaSelect value={form[`${strana}_valuta`]} onChange={valuta => setForm({ ...form, [`${strana}_valuta`]: valuta })} prva={['RSD', 'RSD']} />
        <select value={form[`${strana}_izvor`]} onChange={e => setForm({ ...form, [`${strana}_izvor`]: e.target.value })} className={inputClass} aria-label={mesto}>
          {Object.entries(IZVORI).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>
    </div>
  )

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-[var(--bg-card)] border border-white/10 rounded-xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
        <h2 className="text-white font-semibold mb-1">Menjačnica</h2>
        <p className="text-slate-400 text-sm mb-4">Upišite tačno koliko ste dali i koliko dobili. Zamena ne ulazi u prihode i troškove.</p>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {red('iz', 'Dao sam', 'Iz mesta')}
          {red('u', 'Dobio sam', 'U mesto')}
          <div>
            <label className="text-slate-400 text-sm mb-1 block">Datum</label>
            <input type="date" value={form.datum} onChange={e => setForm({ ...form, datum: e.target.value })} className={`${inputClass} w-full`} required />
          </div>
          {error && <p className="text-red-400 text-sm">{error}</p>}
          <div className="flex gap-3">
            <button type="button" onClick={onClose} className="flex-1 bg-white/5 text-slate-300 py-3 rounded-lg">Otkaži</button>
            <button type="submit" disabled={saving} className="flex-1 bg-amber-500 hover:bg-amber-400 text-white font-semibold py-3 rounded-lg disabled:opacity-50">{saving ? 'Čuvanje...' : 'Sačuvaj'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}
