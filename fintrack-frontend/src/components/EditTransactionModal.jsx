import { useEffect, useRef, useState } from 'react'
import api from '../api/axios'
import { useCurrency } from '../context/CurrencyContext'
import SourcePicker from './SourcePicker'

const round2 = value => Math.round((Number(value) || 0) * 100) / 100

export default function EditTransactionModal({ transaction, onClose, onSaved }) {
  const { currency, rate } = useCurrency()
  const [kategorije, setKategorije] = useState([])
  const [form, setForm] = useState(null)
  const [original, setOriginal] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const savingRef = useRef(false)

  useEffect(() => {
    if (!transaction) return
    const initial = {
      kategorija_id: String(transaction.kategorija_id),
      // Devizna transakcija se menja u svojoj valuti.
      kolicina: String(transaction.valuta_original
        ? round2(transaction.kolicina_original)
        : round2(parseFloat(transaction.kolicina) * rate)),
      datum: String(transaction.datum).slice(0, 10),
      izvor: transaction.izvor || 'banka',
    }
    setForm(initial)
    setOriginal(initial)
    setError('')
    api.get('/kategorije')
      .then(res => setKategorije(res.data.data || res.data))
      .catch(() => setError('Nije moguće učitati kategorije.'))
  }, [transaction, rate])

  if (!transaction || !form) return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (savingRef.current) return
    // Salju se samo izmenjena polja, da se neizmenjen iznos ne preracunava po novom kursu.
    const changes = Object.fromEntries(Object.entries(form).filter(([key, value]) => value !== original[key]))
    if (Object.keys(changes).length === 0) {
      onClose()
      return
    }
    savingRef.current = true
    setSaving(true)
    setError('')
    try {
      const res = await api.put(`/transakcije/${transaction.id}`, changes)
      onSaved?.(res.data?.upozorenje || null)
      onClose()
    } catch (putError) {
      const errors = putError.response?.data?.errors
      setError((errors && Object.values(errors)[0]?.[0]) || putError.response?.data?.message || 'Izmena nije uspela.')
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  const inputClass = 'w-full bg-white/5 border border-white/10 text-white px-4 py-3 rounded-lg outline-none focus:border-amber-500'

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-[var(--bg-card)] border border-white/10 rounded-xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
        <h2 className="text-white font-semibold mb-4">Izmena transakcije</h2>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="text-slate-400 text-sm mb-1 block">Kategorija</label>
            <select value={form.kategorija_id} onChange={e => setForm({ ...form, kategorija_id: e.target.value })} className={inputClass} required>
              {kategorije.map(k => <option key={k.id} value={k.id}>{k.naziv} ({k.tip})</option>)}
            </select>
          </div>
          <div>
            <label className="text-slate-400 text-sm mb-1 block">Iznos ({transaction.valuta_original || currency})</label>
            <input type="number" min="0.01" step="0.01" value={form.kolicina} onChange={e => setForm({ ...form, kolicina: e.target.value })} className={inputClass} required />
          </div>
          <div>
            <label className="text-slate-400 text-sm mb-1 block">Datum</label>
            <input type="date" value={form.datum} onChange={e => setForm({ ...form, datum: e.target.value })} className={inputClass} required />
          </div>
          <div>
            <label className="text-slate-400 text-sm mb-1 block">Izvor sredstava</label>
            <SourcePicker value={form.izvor} onChange={izvor => setForm({ ...form, izvor })} />
          </div>
          {error && <p className="text-red-400 text-sm">{error}</p>}
          <div className="flex gap-3">
            <button type="button" onClick={onClose} className="flex-1 bg-white/5 text-slate-300 py-3 rounded-lg hover:bg-white/10 transition">Otkaži</button>
            <button type="submit" disabled={saving} className="flex-1 bg-amber-500 hover:bg-amber-400 text-white font-semibold py-3 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed">{saving ? 'Čuvanje...' : 'Sačuvaj'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}
