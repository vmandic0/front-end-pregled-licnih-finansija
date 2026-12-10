import { useRef, useState } from 'react'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'

const cardClass = 'bg-[var(--bg-card)] border border-white/5 rounded-xl p-5'
const dugme = 'bg-white/5 hover:bg-white/10 text-slate-200 text-sm px-4 py-3 rounded-lg transition disabled:opacity-50'

export default function ProfilKartica({ onPoruka, onGreska }) {
  const { user, refreshUser } = useAuth()
  const [ime, setIme] = useState(user?.name || '')
  const [radim, setRadim] = useState(false)
  const fileInput = useRef(null)

  const izvrsi = async (akcija, uspeh) => {
    setRadim(true)
    onPoruka('')
    onGreska('')
    try {
      await akcija()
      await refreshUser()
      onPoruka(uspeh)
    } catch (error) {
      onGreska(Object.values(error.response?.data?.errors || {})[0]?.[0]
        || error.response?.data?.message || 'Izmena nije uspela.')
    }
    setRadim(false)
  }

  const sacuvajIme = (e) => {
    e.preventDefault()
    izvrsi(() => api.put('/profil', { name: ime.trim() }), 'Ime je sačuvano.')
  }

  const posaljiSliku = (e) => {
    const slika = e.target.files?.[0]
    e.target.value = ''
    if (!slika) return
    if (slika.size > 2 * 1024 * 1024) {
      onGreska('Slika može da ima najviše 2 MB.')
      return
    }
    const podaci = new FormData()
    podaci.append('slika', slika)
    izvrsi(
      () => api.post('/profilna-slika', podaci, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 }),
      'Profilna slika je sačuvana.',
    )
  }

  const demo = user?.is_demo

  return (
    <div className={cardClass}>
      <p className="text-white font-medium mb-3">Profil</p>

      <div className="flex items-center gap-4 mb-4">
        {user?.profile_image ? (
          <img src={user.profile_image} alt="Profilna slika" className="w-16 h-16 rounded-full object-cover" />
        ) : (
          <div className="w-16 h-16 rounded-full bg-amber-500 flex items-center justify-center text-white text-xl font-bold">
            {user?.name?.charAt(0).toUpperCase()}
          </div>
        )}
        {!demo && (
          <div className="flex flex-wrap gap-2">
            <input ref={fileInput} type="file" accept="image/jpeg,image/png" onChange={posaljiSliku} className="hidden" />
            <button type="button" onClick={() => fileInput.current.click()} disabled={radim} className={dugme}>
              {user?.profile_image ? 'Promeni sliku' : 'Dodaj sliku'}
            </button>
            {user?.profile_image && (
              <button type="button" disabled={radim} className={dugme}
                onClick={() => izvrsi(() => api.delete('/profilna-slika'), 'Profilna slika je obrisana.')}>
                Ukloni
              </button>
            )}
          </div>
        )}
      </div>

      <form onSubmit={sacuvajIme} className="flex gap-3">
        <input value={ime} onChange={e => setIme(e.target.value)} disabled={demo} maxLength={255} required
          aria-label="Ime"
          className="flex-1 min-w-0 bg-white/5 border border-white/10 text-white px-3 py-3 rounded-lg outline-none focus:border-amber-500 text-sm disabled:opacity-60" />
        {!demo && (
          <button type="submit" disabled={radim || !ime.trim() || ime.trim() === user?.name}
            className="bg-amber-500 hover:bg-amber-400 text-white text-sm px-4 py-3 rounded-lg transition disabled:opacity-50">
            Sačuvaj
          </button>
        )}
      </form>
      <p className="text-slate-500 text-sm mt-3">{user?.email}</p>
    </div>
  )
}
