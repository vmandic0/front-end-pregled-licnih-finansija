import { useEffect, useRef, useState } from 'react'
import api from '../api/axios'
import { todayLocal } from '../utils/date'
import { useCurrency } from '../context/CurrencyContext'
import SourcePicker from './SourcePicker'
import ValutaSelect from './ValutaSelect'

export default function TransactionModal({ show, onClose, onSaved, devizna = false }) {
  const { currency, formatMoneyValue } = useCurrency()
  const [kurs, setKurs] = useState(null)
  const [kategorije, setKategorije] = useState([])
  const [showNewCategory, setShowNewCategory] = useState(false)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const savingRef = useRef(false)
  const requestIdRef = useRef('')
  const [newCategory, setNewCategory] = useState({ naziv: '', tip: 'trosak' })
  const [form, setForm] = useState({
    kategorija_id: '',
    kolicina: '',
    datum: todayLocal(),
    izvor: 'banka',
        valuta: '',
    ponavljaj: false,
    ucestalost: 'mesecno',
    interval_vrednost: 1,
  })

  useEffect(() => {
    if (show) {
      fetchCategories()
      setError('')
      if (devizna) setForm(current => ({ ...current, valuta: 'EUR', izvor: 'kes' }))
    } else {
      setShowNewCategory(false)
      setForm({
        kategorija_id: '',
        kolicina: '',
        datum: todayLocal(),
        izvor: 'banka',
        valuta: '',
        ponavljaj: false,
        ucestalost: 'mesecno',
        interval_vrednost: 1,
      })
    }
  }, [show])

  // Informativni kurs za devizni unos.
  useEffect(() => {
    setKurs(null)
    if (!form.valuta) return
    let aktuelno = true
    api.post('/konvertuj', { iznos: 1, iz_valute: form.valuta, u_valutu: 'RSD' })
      .then(res => { if (aktuelno) setKurs(Number(res.data.kurs)) })
      .catch(() => {})
    return () => { aktuelno = false }
  }, [form.valuta])

  const fetchCategories = async () => {
    try {
      const res = await api.get('/kategorije')
      setKategorije(res.data.data || res.data)
    } catch {
      setError('Nije moguće učitati kategorije.')
    }
  }

  const handleAddCategory = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const res = await api.post('/kategorije', newCategory)
      const added = res.data
      setKategorije(current => [...current, added].sort((a, b) => a.naziv.localeCompare(b.naziv)))
      setForm(current => ({ ...current, kategorija_id: String(added.id) }))
      setNewCategory({ naziv: '', tip: 'trosak' })
      setShowNewCategory(false)
    } catch (postError) {
      setError(postError.response?.data?.message || 'Dodavanje kategorije nije uspelo.')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (savingRef.current) return
    if (form.kategorija_id === '__new__') {
      setError('Prvo sačuvajte novu kategoriju, pa tek onda dodajte transakciju.')
      return
    }
    savingRef.current = true
    setSaving(true)
    setError('')
    if (!requestIdRef.current) {
      requestIdRef.current = crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`
    }
    try {
      const endpoint = form.ponavljaj ? '/ponavljajuce-transakcije' : '/transakcije'
      const payload = form.ponavljaj
        ? {
          kategorija_id: form.kategorija_id,
          kolicina: form.kolicina,
          ucestalost: form.ucestalost,
          interval_vrednost: form.interval_vrednost,
          sledeci_datum: form.datum,
          izvor: form.izvor,
        }
        : form
      const res = await api.post(endpoint, { ...payload, request_id: requestIdRef.current })
      const upozorenje = res.data?.upozorenje || null
      setForm({
        kategorija_id: '',
        kolicina: '',
        datum: todayLocal(),
        izvor: 'banka',
        valuta: '',
        ponavljaj: false,
        ucestalost: 'mesecno',
        interval_vrednost: 1,
      })
      onSaved?.(upozorenje)
      onClose()
    } catch (postError) {
      setError(postError.response?.data?.message || 'Greška pri dodavanju.')
    } finally {
      savingRef.current = false
      setSaving(false)
      requestIdRef.current = ''
    }
  }

  if (!show) return null

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-[var(--bg-card)] border border-white/10 rounded-xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
        <h2 className="text-white font-semibold mb-4">Nova transakcija</h2>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="text-slate-400 text-sm mb-1 block">Kategorija</label>
            <select
              value={form.kategorija_id}
              onChange={e => {
                if (e.target.value === '__new__') {
                  setShowNewCategory(true)
                  setForm({ ...form, kategorija_id: '__new__' })
                } else {
                  setShowNewCategory(false)
                  setForm({ ...form, kategorija_id: e.target.value })
                }
              }}
              className="w-full bg-white/5 border border-white/10 text-white px-4 py-3 rounded-lg outline-none focus:border-amber-500"
              required
            >
              <option value="">Izaberi kategoriju</option>
              {kategorije.map(k => <option key={k.id} value={k.id}>{k.naziv} ({k.tip})</option>)}
              <option value="__new__">+ Nova kategorija</option>
            </select>
          </div>

          {showNewCategory && (
            <div className="border border-amber-500/20 rounded-lg p-3 flex flex-col gap-3">
              <input
                type="text"
                value={newCategory.naziv}
                onChange={e => setNewCategory({ ...newCategory, naziv: e.target.value })}
                placeholder="Naziv nove kategorije"
                className="w-full bg-white/5 border border-white/10 text-white px-3 py-2 rounded-lg outline-none focus:border-amber-500"
                required
              />
              <select
                value={newCategory.tip}
                onChange={e => setNewCategory({ ...newCategory, tip: e.target.value })}
                className="w-full bg-white/5 border border-white/10 text-white px-3 py-2 rounded-lg outline-none focus:border-amber-500"
                required
              >
                <option value="trosak">Trošak</option>
                <option value="prihod">Prihod</option>
              </select>
              <div className="flex gap-2">
                <button type="button" onClick={() => {
                  setShowNewCategory(false)
                  setForm(current => ({ ...current, kategorija_id: '' }))
                }} className="flex-1 bg-white/5 text-slate-300 py-2 rounded-lg">Otkaži</button>
                <button type="button" onClick={handleAddCategory} className="flex-1 bg-amber-500 text-white py-2 rounded-lg">Sačuvaj kategoriju</button>
              </div>
            </div>
          )}

          <div>
            <label className="text-slate-400 text-sm mb-1 block">Iznos</label>
            <div className="flex gap-2">
              <input type="number" min="0.01" step="0.01" value={form.kolicina} onChange={e => setForm({ ...form, kolicina: e.target.value })} placeholder="0.00" className="flex-1 min-w-0 bg-white/5 border border-white/10 text-white px-4 py-3 rounded-lg outline-none focus:border-amber-500" required />
              <ValutaSelect value={form.valuta} prva={devizna ? undefined : ['', currency]}
                onChange={valuta => setForm({ ...form, valuta, ponavljaj: valuta ? false : form.ponavljaj })} />
            </div>
            {form.valuta && kurs && Number(form.kolicina) > 0 && (
              <p className="text-slate-500 text-xs mt-1">≈ {formatMoneyValue(Number(form.kolicina) * kurs, 'RSD')} ulazi u statistiku i limite</p>
            )}
          </div>
          <div>
            <label className="text-slate-400 text-sm mb-1 block">Datum</label>
            <input type="date" value={form.datum} onChange={e => setForm({ ...form, datum: e.target.value })} className="w-full bg-white/5 border border-white/10 text-white px-4 py-3 rounded-lg outline-none focus:border-amber-500" required />
          </div>
          <div>
            <label className="text-slate-400 text-sm mb-1 block">Izvor sredstava</label>
            <SourcePicker value={form.izvor} onChange={izvor => setForm({ ...form, izvor })} />
          </div>
          {!form.valuta && (
            <label className="flex items-center gap-2 text-slate-300 text-sm">
              <input type="checkbox" checked={form.ponavljaj} onChange={e => setForm({ ...form, ponavljaj: e.target.checked })} className="accent-amber-500" />
              Ponavljajuća transakcija
            </label>
          )}
          {form.ponavljaj && (
            <div>
              <label className="text-slate-400 text-sm mb-1 block">Ponavljaj svakih</label>
              <div className="flex gap-2 mb-3">
                <input type="number" min="1" max="365" value={form.interval_vrednost} onChange={e => setForm({ ...form, interval_vrednost: e.target.value })} className="w-24 bg-white/5 border border-white/10 text-white px-4 py-3 rounded-lg outline-none focus:border-amber-500" required />
                <span className="flex items-center text-slate-400 text-sm">
                  {form.ucestalost === 'nedeljno' ? 'nedelja' : form.ucestalost === 'mesecno' ? 'meseci' : 'godina'}
                </span>
              </div>
              <label className="text-slate-400 text-sm mb-1 block">Učestalost</label>
              <select value={form.ucestalost} onChange={e => setForm({ ...form, ucestalost: e.target.value })} className="w-full bg-white/5 border border-white/10 text-white px-4 py-3 rounded-lg outline-none focus:border-amber-500">
                <option value="nedeljno">Jednom nedeljno</option>
                <option value="mesecno">Jednom mesečno</option>
                <option value="godisnje">Jednom godišnje</option>
              </select>
            </div>
          )}
          {error && <p className="text-red-400 text-sm">{error}</p>}
          <div className="flex gap-3 mt-2">
            <button type="button" onClick={onClose} className="flex-1 bg-white/5 text-slate-300 py-3 rounded-lg hover:bg-white/10 transition">Otkaži</button>
            <button type="submit" disabled={saving} className="flex-1 bg-amber-500 hover:bg-amber-400 text-white font-semibold py-3 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed">{saving ? 'Dodavanje...' : 'Dodaj'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}
