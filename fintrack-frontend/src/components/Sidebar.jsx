import { NavLink, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { Menu, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import {
  LayoutDashboard, ArrowLeftRight, Tag, Sliders,
  CreditCard, FileText, Users, BarChart2,
  Globe, LogOut, Star, PiggyBank, Sun, Moon, Repeat2, ArrowRightLeft, Settings, Euro
} from 'lucide-react'

const navItem = 'flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-slate-400 hover:text-white hover:bg-white/5 transition-all'
const activeItem = 'flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-white bg-white/10'

export default function Sidebar() {
  const { user, logout, isPremium, isAdmin } = useAuth()
  const { dark, toggleTema } = useTheme()
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()


  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const close = () => setOpen(false)

  useEffect(() => {
    const handleKeyDown = event => {
      if (event.key === 'Escape') close()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])

  return (
    <>
      {/* Hamburger dugme, samo na mobilnom */}
      <button
        onClick={() => setOpen(!open)}
        className="min-[900px]:hidden fixed top-4 left-4 z-50 bg-[var(--bg-card)] p-2 rounded-lg text-white"
      >
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Overlay pozadina kad je meni otvoren na mobilnom */}
      {open && (
        <div className="min-[900px]:hidden fixed inset-0 bg-black/50 z-40" onClick={close} />
      )}

      <aside className={`fixed top-0 left-0 h-dvh w-[232px] bg-[var(--bg-card)] border-r border-white/5 flex flex-col py-6 px-3 pb-[env(safe-area-inset-bottom)] z-50 overflow-y-auto overscroll-contain transition-transform duration-300 ${open ? 'translate-x-0' : '-translate-x-full'} min-[900px]:translate-x-0`}>
        {/* Logo */}
        <div className="flex items-center gap-2 px-3 mb-8">
          <div className="w-7 h-7 rounded-lg bg-amber-500 flex items-center justify-center">
            <span className="text-xs font-bold text-white">F</span>
          </div>
          <div>
            <p className="text-white font-semibold text-sm leading-none">FinTrack</p>
            <p className="text-slate-500 text-xs">Pregled ličnih finansija</p>
          </div>
        </div>

        {/* Glavni meni */}
        <p className="text-xs text-slate-600 uppercase tracking-widest px-3 mb-2">Glavni meni</p>
        <nav className="flex flex-col gap-1">
          <NavLink to="/dashboard" onClick={close} className={({ isActive }) => isActive ? activeItem : navItem}>
            <LayoutDashboard size={16} /> Dashboard
          </NavLink>
          <NavLink to="/transakcije" onClick={close} className={({ isActive }) => isActive ? activeItem : navItem}>
            <ArrowLeftRight size={16} /> Transakcije
          </NavLink>
          <NavLink to="/prenosi" onClick={close} className={({ isActive }) => isActive ? activeItem : navItem}>
            <ArrowRightLeft size={16} /> Prenosi
          </NavLink>
          <NavLink to="/devize" onClick={close} className={({ isActive }) => isActive ? activeItem : navItem}>
            <Euro size={16} /> Devize
          </NavLink>
          <NavLink to="/kategorije" onClick={close} className={({ isActive }) => isActive ? activeItem : navItem}>
            <Tag size={16} /> Kategorije
          </NavLink>
          <NavLink to="/limiti" onClick={close} className={({ isActive }) => isActive ? activeItem : navItem}>
            <Sliders size={16} /> Limiti
          </NavLink>
          <NavLink to="/pretplate" onClick={close} className={({ isActive }) => isActive ? activeItem : navItem}>
            <Repeat2 size={16} /> Pretplate
          </NavLink>
          <NavLink to="/valute" onClick={close} className={({ isActive }) => isActive ? activeItem : navItem}>
            <Globe size={16} /> Valute
          </NavLink>
        </nav>

        {/* Premium */}
        {(isPremium() || isAdmin()) && (
          <>
            <p className="text-xs text-slate-600 uppercase tracking-widest px-3 mt-6 mb-2">Premium</p>
            <nav className="flex flex-col gap-1">
              <NavLink to="/krediti" onClick={close} className={({ isActive }) => isActive ? activeItem : navItem}>
                <CreditCard size={16} /> Krediti
              </NavLink>
              <NavLink to="/izvestaji" onClick={close} className={({ isActive }) => isActive ? activeItem : navItem}>
                <FileText size={16} /> Izveštaji
              </NavLink>
              <NavLink to="/grupna-stednja" onClick={close} className={({ isActive }) => isActive ? activeItem : navItem}>
                <PiggyBank size={16} /> Grupna štednja
              </NavLink>
            </nav>
          </>
        )}

        {/* Admin */}
        {isAdmin() && (
          <>
            <p className="text-xs text-slate-600 uppercase tracking-widest px-3 mt-6 mb-2">Admin</p>
            <nav className="flex flex-col gap-1">
              <NavLink to="/admin" onClick={close} className={({ isActive }) => isActive ? activeItem : navItem}>
                <LayoutDashboard size={16} /> Dashboard
              </NavLink>
              <NavLink to="/admin/korisnici" onClick={close} className={({ isActive }) => isActive ? activeItem : navItem}>
                <Users size={16} /> Korisnici
              </NavLink>
              <NavLink to="/admin/analitika" onClick={close} className={({ isActive }) => isActive ? activeItem : navItem}>
                <BarChart2 size={16} /> Analitika
              </NavLink>
            </nav>
          </>
        )}

        {/* User info + logout */}
        <div className="mt-auto">
          <NavLink to="/podesavanja" onClick={close} className={({ isActive }) => `${isActive ? activeItem : navItem} mb-1`}>
            <Settings size={16} /> Podešavanja
          </NavLink>

          {/* Dark/Light toggle */}
          <button
            onClick={toggleTema}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-slate-400 hover:text-white hover:bg-white/5 transition-all mb-2"
          >
            {dark ? <Sun size={16} /> : <Moon size={16} />}
            {dark ? 'Light mode' : 'Dark mode'}
          </button>

          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5 mb-2">
            <div className="w-7 h-7 rounded-full bg-amber-500 flex items-center justify-center text-xs font-bold text-white">
              {user?.profile_image
                ? <img src={user.profile_image} alt="" className="w-full h-full rounded-full object-cover" />
                : user?.name?.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-xs font-medium truncate">{user?.name}</p>
              {isPremium() && (
                <div className="flex items-center gap-1">
                  <Star size={10} className="text-amber-400" />
                  <span className="text-amber-400 text-xs">Premium</span>
                </div>
              )}
              {isAdmin() && <span className="text-purple-400 text-xs">Administrator</span>}
            </div>
          </div>
          <button onClick={handleLogout} className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-slate-400 hover:text-red-400 hover:bg-red-400/5 transition-all">
            <LogOut size={16} /> Odjavi se
          </button>
        </div>
      </aside>
    </>
  )
}
