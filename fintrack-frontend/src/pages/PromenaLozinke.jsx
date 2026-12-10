import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import api from '../api/axios'
import PasswordRules, { passwordIsValid } from '../components/PasswordRules'

const inputClass = 'w-full bg-white/5 border border-white/10 text-white px-4 py-3 rounded-lg outline-none focus:border-amber-500'
const prazno = { trenutna_lozinka: '', password: '', password_confirmation: '' }

export default function PromenaLozinke() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  const istice = useLocation().state?.istice
  const preostaloSekundi = () => istice ? Math.max(0, Math.round((istice - Date.now()) / 1000)) : null
  const [preostalo, setPreostalo] = useState(preostaloSekundi)
  const [form, setForm] = useState(prazno)
  const [error, setError] = useState('')
  const [istekao, setIstekao] = useState(false)
  const [uspeh, setUspeh] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!istice) return
    const timer = setInterval(() => setPreostalo(preostaloSekundi()), 1000)
    return () => clearInterval(timer)
  }, [istice])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (form.password !== form.password_confirmation) {
      setError('Nova lozinka i potvrda se ne poklapaju.')
      return
    }
    setSaving(true)
    try {
      await api.post('/lozinka/promeni', { ...form, token })
      setForm(prazno)
      setUspeh(true)
    } catch (postError) {
      if (postError.response?.status === 410) setIstekao(true)
      const errors = postError.response?.data?.errors
      setError((errors?.password && 'Ova lozinka se pojavila u poznatim curenjima podataka. Izaberite drugu.') || (errors && Object.values(errors)[0]?.[0]) || postError.response?.data?.message || 'Promena lozinke nije uspela.')
    }
    setSaving(false)
  }

  const nevazeci = !token || istekao || preostalo === 0

  return (
    <div className="max-w-md">
      <h1 className="text-white text-2xl font-bold mb-6">Promena lozinke</h1>
      <div className="bg-[var(--bg-card)] border border-white/5 rounded-xl p-5">
        {uspeh ? (
          <p className="text-green-400 text-sm mb-4">Lozinka je uspešno promenjena. Ostali uređaji su odjavljeni.</p>
        ) : nevazeci ? (
          <p className="text-red-400 text-sm mb-4">Link je istekao. Zatražite novi iz podešavanja.</p>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {preostalo !== null && (
              <p className="text-slate-500 text-xs">Link ističe za {Math.floor(preostalo / 60)}:{String(preostalo % 60).padStart(2, '0')}</p>
            )}
            {[
              ['trenutna_lozinka', 'Trenutna lozinka', 'current-password'],
              ['password', 'Nova lozinka', 'new-password'],
              ['password_confirmation', 'Ponovite novu lozinku', 'new-password'],
            ].map(([key, label, autoComplete]) => (
              <div key={key}>
                <label className="text-slate-400 text-sm mb-1 block">{label}</label>
                <input type="password" autoComplete={autoComplete} value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} className={inputClass} required />
              </div>
            ))}
            <PasswordRules password={form.password} confirmation={form.password_confirmation} />
            {error && <p className="text-red-400 text-sm">{error}</p>}
            <button type="submit" disabled={saving || !passwordIsValid(form.password, form.password_confirmation)} className="bg-amber-500 hover:bg-amber-400 text-white font-semibold py-3 rounded-lg transition disabled:opacity-50">
              {saving ? 'Čuvanje...' : 'Promeni lozinku'}
            </button>
          </form>
        )}
        <Link to="/podesavanja" className="inline-block text-slate-400 hover:text-white text-sm mt-4">← Nazad na podešavanja</Link>
      </div>
    </div>
  )
}
