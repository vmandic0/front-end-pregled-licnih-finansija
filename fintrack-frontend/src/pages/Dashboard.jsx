import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCurrency } from '../context/CurrencyContext'
import { Plus, TrendingUp, TrendingDown, Star, Trophy, Landmark, Banknote, Pencil, PiggyBank, ArrowLeftRight } from 'lucide-react'
import api from '../api/axios'
import NotificationCenter from '../components/NotificationCenter'
import MonthPicker from '../components/MonthPicker'
import TransactionModal from '../components/TransactionModal'
import SourcePicker from '../components/SourcePicker'
import TransferModal from '../components/TransferModal'
import RaspodelaModal from '../components/RaspodelaModal'
import { formatMonth } from '../utils/date'

function getCurrentMonth() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

// Tooltip koji se prikazuje odmah na hover ili fokus (nativni title kasni i nije pouzdan).
function Savet({ tekst, className = '', children }) {
  if (!tekst) return <span className={className}>{children}</span>
  return (
    <span className={`relative group inline-block cursor-help ${className}`} tabIndex={0}>
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute left-0 top-full z-20 mt-2 hidden w-64 rounded-lg border border-red-500/30 bg-[#1a1a1a] px-3 py-2 text-xs font-normal text-red-300 shadow-lg group-hover:block group-focus:block"
      >
        {tekst}
      </span>
    </span>
  )
}

export default function Dashboard() {
  const { user, isPremium } = useAuth()
  const [rezervisanaSredstva, setRezervisanaSredstva] = useState(null)
  const [greskaRezervisanihSredstava, setGreskaRezervisanihSredstava] = useState('')
  const [profil, setProfil] = useState(null)
  const [transakcije, setTransakcije] = useState([])
  const [limiti, setLimiti] = useState([])
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth)
  const [loading, setLoading] = useState(true)
  const [showTransactionModal, setShowTransactionModal] = useState(false)
  const [izvor, setIzvor] = useState('')
  const [stanje, setStanje] = useState(null)
  const [devize, setDevize] = useState([])
  const [upozorenje, setUpozorenje] = useState('')
  const [showTransfer, setShowTransfer] = useState(false)
  const [showRaspodela, setShowRaspodela] = useState(false)
  const [ponudjeno, setPonudjeno] = useState(false)
  const [showPocetno, setShowPocetno] = useState(false)
  const [pocetnoForm, setPocetnoForm] = useState({ banka: '', kes: '', stednja: '' })
  const [pocetnoError, setPocetnoError] = useState('')
  const { currency, rate } = useCurrency()
  const { formatMoney, formatMoneyValue } = useCurrency()

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [tRes, lRes, pRes] = await Promise.all([
          api.get('/transakcije'),
          api.get('/limiti'),
          api.get('/profil'),
        ])
        setTransakcije(tRes.data.data || tRes.data)
        setLimiti(lRes.data.data || lRes.data)
        setProfil(pRes.data)

        await osveziRezervisanaSredstva()
        await osveziStanje()
      } catch {}
      setLoading(false)
    }
    fetchAll()
  }, [])

  // Statistika i limiti: ukupno (banka + keš), uz opcioni filter po izvoru.
  const vidljive = izvor ? transakcije.filter(t => (t.izvor || 'banka') === izvor) : transakcije
  // Prvi put se korisniku sam ponudi unos: raspodela ako vec ima novca, inace pocetno stanje.
  useEffect(() => {
    if (loading || ponudjeno || !stanje?.ponudi_raspodelu) return
    setPonudjeno(true)
    if (Number(stanje.banka) + Number(stanje.kes) > 0) setShowRaspodela(true)
    else otvoriPocetno()
  }, [loading, stanje, ponudjeno])

  const mesecneTransakcije = vidljive.filter(t => t.datum?.slice(0, 7) === selectedMonth)
  const sumCents = items => items.reduce((total, item) => total + Math.round((parseFloat(item.kolicina) || 0) * 100), 0) / 100
  const prihodi = sumCents(vidljive.filter(t => t.kategorija?.tip === 'prihod'))
  const troskovi = sumCents(vidljive.filter(t => t.kategorija?.tip === 'trosak'))
  const mesecniPrihodi = mesecneTransakcije
    .filter(t => t.kategorija?.tip === 'prihod')
    .reduce((s, t) => s + Math.round((parseFloat(t.kolicina) || 0) * 100), 0) / 100
  const mesecniTroskovi = mesecneTransakcije
    .filter(t => t.kategorija?.tip === 'trosak')
    .reduce((s, t) => s + Math.round((parseFloat(t.kolicina) || 0) * 100), 0) / 100
  const bilans = prihodi - troskovi
  const rezervisano = Number(rezervisanaSredstva?.rezervisano)
  // Stednja se ne racuna kao novac za trosenje.
  const visak = Number.isFinite(rezervisano) && stanje ? Number(stanje.banka) + Number(stanje.kes) - rezervisano : null
  const poslednje = [...mesecneTransakcije].slice(0, 5)
  const oldestMonth = transakcije
    .map(t => t.datum?.slice(0, 7))
    .filter(Boolean)
    .sort()[0]

  const refreshTransactions = async (poruka) => {
    setUpozorenje(typeof poruka === 'string' ? poruka : '')
    const transakcijeRes = await api.get('/transakcije')
    setTransakcije(transakcijeRes.data.data || transakcijeRes.data)
    await osveziRezervisanaSredstva()
    await osveziStanje()
  }

  const osveziStanje = async () => {
    try {
      const response = await api.get('/stanje')
      setStanje(response.data)
      const devizeRes = await api.get('/devize')
      setDevize(devizeRes.data)
    } catch {}
  }

  const otvoriPocetno = () => {
    // Backend cuva u RSD, forma je u preferiranoj valuti.
    const uValuti = value => Math.round((Number(value) || 0) * rate * 100) / 100
    setPocetnoForm({ banka: uValuti(stanje?.pocetno?.banka), kes: uValuti(stanje?.pocetno?.kes), stednja: uValuti(stanje?.pocetno?.stednja) })
    setPocetnoError('')
    setShowPocetno(true)
  }

  const preskociPonudu = async () => {
    if (!stanje?.ponudi_raspodelu) return
    try {
      await api.post('/stanje/raspodela/preskoci')
      await osveziStanje()
    } catch {}
  }

  const zatvoriPocetno = () => {
    setShowPocetno(false)
    preskociPonudu()
  }

  const zatvoriRaspodelu = () => {
    setShowRaspodela(false)
    preskociPonudu()
  }

  const sacuvajPocetno = async (e) => {
    e.preventDefault()
    setPocetnoError('')
    try {
      await api.put('/stanje/pocetno', pocetnoForm)
      setShowPocetno(false)
      await osveziStanje()
    } catch (error) {
      setPocetnoError(error.response?.data?.message || 'Čuvanje početnog stanja nije uspelo.')
    }
  }

  const osveziRezervisanaSredstva = async () => {
    try {
      const response = await api.get('/rezervisana-sredstva')
      setRezervisanaSredstva(response.data)
      setGreskaRezervisanihSredstava('')
    } catch {
      setGreskaRezervisanihSredstava('Nije moguće učitati rezervisana sredstva.')
    }
  }

  if (loading) return <div className="text-slate-400 p-8">Učitavanje...</div>

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-white text-2xl font-bold">Dashboard</h1>
          {profil && (
            <div className="flex items-center gap-3 mt-1">
              <div className="flex items-center gap-1">
                <Trophy size={12} className="text-amber-400" />
                <span className="text-amber-400 text-xs font-medium">{profil.bedz}</span>
              </div>
              <div className="flex items-center gap-1">
                <Star size={12} className="text-slate-400" />
                <span className="text-slate-400 text-xs">{profil.poeni} poena</span>
              </div>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 flex-wrap justify-end">
          <MonthPicker value={selectedMonth} onChange={setSelectedMonth} oldestMonth={oldestMonth} />
          <NotificationCenter />
          {isPremium() && (
            <span className="px-3 py-1 rounded-full bg-amber-500/10 text-amber-400 text-xs font-medium border border-amber-500/20">
              ⭐ Premium
            </span>
          )}
          <button type="button" onClick={() => setShowTransfer(true)} className="flex items-center gap-2 bg-white/5 hover:bg-white/10 text-slate-200 text-sm font-medium px-4 py-2 rounded-lg transition">
            <ArrowLeftRight size={16} /> Prenos
          </button>
          <button type="button" onClick={() => setShowTransactionModal(true)} className="flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-white text-sm font-medium px-4 py-2 rounded-lg transition">
            <Plus size={16} /> Nova transakcija
          </button>
        </div>
      </div>

      {upozorenje && (
        <div className="bg-amber-500/10 border border-amber-500/30 text-amber-400 text-sm px-4 py-3 rounded-lg mb-4">{upozorenje}</div>
      )}

      {/* Stanje po izvoru sredstava */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-2">
        {[
          ['Banka', stanje?.banka, Landmark, rezervisanaSredstva?.rezervisano_po_izvoru?.banka,
            'Rezervisana sredstva su veća od stanja u banci. Uplatite novac na račun ili prebacite keš u banku.',
            'Stanje u banci je negativno. Uplatite novac na račun, prebacite keš u banku ili proverite da li ste uneli sve prihode.'],
          ['Keš', stanje?.kes, Banknote, rezervisanaSredstva?.rezervisano_po_izvoru?.kes,
            'Rezervisana sredstva su veća od stanja u kešu. Podignite keš (prenos iz banke) ili dodajte prihod u kešu.',
            'Stanje u kešu je negativno. Podignite keš sa bankomata (prenos iz banke) ili proverite da li ste uneli sve prihode.'],
        ].map(([naziv, iznos, Icon, rezervisanoIzvor, savet, savetStanje]) => {
          const imaStanje = iznos !== undefined && Number.isFinite(Number(iznos))
          const imaRezervu = rezervisanoIzvor !== undefined && Number.isFinite(Number(rezervisanoIzvor))
          // Novac za ostatak meseca = stanje - rezervisano (za ovaj izvor).
          const preostalo = imaStanje && imaRezervu ? Math.round((Number(iznos) - Number(rezervisanoIzvor)) * 100) / 100 : null
          const nedovoljno = preostalo !== null && preostalo < 0
          return (
            <div key={naziv} className="bg-[var(--bg-card)] border border-white/5 rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-white text-sm font-medium">{naziv}</p>
                <Icon size={14} className="text-slate-500" />
              </div>
              <p className="text-slate-500 text-xs mb-1">Novac za ostatak meseca</p>
              <p className={`text-2xl font-bold ${nedovoljno ? 'text-red-400' : 'text-white'}`}>
                <Savet tekst={nedovoljno ? savet : ''}>
                  {preostalo === null ? '—' : formatMoney(preostalo, { sign: true })}
                </Savet>
              </p>
              {nedovoljno && (
                <p className="text-red-400/80 text-xs mt-1 sm:hidden">{savet}</p>
              )}
              <p className="text-amber-400 text-sm font-medium mt-3">
                Rezervisano: {imaRezervu ? formatMoney(Number(rezervisanoIzvor)) : '—'}
              </p>
              <p className={`text-sm font-medium mt-1 ${Number(iznos) < 0 ? 'text-red-400' : 'text-slate-300'}`}>
                <Savet tekst={Number(iznos) < 0 ? savetStanje : ''}>
                  {naziv === 'Banka' ? 'Ukupno u banci' : 'Ukupno u kešu'}: {imaStanje ? formatMoney(Number(iznos)) : '—'}
                </Savet>
              </p>
              {Number(iznos) < 0 && (
                <p className="text-red-400 text-xs mt-1">Negativno stanje, proverite unose.</p>
              )}
            </div>
          )
        })}
        <div className="bg-[var(--bg-card)] border border-white/5 rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-white text-sm font-medium">Štednja</p>
            <PiggyBank size={14} className="text-slate-500" />
          </div>
          <p className="text-slate-500 text-xs mb-1">Ušteđeno</p>
          <p className={`text-2xl font-bold ${Number(stanje?.stednja) < 0 ? 'text-red-400' : 'text-white'}`}>
            {stanje ? formatMoney(Number(stanje.stednja)) : '—'}
          </p>
          <p className="text-slate-500 text-xs mt-3">Ne računa se u novac za trošenje. Puni se prenosom.</p>
        </div>
      </div>
      {devize.length > 0 && (
        <Link to="/devize" className="block bg-[var(--bg-card)] border border-white/5 rounded-xl px-4 py-3 mb-2 text-sm text-slate-300 hover:text-white">
          <span className="text-slate-500">Devize: </span>
          {devize.map(d => formatMoneyValue(d.ukupno, d.valuta)).join(' · ')} →
        </Link>
      )}
      <div className="flex items-center justify-between flex-wrap gap-3 mb-6">
        <button type="button" onClick={otvoriPocetno} className="flex items-center gap-1 text-slate-400 hover:text-white text-xs transition">
          <Pencil size={12} /> Podesi početno stanje
        </button>
        <button type="button" onClick={() => setShowRaspodela(true)} disabled={!stanje} className="flex items-center gap-1 text-slate-400 hover:text-white text-xs transition mr-auto">
          <ArrowLeftRight size={12} /> Ispravi raspodelu
        </button>
        <div className="flex items-center gap-2">
          <span className="text-slate-500 text-xs">Statistika i limiti:</span>
          <div className="w-52"><SourcePicker value={izvor} onChange={setIzvor} withAll size="sm" /></div>
        </div>
      </div>

      {/* Stat kartice */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-[var(--bg-card)] border border-white/5 rounded-xl p-4">
          <p className="text-slate-500 text-xs mb-1">Novac za ostatak meseca</p>
          <p className="text-white text-2xl font-bold">
            {visak === null ? '—' : formatMoney(visak, { sign: true })}
          </p>
          
          <p className="text-amber-400 text-sm font-medium mt-3">
            Rezervisano: {Number.isFinite(rezervisano) ? formatMoney(rezervisano) : '—'}
          </p>
          {greskaRezervisanihSredstava && (
            <p className="text-red-400 text-xs mt-2">{greskaRezervisanihSredstava}</p>
          )}
        </div>
        <div className="bg-[var(--bg-card)] border border-white/5 rounded-xl p-4">
          <p className="text-slate-500 text-xs mb-1">Prihodi · {formatMonth(selectedMonth)}</p>
          <p className="text-green-400 text-2xl font-bold">{formatMoney(mesecniPrihodi, { sign: true })}</p>
        </div>
        <div className="bg-[var(--bg-card)] border border-white/5 rounded-xl p-4">
          <p className="text-slate-500 text-xs mb-1">Troškovi · {formatMonth(selectedMonth)}</p>
          <p className="text-red-400 text-2xl font-bold">{formatMoney(-mesecniTroskovi, { sign: true })}</p>
        </div>
        <div className="bg-[var(--bg-card)] border border-white/5 rounded-xl p-4">
          <p className="text-slate-500 text-xs mb-1">Bilans transakcija</p>
          <p className={`text-2xl font-bold ${bilans >= 0 ? 'text-white' : 'text-red-400'}`}>{formatMoney(bilans, { sign: true })}</p>
          <p className="text-slate-500 text-xs mt-1">{bilans >= 0 ? 'Pozitivan bilans' : 'Negativan bilans'}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Poslednje transakcije */}
        <div className="bg-[var(--bg-card)] border border-white/5 rounded-xl p-4">
          <p className="text-white font-medium mb-1">Transakcije · {formatMonth(selectedMonth)}</p>
          <p className="text-slate-500 text-xs mb-4">Prikaz transakcija za izabrani mesec</p>
          <div className="flex flex-col gap-3">
            {poslednje.length === 0 && <p className="text-slate-500 text-sm">Nema transakcija</p>}
            {poslednje.map(t => (
              <div key={t.id} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center">
                    {t.kategorija?.tip === 'prihod' ? <TrendingUp size={14} className="text-green-400" /> : <TrendingDown size={14} className="text-red-400" />}
                  </div>
                  <div>
                    <p className="text-white text-sm">{t.kategorija?.naziv || 'Kategorija'}</p>
                    <p className="text-slate-500 text-xs">{t.datum}</p>
                  </div>
                </div>
                <span className={`text-sm font-medium ${t.kategorija?.tip === 'prihod' ? 'text-green-400' : 'text-red-400'}`}>
                  {t.valuta_original
                    ? `${t.kategorija?.tip === 'prihod' ? '+' : '−'}${formatMoneyValue(t.kolicina_original, t.valuta_original)}`
                    : formatMoney(t.kategorija?.tip === 'prihod' ? parseFloat(t.kolicina) : -parseFloat(t.kolicina), { sign: true })}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Limiti */}
        <div className="bg-[var(--bg-card)] border border-white/5 rounded-xl p-4">
          <p className="text-white font-medium mb-4">Limiti</p>
          <div className="flex flex-col gap-4">
            {limiti.length === 0 && <p className="text-slate-500 text-sm">Nema postavljenih limita</p>}
            {limiti.map(l => {
              const potroseno = mesecneTransakcije
                .filter(t => t.kategorija_id === l.kategorija_id)
                .reduce((s, t) => s + Math.round((parseFloat(t.kolicina) || 0) * 100), 0) / 100
              const procenat = Math.min((potroseno / l.iznos) * 100, 100)
              return (
                <div key={l.id}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-slate-300">{l.kategorija?.naziv}</span>
                    <span className="text-slate-400">{formatMoney(potroseno)} / {formatMoney(parseFloat(l.iznos))}</span>
                  </div>
                  <div className="h-2 bg-white/5 rounded-full">
                    <div
                      className={`h-2 rounded-full transition-all ${procenat >= 100 ? 'bg-red-500' : procenat >= 80 ? 'bg-amber-500' : 'bg-green-500'}`}
                      style={{ width: `${procenat}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {showPocetno && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-[var(--bg-card)] border border-white/10 rounded-xl p-6 w-full max-w-md">
            <h2 className="text-white font-semibold mb-1">Početno stanje</h2>
            <p className="text-slate-400 text-sm mb-4">Koliko ste imali na računu i u kešu pre nego što ste počeli da unosite transakcije.</p>
            <form onSubmit={sacuvajPocetno} className="flex flex-col gap-4">
              {[['banka', 'Banka'], ['kes', 'Keš'], ['stednja', 'Štednja']].map(([key, label]) => (
                <div key={key}>
                  <label className="text-slate-400 text-sm mb-1 block">{label} ({currency})</label>
                  <input type="number" step="0.01" value={pocetnoForm[key]} onChange={e => setPocetnoForm({ ...pocetnoForm, [key]: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 text-white px-4 py-3 rounded-lg outline-none focus:border-amber-500" required />
                </div>
              ))}
              {pocetnoError && <p className="text-red-400 text-sm">{pocetnoError}</p>}
              <div className="flex gap-3">
                <button type="button" onClick={zatvoriPocetno} className="flex-1 bg-white/5 text-slate-300 py-3 rounded-lg">Otkaži</button>
                <button type="submit" className="flex-1 bg-amber-500 hover:bg-amber-400 text-white font-semibold py-3 rounded-lg">Sačuvaj</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showRaspodela && stanje && (
        <RaspodelaModal
          stanje={stanje}
          onClose={zatvoriRaspodelu}
          onSaved={async () => {
            await osveziStanje()
            setShowRaspodela(false)
          }}
        />
      )}

      <TransferModal
        show={showTransfer}
        onClose={() => setShowTransfer(false)}
        onSaved={refreshTransactions}
      />

      <TransactionModal
        show={showTransactionModal}
        onClose={() => setShowTransactionModal(false)}
        onSaved={refreshTransactions}
      />
    </div>
  )
}