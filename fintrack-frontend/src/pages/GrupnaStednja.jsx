import SourcePicker from '../components/SourcePicker'
import { useEffect, useRef, useState } from 'react'
import api from '../api/axios'
import { todayLocal } from '../utils/date'
import { Plus, Users, Search, Trash2 } from 'lucide-react'
import { useCurrency } from '../context/CurrencyContext'
import { useAuth } from '../context/AuthContext'

export default function GrupnaStednja() {
  const [grupe, setGrupe] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [showUplataModal, setShowUplataModal] = useState(false)
  const [selectedGrupa, setSelectedGrupa] = useState(null)
  const [form, setForm] = useState({ naziv: '', ciljIznos: '', rok: '' })
  const [kandidati, setKandidati] = useState([])
  const [izabraniClanovi, setIzabraniClanovi] = useState([])
  const [pretraga, setPretraga] = useState('')
  const [poruka, setPoruka] = useState('')
  const [uplataForm, setUplataForm] = useState({ iznosUdela: '', datumUplate: '', izvor: 'banka' })
  const [saving, setSaving] = useState(false)
  const savingRef = useRef(false)
  const { currency, formatMoney } = useCurrency()
  const { user } = useAuth()
  const mojId = user?.klijent?.id

  useEffect(() => { fetchGrupe() }, [])

  useEffect(() => {
    if (!showModal) return
    const fetchKandidate = async () => {
      try {
        const res = await api.get('/grupe/dostupni-korisnici', { params: { pretraga } })
        setKandidati(res.data.data || res.data)
      } catch {
        setPoruka('Nije moguće učitati korisnike za poziv.')
      }
    }
    fetchKandidate()
  }, [showModal, pretraga])

  const fetchGrupe = async () => {
    try {
      const res = await api.get('/grupe')
      setGrupe(res.data.data || res.data)
    } catch (error) {
      setPoruka(error.response?.data?.message || 'Nije moguće učitati grupne transakcije.')
    }
  }

  const handleKreiraj = async (e) => {
    e.preventDefault()
    if (savingRef.current) return
    savingRef.current = true
    setSaving(true)
    try {
      const payload = { ...form, clanovi: izabraniClanovi }
      const { data } = await api.post('/grupe', payload)
      setGrupe(current => [data.grupa, ...current])
      const sentInvitations = data.poslato_poziva || 0
      setPoruka(`${data.message || 'Grupa je uspešno kreirana.'}${sentInvitations ? ` Poslato poziva: ${sentInvitations}.` : ''}`)
      setShowModal(false)
      setForm({ naziv: '', ciljIznos: '', rok: '' })
      setIzabraniClanovi([])
      setPretraga('')
    } catch (error) {
      setPoruka(error.response?.data?.message || 'Nije moguće kreirati grupu ili poslati pozive.')
    }
    finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  const handleObrisiGrupu = async grupa => {
    const imaUplata = parseFloat(grupa.trenutnoPrikupljeno) > 0
    const pitanje = imaUplata
      ? `Zatvoriti grupu „${grupa.naziv}“? Uplaćeni udeli ostaju evidentirani kao potrošeni i neće se vratiti u banku ili keš.`
      : `Obrisati grupu „${grupa.naziv}“?`
    if (!window.confirm(pitanje)) return
    try {
      const res = await api.delete(`/grupe/${grupa.id}`)
      if (res.data?.zatvorena) {
        setGrupe(current => current.map(item => item.id === grupa.id ? { ...item, zatvorena_at: res.data.grupa?.zatvorena_at || new Date().toISOString() } : item))
      } else {
        setGrupe(current => current.filter(item => item.id !== grupa.id))
      }
      setPoruka(res.data?.message || 'Grupa je uspešno obrisana.')
    } catch {
      setPoruka('Nije moguće obrisati ili zatvoriti grupu.')
    }
  }

  // Jedan clan moze imati vise uplata; oni koji su izasli se ne racunaju.
  const aktivniClanovi = grupa => [...new Map(
    (grupa.udeli || []).filter(udeo => !udeo.napustio_at).map(udeo => [udeo.klijent_id, udeo])
  ).values()]

  const handleNapusti = async grupa => {
    if (!window.confirm(`Izaći iz grupe „${grupa.naziv}“? Vaše uplate ostaju u grupi.`)) return
    try {
      const res = await api.post(`/grupe/${grupa.id}/napusti`)
      setPoruka(res.data.message)
      await fetchGrupe()
    } catch (error) {
      setPoruka(error.response?.data?.message || 'Izlazak iz grupe nije uspeo.')
    }
  }

  const handlePrenesiVlasnistvo = async (grupa, klijentId) => {
    const ime = aktivniClanovi(grupa).find(udeo => udeo.klijent_id === klijentId)?.klijent?.user?.name || 'ovom članu'
    if (!window.confirm(`Preneti vlasništvo grupe „${grupa.naziv}“ na: ${ime}?`)) return
    try {
      const res = await api.post(`/grupe/${grupa.id}/vlasnik`, { klijent_id: klijentId })
      setPoruka(res.data.message)
      await fetchGrupe()
    } catch (error) {
      setPoruka(error.response?.data?.message || 'Prenos vlasništva nije uspeo.')
    }
  }

  const handleUplata = async (e) => {
    e.preventDefault()
    if (savingRef.current) return
    savingRef.current = true
    setSaving(true)
    try {
      await api.post(`/grupe/${selectedGrupa.id}/uplati`, uplataForm)
      setShowUplataModal(false)
      setUplataForm({ iznosUdela: '', datumUplate: '', izvor: 'banka' })
      fetchGrupe()
    } catch {}
    finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  const ukupnoPrikupljeno = grupe.reduce((s, g) => s + parseFloat(g.trenutnoPrikupljeno || 0), 0)
  const ukupniCilj = grupe.reduce((s, g) => s + parseFloat(g.ciljIznos || 0), 0)

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-white text-2xl font-bold">Grupna štednja</h1>
          {poruka && <p className="text-red-400 text-sm mt-1">{poruka}</p>}
        </div>
        <button onClick={() => setShowModal(true)} className="flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-white text-sm font-medium px-4 py-2 rounded-lg transition">
          <Plus size={16} /> Nova grupa
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-[var(--bg-card)] border border-white/5 rounded-xl p-4">
          <p className="text-slate-500 text-xs mb-1">Aktivne grupe</p>
          <p className="text-white text-2xl font-bold">{grupe.filter(g => !g.zatvorena_at).length}</p>
        </div>
        <div className="bg-[var(--bg-card)] border border-white/5 rounded-xl p-4">
          <p className="text-slate-500 text-xs mb-1">Ukupno prikupljeno</p>
          <p className="text-amber-400 text-2xl font-bold">{formatMoney(ukupnoPrikupljeno)}</p>
        </div>
        <div className="bg-[var(--bg-card)] border border-white/5 rounded-xl p-4">
          <p className="text-slate-500 text-xs mb-1">Ukupni cilj</p>
          <p className="text-white text-2xl font-bold">{formatMoney(ukupniCilj)}</p>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        {grupe.length === 0 && <p className="text-slate-500">Nema grupa.</p>}
        {grupe.map(g => {
          const procenat = Math.min((parseFloat(g.trenutnoPrikupljeno) / parseFloat(g.ciljIznos)) * 100, 100)
          return (
            <div key={g.id} className="bg-[var(--bg-card)] border border-white/5 rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <p className="text-white font-medium">
                  {g.naziv}
                  {g.zatvorena_at && <span className="ml-2 text-xs px-2 py-1 rounded-full bg-slate-500/10 text-slate-400">Zatvorena</span>}
                </p>
                <div className="flex items-center gap-3">
                  <span className="text-amber-400 font-bold">{procenat.toFixed(0)}%</span>
                  {!g.zatvorena_at && (
                    <button onClick={() => { setSelectedGrupa(g); setShowUplataModal(true) }}
                      className="bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 text-xs px-3 py-1 rounded-lg transition">
                      Uplati
                    </button>
                  )}
                  {g.je_kreator && !g.zatvorena_at && (
                    <button onClick={() => handleObrisiGrupu(g)} className="text-slate-500 hover:text-red-400" aria-label={`Obriši grupu ${g.naziv}`}>
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              </div>
              <div className="h-2 bg-white/5 rounded-full mb-2">
                <div className="h-2 rounded-full bg-amber-500 transition-all" style={{ width: `${procenat}%` }} />
              </div>
              {g.rok && <p className="text-slate-500 text-xs mt-2">Rok za prikupljanje: {g.rok}</p>}
              <div className="flex items-center justify-between">
                <span className="text-slate-500 text-sm">{formatMoney(parseFloat(g.trenutnoPrikupljeno || 0))} / {formatMoney(parseFloat(g.ciljIznos))}</span>
                <div className="flex items-center gap-1">
                  <Users size={13} className="text-slate-500" />
                  <span className="text-slate-500 text-xs">{aktivniClanovi(g).length} članova</span>
                </div>
              </div>
              {aktivniClanovi(g).length > 0 && (
                <div className="flex flex-wrap gap-2 mt-3">
                  {aktivniClanovi(g).map(udeo => (
                    <span key={udeo.id} className="text-slate-400 text-xs bg-white/5 px-2 py-1 rounded-full">
                      {udeo.klijent?.user?.name || 'Član'}
                    </span>
                  ))}
                </div>
              )}
              {!g.zatvorena_at && !g.je_kreator && (
                <button onClick={() => handleNapusti(g)} className="text-slate-400 hover:text-red-400 text-xs mt-3">
                  Izađi iz grupe
                </button>
              )}
              {!g.zatvorena_at && g.je_kreator && aktivniClanovi(g).some(udeo => udeo.klijent_id !== mojId) && (
                <select
                  value=""
                  onChange={e => handlePrenesiVlasnistvo(g, Number(e.target.value))}
                  className="mt-3 bg-white/5 border border-white/10 text-slate-300 px-3 py-2 rounded-lg text-xs outline-none focus:border-amber-500"
                  aria-label={`Prenesi vlasništvo grupe ${g.naziv}`}
                >
                  <option value="" disabled>Prenesi vlasništvo...</option>
                  {aktivniClanovi(g).filter(udeo => udeo.klijent_id !== mojId).map(udeo => (
                    <option key={udeo.klijent_id} value={udeo.klijent_id}>{udeo.klijent?.user?.name || 'Član'}</option>
                  ))}
                </select>
              )}
              {g.pozivi?.some(poziv => poziv.status === 'na_cekanju') && (
                <p className="text-amber-400 text-xs mt-3">
                  Pozivi na čekanju: {g.pozivi.filter(poziv => poziv.status === 'na_cekanju').map(poziv => poziv.pozvani?.user?.name).join(', ')}
                </p>
              )}
              {g.pozivi?.filter(poziv => poziv.status !== 'na_cekanju').map(poziv => (
                <p key={poziv.id} className={`text-xs mt-2 ${poziv.status === 'prihvacen' ? 'text-green-400' : 'text-red-400'}`}>
                  {poziv.pozvani?.user?.name || 'Korisnik'} — {poziv.status === 'prihvacen' ? 'prihvatio poziv' : poziv.status === 'odbijen' ? 'odbio poziv' : poziv.status}
                </p>
              ))}
            </div>
          )
        })}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-[var(--bg-card)] border border-white/10 rounded-xl p-6 w-full max-w-md">
            <h2 className="text-white font-semibold mb-4">Nova grupa</h2>
            <form onSubmit={handleKreiraj} className="flex flex-col gap-4">
              <div>
                <label className="text-slate-400 text-sm mb-1 block">Naziv grupe</label>
                <input type="text" value={form.naziv} onChange={e => setForm({ ...form, naziv: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 text-white px-4 py-3 rounded-lg outline-none focus:border-amber-500" required />
              </div>
              <div>
                <label className="text-slate-400 text-sm mb-1 block">Ciljni iznos ({currency})</label>
                <input type="number" value={form.ciljIznos} onChange={e => setForm({ ...form, ciljIznos: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 text-white px-4 py-3 rounded-lg outline-none focus:border-amber-500" required />
              </div>
              <div>
                <label className="text-slate-400 text-sm mb-1 block">Rok za prikupljanje (opciono)</label>
                <input type="date" min={todayLocal()} value={form.rok}
                  onChange={e => setForm({ ...form, rok: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 text-white px-4 py-3 rounded-lg outline-none focus:border-amber-500" />
              </div>
              <div>
                <label className="text-slate-400 text-sm mb-1 block">Pozovi članove (opciono)</label>
                <div className="relative mb-2">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input type="search" value={pretraga} onChange={e => setPretraga(e.target.value)}
                    placeholder="Pretraži po imenu ili emailu"
                    className="w-full bg-white/5 border border-white/10 text-white pl-9 pr-4 py-2 rounded-lg outline-none focus:border-amber-500" />
                </div>
                <div className="max-h-36 overflow-y-auto rounded-lg border border-white/10 divide-y divide-white/5">
                  {kandidati.length === 0 && <p className="text-slate-500 text-sm p-3">Nema dostupnih korisnika.</p>}
                  {kandidati.map(korisnik => (
                    <label key={korisnik.id} className="flex items-center gap-3 p-3 cursor-pointer hover:bg-white/5">
                      <input type="checkbox" checked={izabraniClanovi.includes(korisnik.id)}
                        onChange={e => setIzabraniClanovi(current => e.target.checked
                          ? [...current, korisnik.id]
                          : current.filter(id => id !== korisnik.id))}
                        className="accent-amber-500" />
                      <span className="text-white text-sm">{korisnik.name}</span>
                      <span className="text-slate-500 text-xs truncate">{korisnik.email}</span>
                    </label>
                  ))}
                </div>
                <p className="text-slate-500 text-xs mt-1">Izabrani korisnici dobijaju poziv koji mogu prihvatiti ili odbiti.</p>
              </div>
              <div className="flex gap-3 mt-2">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 bg-white/5 text-slate-300 py-3 rounded-lg hover:bg-white/10 transition">Otkaži</button>
                <button type="submit" disabled={saving} className="flex-1 bg-amber-500 hover:bg-amber-400 text-white font-semibold py-3 rounded-lg transition disabled:opacity-50">{saving ? 'Kreiranje...' : 'Kreiraj'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showUplataModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-[var(--bg-card)] border border-white/10 rounded-xl p-6 w-full max-w-md">
            <h2 className="text-white font-semibold mb-1">Uplata udela</h2>
            <p className="text-slate-400 text-sm mb-4">{selectedGrupa?.naziv}</p>
            <form onSubmit={handleUplata} className="flex flex-col gap-4">
              <div>
                <label className="text-slate-400 text-sm mb-1 block">Iznos ({currency})</label>
                <input type="number" value={uplataForm.iznosUdela} onChange={e => setUplataForm({ ...uplataForm, iznosUdela: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 text-white px-4 py-3 rounded-lg outline-none focus:border-amber-500" required />
              </div>
              <div>
                <label className="text-slate-400 text-sm mb-1 block">Datum uplate</label>
                <input type="date" value={uplataForm.datumUplate} onChange={e => setUplataForm({ ...uplataForm, datumUplate: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 text-white px-4 py-3 rounded-lg outline-none focus:border-amber-500" required />
              </div>
              <div>
                <label className="text-slate-400 text-sm mb-1 block">Uplaćuje se iz</label>
                <SourcePicker value={uplataForm.izvor} onChange={izvor => setUplataForm({ ...uplataForm, izvor })} />
              </div>
              <div className="flex gap-3 mt-2">
                <button type="button" onClick={() => setShowUplataModal(false)} className="flex-1 bg-white/5 text-slate-300 py-3 rounded-lg hover:bg-white/10 transition">Otkaži</button>
                <button type="submit" disabled={saving} className="flex-1 bg-amber-500 hover:bg-amber-400 text-white font-semibold py-3 rounded-lg transition disabled:opacity-50">{saving ? 'Uplata...' : 'Uplati'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}