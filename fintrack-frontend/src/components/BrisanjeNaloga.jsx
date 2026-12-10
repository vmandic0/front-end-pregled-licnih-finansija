import { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'

export default function BrisanjeNaloga() {
  const { zavrsiSesiju } = useAuth()
  const [otvoreno, setOtvoreno] = useState(false)
  const [lozinka, setLozinka] = useState('')
  const [grupe, setGrupe] = useState([])
  const [greska, setGreska] = useState('')
  const [radim, setRadim] = useState(false)

  const otvori = async () => {
    setOtvoreno(true)
    try {
      const res = await api.get('/nalog/brisanje')
      setGrupe(res.data.aktivne_grupe)
    } catch {
      setGreska('Nije moguće proveriti grupe.')
    }
  }

  const obrisi = async (e) => {
    e.preventDefault()
    setRadim(true)
    setGreska('')
    try {
      const res = await api.post('/nalog/obrisi', { lozinka })
      const datum = new Date(res.data.brise_se).toLocaleDateString('sr-Latn-RS')
      sessionStorage.setItem('fintrack:poruka', `Nalog će biti trajno obrisan ${datum} Prijavite se pre toga ako želite da ga vratite.`)
      zavrsiSesiju()
    } catch (error) {
      if (error.response?.data?.aktivne_grupe) setGrupe(error.response.data.aktivne_grupe)
      setGreska(error.response?.data?.errors?.lozinka
        ? 'Lozinka nije tačna.'
        : (error.response?.data?.message || 'Brisanje nije uspelo.'))
      setRadim(false)
    }
  }

  return (
    <div className="bg-[var(--bg-card)] border border-red-500/30 rounded-xl p-5">
      <p className="text-red-400 font-medium mb-1">Brisanje naloga</p>
      <p className="text-slate-400 text-sm mb-4">
        Imate 30 dana da se predomislite: prijavite se i vratite nalog. Posle toga se podaci trajno brišu.
        Ako ste uplaćivali u grupe sa drugim ljudima, te uplate ostaju upisane pod imenom „Obrisan korisnik“.
      </p>

      {!otvoreno ? (
        <button onClick={otvori} className="bg-red-500/10 hover:bg-red-500/20 text-red-400 text-sm px-4 py-3 rounded-lg transition">
          Obriši nalog
        </button>
      ) : (
        <form onSubmit={obrisi} className="flex flex-col gap-3">
          {grupe.length > 0 && (
            <div className="text-sm text-slate-300 bg-white/5 rounded-lg p-3">
              <p className="mb-1">Pre brisanja morate da rešite aktivne grupe:</p>
              <ul className="list-disc pl-5 text-slate-400">
                {grupe.map(g => (
                  <li key={g.id}>{g.naziv}: {g.vlasnik ? 'zatvorite je ili prenesite vlasništvo i izađite' : 'izađite iz grupe'}</li>
                ))}
              </ul>
              <Link to="/grupna-stednja" className="text-amber-500 hover:underline inline-block mt-2">Otvori grupe →</Link>
            </div>
          )}
          {greska && <p className="text-red-400 text-sm">{greska}</p>}
          <input type="password" value={lozinka} onChange={e => setLozinka(e.target.value)} required
            placeholder="Unesite lozinku za potvrdu" autoComplete="current-password"
            className="bg-white/5 border border-white/10 text-white px-3 py-3 rounded-lg outline-none focus:border-red-500 text-sm" />
          <div className="flex gap-3">
            <button type="submit" disabled={radim || !lozinka}
              className="bg-red-500 hover:bg-red-400 text-white text-sm px-4 py-3 rounded-lg transition disabled:opacity-50">
              {radim ? 'Brisanje...' : 'Potvrdi brisanje'}
            </button>
            <button type="button" onClick={() => { setOtvoreno(false); setLozinka(''); setGreska('') }}
              className="bg-white/5 hover:bg-white/10 text-slate-200 text-sm px-4 py-3 rounded-lg transition">
              Odustani
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
