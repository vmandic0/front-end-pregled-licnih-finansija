import { useEffect, useState } from 'react'
import api from '../api/axios'
import { ArrowRightLeft } from 'lucide-react'
import { useCurrency } from '../context/CurrencyContext'

export default function Valute() {
  const [valute, setValute] = useState([])
  const [form, setForm] = useState({ iznos: '', iz_valute: 'RSD', u_valutu: 'EUR' })
  const [rezultat, setRezultat] = useState(null)
  const [loading, setLoading] = useState(false)
  const { formatMoneyValue } = useCurrency()

  useEffect(() => { fetchValute() }, [])

  const fetchValute = async () => {
    try {
      const res = await api.get('/valute')
      setValute(res.data.valute || res.data)
    } catch {}
  }

  const handleKonvertuj = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await api.post('/konvertuj', form)
      setRezultat(res.data)
    } catch {}
    setLoading(false)
  }

  const valutaOptions = valute.map(([kod, naziv]) => (
    <option key={kod} value={kod}>{naziv}</option>
  ))

  return (
    <div>
      <h1 className="text-white text-2xl font-bold mb-6">Valute</h1>

      <div className="max-w-2xl">
        {/* Konvertor */}
        <div className="bg-[var(--bg-card)] border border-white/5 rounded-xl p-5">
          <p className="text-white font-medium mb-4">Konverzija valuta</p>
          <form onSubmit={handleKonvertuj} className="flex flex-col gap-4">
            <div>
              <label className="text-slate-400 text-sm mb-1 block">Iznos</label>
              <input type="number" value={form.iznos} onChange={e => setForm({ ...form, iznos: e.target.value })}
                className="w-full bg-white/5 border border-white/10 text-white px-4 py-3 rounded-lg outline-none focus:border-amber-500" required />
            </div>
            <div className="flex gap-3 items-center">
              <div className="flex-1">
                <label className="text-slate-400 text-sm mb-1 block">Iz</label>
                <select value={form.iz_valute} onChange={e => setForm({ ...form, iz_valute: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 text-white px-3 py-3 rounded-lg outline-none focus:border-amber-500 text-sm">
                  {valutaOptions}
                </select>
              </div>
              <ArrowRightLeft size={16} className="text-slate-500 mt-5" />
              <div className="flex-1">
                <label className="text-slate-400 text-sm mb-1 block">U</label>
                <select value={form.u_valutu} onChange={e => setForm({ ...form, u_valutu: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 text-white px-3 py-3 rounded-lg outline-none focus:border-amber-500 text-sm">
                  {valutaOptions}
                </select>
              </div>
            </div>
            <button type="submit" disabled={loading}
              className="bg-amber-500 hover:bg-amber-400 text-white font-semibold py-3 rounded-lg transition disabled:opacity-50">
              {loading ? 'Konvertujem...' : 'Konvertuj'}
            </button>
          </form>
          {rezultat && (
            <div className="mt-4 p-4 bg-white/5 rounded-lg">
              <p className="text-slate-400 text-sm">Rezultat</p>
              <p className="text-white text-xl font-bold">{formatMoneyValue(rezultat.konvertovani_iznos, rezultat.u_valutu)}</p>
              <p className="text-slate-500 text-xs mt-1">Kurs: 1 {rezultat.iz_valute} = {rezultat.kurs} {rezultat.u_valutu}</p>
            </div>
          )}
        </div>

      </div>
    </div>
  )
}