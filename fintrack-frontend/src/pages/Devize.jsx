import { useEffect, useState } from 'react'
import { ArrowLeftRight, Plus, RefreshCw, Trash2 } from 'lucide-react'
import api from '../api/axios'
import { useCurrency } from '../context/CurrencyContext'
import { IZVORI } from '../components/SourcePicker'
import ValutaSelect from '../components/ValutaSelect'
import TransactionModal from '../components/TransactionModal'
import TransferModal from '../components/TransferModal'
import MenjacnicaModal from '../components/MenjacnicaModal'

const inputClass = 'w-full bg-white/5 border border-white/10 text-white px-4 py-3 rounded-lg outline-none focus:border-amber-500'
const buttonClass = 'flex items-center gap-2 bg-white/5 hover:bg-white/10 text-slate-200 text-sm font-medium px-4 py-2 rounded-lg transition'

export default function Devize() {
  const { formatMoney, formatMoneyValue } = useCurrency()
  const [stanja, setStanja] = useState([])
  const [istorija, setIstorija] = useState([])
  const [loading, setLoading] = useState(true)
  const [poruka, setPoruka] = useState('')
  const [modal, setModal] = useState(null) // 'transakcija' | 'prenos' | 'menjacnica'
  const [pocetno, setPocetno] = useState(null)

  useEffect(() => { ucitaj() }, [])

  const ucitaj = async () => {
    try {
      const [d, t, p, m] = await Promise.all([
        api.get('/devize'),
        api.get('/transakcije'),
        api.get('/prenosi'),
        api.get('/menjacnice'),
      ])
      setStanja(d.data)

      const transakcije = (t.data.data || t.data).filter(x => x.valuta_original).map(x => ({
        key: `t${x.id}`, datum: x.datum, url: `/transakcije/${x.id}`,
        opis: `${x.kategorija?.naziv} · ${IZVORI[x.izvor]}`,
        iznos: `${x.kategorija?.tip === 'prihod' ? '+' : '−'}${formatMoneyValue(x.kolicina_original, x.valuta_original)}`,
        dinari: x.kolicina,
      }))
      const prenosi = (p.data.data || p.data).filter(x => x.valuta !== 'RSD').map(x => ({
        key: `p${x.id}`, datum: x.datum, url: `/prenosi/${x.id}`,
        opis: `Prenos · ${IZVORI[x.iz]} → ${IZVORI[x.u]}`,
        iznos: formatMoneyValue(x.iznos, x.valuta),
      }))
      const zamene = m.data.map(x => ({
        key: `m${x.id}`, datum: x.datum, url: `/menjacnice/${x.id}`,
        opis: `Menjačnica · ${IZVORI[x.iz_izvor]} → ${IZVORI[x.u_izvor]}`,
        iznos: `${formatMoneyValue(x.iz_iznos, x.iz_valuta)} → ${formatMoneyValue(x.u_iznos, x.u_valuta)}`,
      }))
      setIstorija([...transakcije, ...prenosi, ...zamene].sort((a, b) => String(b.datum).localeCompare(String(a.datum))))
    } catch {
      setPoruka('Nije moguće učitati devize.')
    }
    setLoading(false)
  }

  const sacuvano = (upozorenje) => {
    setPoruka(upozorenje || 'Sačuvano.')
    setModal(null)
    ucitaj()
  }

  const obrisi = async (stavka) => {
    if (!confirm('Obrisati ovaj unos?')) return
    try {
      await api.delete(stavka.url)
      setPoruka('Unos je obrisan.')
      await ucitaj()
    } catch (error) {
      setPoruka(error.response?.data?.message || 'Brisanje nije uspelo.')
    }
  }

  // Za valutu koja vec postoji popunjavaju se njena pocetna stanja, da se ne prepisu nulama.
  const promeniValutu = valuta => {
    const red = stanja.find(s => s.valuta === valuta)
    setPocetno({ valuta, ...(red ? red.pocetno : { banka: 0, kes: 0, stednja: 0 }) })
  }

  const sacuvajPocetno = async (e) => {
    e.preventDefault()
    try {
      await api.put('/devize/pocetno', pocetno)
      setPocetno(null)
      sacuvano()
    } catch (error) {
      setPoruka(error.response?.data?.message || 'Čuvanje nije uspelo.')
      setPocetno(null)
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between flex-wrap gap-3 mb-6">
        <div>
          <h1 className="text-white text-2xl font-bold">Devize</h1>
          <p className="text-slate-500 text-sm mt-1">Novac u stranim valutama, u originalnom iznosu.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button type="button" onClick={() => setModal('prenos')} className={buttonClass}><ArrowLeftRight size={16} /> Prenos</button>
          <button type="button" onClick={() => setModal('menjacnica')} className={buttonClass}><RefreshCw size={16} /> Menjačnica</button>
          <button type="button" onClick={() => setModal('transakcija')} className="flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-white text-sm font-medium px-4 py-2 rounded-lg transition">
            <Plus size={16} /> Trošak ili prihod
          </button>
        </div>
      </div>

      {poruka && <div className="bg-amber-500/10 border border-amber-500/30 text-amber-400 text-sm px-4 py-3 rounded-lg mb-4">{poruka}</div>}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-3">
        {stanja.map(red => (
          <div key={red.valuta} className="bg-[var(--bg-card)] border border-white/5 rounded-xl p-4">
            <p className="text-white text-sm font-medium mb-3">{red.valuta}</p>
            {Object.entries(IZVORI).map(([mesto, naziv]) => (
              <div key={mesto} className="flex justify-between text-sm py-1">
                <span className="text-slate-400">{naziv}</span>
                <span className={red[mesto] < 0 ? 'text-red-400' : 'text-slate-300'}>{formatMoneyValue(red[mesto], red.valuta)}</span>
              </div>
            ))}
            <div className="flex justify-between border-t border-white/5 mt-2 pt-2">
              <span className="text-slate-400 text-sm">Ukupno</span>
              <span className="text-white font-bold">{formatMoneyValue(red.ukupno, red.valuta)}</span>
            </div>
            <p className="text-slate-500 text-xs mt-1 text-right">{red.u_dinarima === null ? 'Kurs trenutno nije dostupan' : `≈ ${formatMoney(red.u_dinarima)}`}</p>
            <button type="button" onClick={() => promeniValutu(red.valuta)} className="text-slate-400 hover:text-white text-xs mt-2">Podesi početno stanje</button>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => promeniValutu('EUR')} className="text-amber-400 hover:text-amber-300 text-sm mb-6">+ Dodaj valutu koju već imate</button>

      <div className="bg-[var(--bg-card)] border border-white/5 rounded-xl overflow-hidden overflow-x-auto">
        <table className="w-full min-w-[560px]">
          <thead>
            <tr className="border-b border-white/5">
              <th className="text-left text-slate-500 text-xs font-medium px-4 py-3">DATUM</th>
              <th className="text-left text-slate-500 text-xs font-medium px-4 py-3">OPIS</th>
              <th className="text-right text-slate-500 text-xs font-medium px-4 py-3">IZNOS</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={4} className="text-slate-500 text-sm text-center py-8">Učitavanje...</td></tr>}
            {!loading && istorija.length === 0 && <tr><td colSpan={4} className="text-slate-500 text-sm text-center py-8">Još nema deviznih unosa.</td></tr>}
            {istorija.map(stavka => (
              <tr key={stavka.key} className="border-b border-white/5">
                <td className="px-4 py-3 text-slate-400 text-sm">{String(stavka.datum).slice(0, 10)}</td>
                <td className="px-4 py-3 text-white text-sm">{stavka.opis}</td>
                <td className="px-4 py-3 text-slate-300 text-sm text-right">
                  {stavka.iznos}
                  {stavka.dinari && <span className="block text-slate-500 text-xs">≈ {formatMoney(parseFloat(stavka.dinari))}</span>}
                </td>
                <td className="px-4 py-3">
                  <button onClick={() => obrisi(stavka)} className="text-slate-600 hover:text-red-400 transition" aria-label="Obriši unos"><Trash2 size={14} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <TransactionModal show={modal === 'transakcija'} devizna onClose={() => setModal(null)} onSaved={sacuvano} />
      <TransferModal show={modal === 'prenos'} onClose={() => setModal(null)} onSaved={sacuvano} />
      {modal === 'menjacnica' && <MenjacnicaModal onClose={() => setModal(null)} onSaved={sacuvano} />}

      {pocetno && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-[var(--bg-card)] border border-white/10 rounded-xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
            <h2 className="text-white font-semibold mb-1">Početno stanje deviza</h2>
            <p className="text-slate-400 text-sm mb-4">Koliko ste imali pre nego što ste počeli da unosite.</p>
            <form onSubmit={sacuvajPocetno} className="flex flex-col gap-4">
              <ValutaSelect value={pocetno.valuta} onChange={promeniValutu} />
              {Object.entries(IZVORI).map(([mesto, naziv]) => (
                <div key={mesto}>
                  <label className="text-slate-400 text-sm mb-1 block">{naziv}</label>
                  <input type="number" step="0.01" value={pocetno[mesto]} onChange={e => setPocetno({ ...pocetno, [mesto]: e.target.value })} className={inputClass} required />
                </div>
              ))}
              <div className="flex gap-3">
                <button type="button" onClick={() => setPocetno(null)} className="flex-1 bg-white/5 text-slate-300 py-3 rounded-lg">Otkaži</button>
                <button type="submit" className="flex-1 bg-amber-500 hover:bg-amber-400 text-white font-semibold py-3 rounded-lg">Sačuvaj</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
