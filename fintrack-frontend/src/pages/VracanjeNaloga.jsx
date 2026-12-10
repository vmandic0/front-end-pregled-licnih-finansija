import { useState } from 'react'
import api from '../api/axios'
import { preuzmiPodatke } from '../api/izvoz'
import { useAuth } from '../context/AuthContext'

export default function VracanjeNaloga() {
  const { user, logout } = useAuth()
  const [greska, setGreska] = useState('')
  const [radim, setRadim] = useState(false)

  const briseSe = new Date(user.zakazano_brisanje_at)
  briseSe.setDate(briseSe.getDate() + 30)

  const vrati = async () => {
    setRadim(true)
    setGreska('')
    try {
      await api.post('/nalog/vrati')
      window.location.assign('/dashboard') // puno osvežavanje: ponovo učitava sve podatke
    } catch {
      setGreska('Vraćanje naloga nije uspelo. Pokušajte ponovo.')
      setRadim(false)
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-[var(--bg-card)] border border-white/5 rounded-xl p-6">
        <h1 className="text-white text-xl font-bold mb-2">Nalog je zakazan za brisanje</h1>
        <p className="text-slate-400 text-sm mb-5">
          Biće trajno obrisan {briseSe.toLocaleDateString('sr-Latn-RS')} Do tada možete da ga vratite sa svim podacima.
        </p>
        {greska && <p className="text-red-400 text-sm mb-3">{greska}</p>}
        <div className="flex flex-col gap-3">
          <button onClick={vrati} disabled={radim}
            className="bg-amber-500 hover:bg-amber-400 text-white text-sm font-semibold px-4 py-3 rounded-lg transition disabled:opacity-50">
            Vrati nalog
          </button>
          <button onClick={() => preuzmiPodatke().catch(() => setGreska('Preuzimanje nije uspelo.'))}
            className="bg-white/5 hover:bg-white/10 text-slate-200 text-sm px-4 py-3 rounded-lg transition">
            Preuzmi moje podatke
          </button>
          <button onClick={logout} className="text-slate-400 hover:text-white text-sm py-2">Odjavi se</button>
        </div>
      </div>
    </div>
  )
}
