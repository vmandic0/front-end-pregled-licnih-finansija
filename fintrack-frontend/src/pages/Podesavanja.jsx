import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'
import { useCurrency } from '../context/CurrencyContext'
import ProfilKartica from '../components/ProfilKartica'
import BrisanjeNaloga from '../components/BrisanjeNaloga'
import { preuzmiPodatke } from '../api/izvoz'

const cardClass = 'bg-[var(--bg-card)] border border-white/5 rounded-xl p-5'

export default function Podesavanja() {
  const { user, isAdmin } = useAuth()
  const { currency, changeCurrency } = useCurrency()
  const navigate = useNavigate()
  const [valute, setValute] = useState([])
  const [izabrana, setIzabrana] = useState(currency)
  const [poruka, setPoruka] = useState('')
  const [greska, setGreska] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => { setIzabrana(currency) }, [currency])

  useEffect(() => {
    api.get('/valute')
      .then(res => setValute(res.data.valute || res.data))
      .catch(() => setGreska('Nije moguće učitati listu valuta.'))
  }, [])

  const sacuvajValutu = async () => {
    setSaving(true)
    setPoruka('')
    setGreska('')
    try {
      await changeCurrency(izabrana)
      setPoruka(`Preferirana valuta je sada ${izabrana}.`)
    } catch {
      setGreska('Promena valute nije uspela.')
    }
    setSaving(false)
  }

  const otvoriPromenuLozinke = async () => {
    setGreska('')
    try {
      const res = await api.post('/lozinka/link')
      navigate(`/promena-lozinke?token=${res.data.token}`, { state: { istice: Date.now() + res.data.vazi_sekundi * 1000 } })
    } catch (error) {
      setGreska(error.response?.data?.message || 'Nije moguće otvoriti promenu lozinke.')
    }
  }

  return (
    <div>
      <h1 className="text-white text-2xl font-bold mb-6">Podešavanja</h1>

      {poruka && <div className="bg-green-500/10 border border-green-500/30 text-green-400 text-sm px-4 py-3 rounded-lg mb-4">{poruka}</div>}
      {greska && <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm px-4 py-3 rounded-lg mb-4">{greska}</div>}

      <div className="flex flex-col gap-4 max-w-2xl">
        <ProfilKartica onPoruka={setPoruka} onGreska={setGreska} />

        <div className={cardClass}>
          <p className="text-white font-medium mb-1">Preferirana valuta</p>
          <p className="text-slate-400 text-sm mb-4">Valuta u kojoj se prikazuju vaše finansije.</p>
          <div className="flex gap-3">
            <select value={izabrana} onChange={e => setIzabrana(e.target.value)}
              className="flex-1 min-w-0 bg-white/5 border border-white/10 text-white px-3 py-3 rounded-lg outline-none focus:border-amber-500 text-sm">
              {valute.map(([kod, naziv]) => <option key={kod} value={kod}>{naziv}</option>)}
            </select>
            <button onClick={sacuvajValutu} disabled={saving || izabrana === currency}
              className="bg-amber-500 hover:bg-amber-400 text-white text-sm px-4 py-3 rounded-lg transition disabled:opacity-50">
              {saving ? 'Čuvanje...' : 'Sačuvaj'}
            </button>
          </div>
          <Link to="/valute" className="inline-block text-slate-400 hover:text-white text-xs mt-3">Konvertor valuta →</Link>
        </div>

        <div className={cardClass}>
          <p className="text-white font-medium mb-1">Lozinka</p>
          {user?.is_demo ? (
            <p className="text-slate-400 text-sm">Lozinka demo naloga ne može da se menja.</p>
          ) : (
            <>
              <p className="text-slate-400 text-sm mb-4">Stranica za promenu lozinke važi 2 minuta i traži trenutnu lozinku.</p>
              <button onClick={otvoriPromenuLozinke} className="bg-white/5 hover:bg-white/10 text-slate-200 text-sm px-4 py-3 rounded-lg transition">
                Promeni lozinku
              </button>
            </>
          )}
        </div>

        <div className={cardClass}>
          <p className="text-white font-medium mb-1">Moji podaci</p>
          <p className="text-slate-400 text-sm mb-4">Svi vaši unosi u jednom JSON fajlu.</p>
          <button onClick={() => preuzmiPodatke().catch(() => setGreska('Preuzimanje nije uspelo.'))}
            className="bg-white/5 hover:bg-white/10 text-slate-200 text-sm px-4 py-3 rounded-lg transition">
            Preuzmi podatke
          </button>
        </div>

        {!user?.is_demo && !isAdmin() && <BrisanjeNaloga />}
      </div>
    </div>
  )
}
