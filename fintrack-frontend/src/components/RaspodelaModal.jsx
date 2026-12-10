import { useState } from 'react'
import api from '../api/axios'
import { useCurrency } from '../context/CurrencyContext'

const round2 = value => Math.round((Number(value) || 0) * 100) / 100

// Raspodela postojeceg novca na banku i kes. Ukupan iznos se ne menja.
export default function RaspodelaModal({ stanje, onClose, onSaved }) {
  const { currency, rate, formatMoneyValue } = useCurrency()
  const [kes, setKes] = useState(() => String(Math.max(0, round2(stanje.kes * rate))))
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  // Stednja se ne raspodeljuje, samo banka i kes.
  const ukupno = round2((stanje.banka + stanje.kes) * rate)
  const banka = round2(ukupno - round2(kes))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      await api.put('/stanje/raspodela', { kes: round2(kes) })
      await onSaved()
    } catch (putError) {
      setError(putError.response?.data?.message || 'Čuvanje nije uspelo.')
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-[var(--bg-card)] border border-white/10 rounded-xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
        <h2 className="text-white font-semibold mb-1">Ispravi raspodelu</h2>
        <p className="text-slate-400 text-sm mb-4">
          U banci i kešu ukupno imate {formatMoneyValue(ukupno, currency)}. Koliko od toga je trenutno u kešu?
        </p>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="text-slate-400 text-sm mb-1 block">U kešu ({currency})</label>
            <input type="number" min="0" step="0.01" value={kes} onChange={e => setKes(e.target.value)}
              className="w-full bg-white/5 border border-white/10 text-white px-4 py-3 rounded-lg outline-none focus:border-amber-500" required />
          </div>
          <div className="rounded-lg bg-white/5 px-4 py-3 text-sm flex flex-col gap-1">
            <p className={banka < 0 ? 'text-red-400' : 'text-slate-300'}>Banka: {formatMoneyValue(banka, currency)}</p>
            <p className="text-slate-300">Keš: {formatMoneyValue(round2(kes), currency)}</p>
            <p className="text-slate-500">Ukupno ostaje: {formatMoneyValue(ukupno, currency)}</p>
          </div>
          {banka < 0 && <p className="text-red-400 text-xs">U kešu ste upisali više nego što ukupno imate, pa bi banka bila u minusu.</p>}
          <p className="text-slate-500 text-xs">
            Koristite ovo samo ako se prikaz ne slaže sa stvarnim stanjem. Ako ste podigli novac ili ga uplatili na račun, koristite Prenos.
          </p>
          {error && <p className="text-red-400 text-sm">{error}</p>}
          <div className="flex gap-3">
            <button type="button" onClick={onClose} className="flex-1 bg-white/5 text-slate-300 py-3 rounded-lg hover:bg-white/10 transition">Preskoči</button>
            <button type="submit" disabled={saving} className="flex-1 bg-amber-500 hover:bg-amber-400 text-white font-semibold py-3 rounded-lg transition disabled:opacity-50">{saving ? 'Čuvanje...' : 'Sačuvaj'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}
