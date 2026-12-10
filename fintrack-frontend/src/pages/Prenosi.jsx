import { useEffect, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import api from '../api/axios'
import { useCurrency } from '../context/CurrencyContext'
import TransferModal from '../components/TransferModal'
import { IZVORI } from '../components/SourcePicker'

export default function Prenosi() {
  const [prenosi, setPrenosi] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [poruka, setPoruka] = useState('')
  const { formatMoney, formatMoneyValue } = useCurrency()

  useEffect(() => { fetchPrenosi() }, [])

  const fetchPrenosi = async () => {
    try {
      const res = await api.get('/prenosi')
      setPrenosi(res.data.data || res.data)
    } catch {
      setPoruka('Nije moguće učitati prenose.')
    }
    setLoading(false)
  }

  const handleObrisi = async (id) => {
    if (!confirm('Obrisati prenos?')) return
    try {
      await api.delete(`/prenosi/${id}`)
      setPoruka('Prenos je obrisan.')
      await fetchPrenosi()
    } catch (error) {
      setPoruka(error.response?.data?.message || 'Brisanje prenosa nije uspelo.')
    }
  }

  // Zbirovi su samo za dinarske prenose; devizni se ne sabiraju sa njima.
  const sumCents = items => items.reduce((total, item) => total + Math.round((parseFloat(item.iznos) || 0) * 100), 0) / 100
  const dinarski = prenosi.filter(p => (p.valuta || 'RSD') === 'RSD')
  const uStednju = sumCents(dinarski.filter(p => p.u === 'stednja'))
  const izStednje = sumCents(dinarski.filter(p => p.iz === 'stednja'))

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-white text-2xl font-bold">Prenosi</h1>
          <p className="text-slate-500 text-sm mt-1">Premeštanje novca između banke, keša i štednje. Ne ulazi u prihode i troškove.</p>
        </div>
        <button onClick={() => setShowModal(true)} className="flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-white text-sm font-medium px-4 py-2 rounded-lg transition">
          <Plus size={16} /> Novi prenos
        </button>
      </div>

      {poruka && (
        <div className="bg-amber-500/10 border border-amber-500/30 text-amber-400 text-sm px-4 py-3 rounded-lg mb-4">
          {poruka}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-[var(--bg-card)] border border-white/5 rounded-xl p-4">
          <p className="text-slate-500 text-xs mb-1">Ukupno prenosa</p>
          <p className="text-white text-2xl font-bold">{prenosi.length}</p>
        </div>
        <div className="bg-[var(--bg-card)] border border-white/5 rounded-xl p-4">
          <p className="text-slate-500 text-xs mb-1">Prebačeno u štednju</p>
          <p className="text-white text-2xl font-bold">{formatMoney(uStednju)}</p>
        </div>
        <div className="bg-[var(--bg-card)] border border-white/5 rounded-xl p-4">
          <p className="text-slate-500 text-xs mb-1">Uzeto iz štednje</p>
          <p className="text-white text-2xl font-bold">{formatMoney(izStednje)}</p>
        </div>
      </div>

      <div className="bg-[var(--bg-card)] border border-white/5 rounded-xl overflow-hidden overflow-x-auto">
        <table className="w-full min-w-[480px]">
          <thead>
            <tr className="border-b border-white/5">
              <th className="text-left text-slate-500 text-xs font-medium px-4 py-3">DATUM</th>
              <th className="text-left text-slate-500 text-xs font-medium px-4 py-3">SMER</th>
              <th className="text-right text-slate-500 text-xs font-medium px-4 py-3">IZNOS</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={4} className="text-slate-500 text-sm text-center py-8">Učitavanje...</td></tr>
            )}
            {!loading && prenosi.length === 0 && (
              <tr><td colSpan={4} className="text-slate-500 text-sm text-center py-8">Još nema prenosa. Dodajte prenos kad podignete keš ili uplatite novac na račun.</td></tr>
            )}
            {prenosi.map(p => (
              <tr key={p.id} className="border-b border-white/5 hover:bg-white/2 transition">
                <td className="px-4 py-3 text-slate-400 text-sm">{String(p.datum).slice(0, 10)}</td>
                <td className="px-4 py-3 text-white text-sm">{IZVORI[p.iz]} → {IZVORI[p.u]}</td>
                <td className="px-4 py-3 text-slate-300 text-sm font-medium text-right">{(p.valuta || 'RSD') === 'RSD' ? formatMoney(parseFloat(p.iznos)) : formatMoneyValue(p.iznos, p.valuta)}</td>
                <td className="px-4 py-3">
                  <button onClick={() => handleObrisi(p.id)} className="text-slate-600 hover:text-red-400 transition" aria-label="Obriši prenos">
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <TransferModal
        show={showModal}
        onClose={() => setShowModal(false)}
        onSaved={(upozorenje) => { setPoruka(upozorenje || 'Prenos je dodat.'); fetchPrenosi() }}
      />
    </div>
  )
}
