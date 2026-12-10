import { useEffect, useRef, useState } from 'react'
import { ArrowLeftRight } from 'lucide-react'
import api from '../api/axios'
import { todayLocal } from '../utils/date'
import { useCurrency } from '../context/CurrencyContext'
import { IZVORI } from './SourcePicker'
import ValutaSelect from './ValutaSelect'

const inputClass = 'w-full bg-white/5 border border-white/10 text-white px-4 py-3 rounded-lg outline-none focus:border-amber-500'
const prazno = () => ({ iz: 'banka', u: 'kes', valuta: '', iznos: '', datum: todayLocal() })

export default function TransferModal({ show, onClose, onSaved }) {
  const { currency } = useCurrency()
  const [form, setForm] = useState(prazno)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const savingRef = useRef(false)
  const requestIdRef = useRef('')

  useEffect(() => {
    if (show) {
      setForm(prazno())
      setError('')
    }
  }, [show])

  // Ako se izabere isto mesto na obe strane, druga strana se automatski zameni.
  const postavi = (strana, vrednost) => {
    const druga = strana === 'iz' ? 'u' : 'iz'
    setForm({ ...form, [strana]: vrednost, [druga]: form[druga] === vrednost ? form[strana] : form[druga] })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (savingRef.current) return
    savingRef.current = true
    setSaving(true)
    setError('')
    if (!requestIdRef.current) {
      requestIdRef.current = crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`
    }
    try {
      const res = await api.post('/prenosi', { ...form, request_id: requestIdRef.current })
      requestIdRef.current = ''
      onSaved?.(res.data?.upozorenje || null)
      onClose()
    } catch (postError) {
      setError(postError.response?.data?.message || 'Prenos nije uspeo.')
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  if (!show) return null

  const mestoSelect = strana => (
    <select value={form[strana]} onChange={e => postavi(strana, e.target.value)} aria-label={strana === 'iz' ? 'Iz' : 'U'} className={inputClass}>
      {Object.entries(IZVORI).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
    </select>
  )

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-[var(--bg-card)] border border-white/10 rounded-xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
        <h2 className="text-white font-semibold mb-1">Prenos novca</h2>
        <p className="text-slate-400 text-sm mb-4">Između banke, keša i štednje, u istoj valuti. Prenos ne ulazi u prihode i troškove.</p>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex items-center gap-2">
            {mestoSelect('iz')}
            <button type="button" onClick={() => setForm({ ...form, iz: form.u, u: form.iz })}
              className="text-amber-400 hover:text-amber-300 p-2 rounded-lg hover:bg-white/5 transition" aria-label="Zameni smer prenosa" title="Zameni smer">
              <ArrowLeftRight size={18} />
            </button>
            {mestoSelect('u')}
          </div>
          <div>
            <label className="text-slate-400 text-sm mb-1 block">Iznos</label>
            <div className="flex gap-2">
              <input type="number" min="0.01" step="0.01" value={form.iznos} onChange={e => setForm({ ...form, iznos: e.target.value })} placeholder="0.00" className={inputClass} required />
              <ValutaSelect value={form.valuta} onChange={valuta => setForm({ ...form, valuta })} prva={['', currency]} />
            </div>
          </div>
          <div>
            <label className="text-slate-400 text-sm mb-1 block">Datum</label>
            <input type="date" value={form.datum} onChange={e => setForm({ ...form, datum: e.target.value })} className={inputClass} required />
          </div>
          {error && <p className="text-red-400 text-sm">{error}</p>}
          <div className="flex gap-3">
            <button type="button" onClick={onClose} className="flex-1 bg-white/5 text-slate-300 py-3 rounded-lg hover:bg-white/10 transition">Otkaži</button>
            <button type="submit" disabled={saving} className="flex-1 bg-amber-500 hover:bg-amber-400 text-white font-semibold py-3 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed">{saving ? 'Prenos...' : 'Prenesi'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}
